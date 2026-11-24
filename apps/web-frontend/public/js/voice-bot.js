(function() {
  const fab = document.getElementById('vbotFab');
  const panel = document.getElementById('vbotPanel');
  const closeBtn = document.getElementById('vbotClose');
  const messagesEl = document.getElementById('vbotMessages');
  const liveEl = document.getElementById('vbotLive');
  const micBtn = document.getElementById('vbotMic');
  const hintEl = document.getElementById('vbotHint');

  if (!fab || !panel || !micBtn) return;

  const heroSection = document.querySelector('.hero-section');
  if (heroSection) {
    const heroObserver = new IntersectionObserver(([entry]) => {
      fab.classList.toggle('is-visible', !entry.isIntersecting);
    }, { threshold: 0.15 });
    heroObserver.observe(heroSection);
  } else {
    fab.classList.add('is-visible');
  }

  let configLoaded = false;

  console.log('[VBot] Init — checking config...');
  fetch('/api/voice-config')
    .then(r => { console.log('[VBot] Config response:', r.status); return r.json(); })
    .then(cfg => {
      configLoaded = !!cfg.configured;
      console.log('[VBot] Config loaded:', configLoaded);
    })
    .catch(e => console.warn('[VBot] Config fetch failed:', e));

  const SEND_INTERVAL_MS = 100;

  let holdStartedAt = 0;
  let isOpen = false;
  let isRecording = false;
  let stopRequested = false;
  let gladiaSocket = null;
  let audioContext = null;
  let mediaStream = null;
  let sourceNode = null;
  let processorNode = null;
  let sendTimer = null;
  let audioBuffer = [];
  let nativeSampleRate = 48000;
  let finalTranscript = '';
  let currentPartial = '';
  let conversationHistory = [];

  let micReady = false;

  async function acquireMic() {
    if (mediaStream && mediaStream.active) { micReady = true; return; }
    try {
      mediaStream = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true }
      });
      const tmpCtx = new (window.AudioContext || window.webkitAudioContext)();
      nativeSampleRate = tmpCtx.sampleRate;
      tmpCtx.close();
      const GLADIA_RATES = [8000, 16000, 32000, 44100, 48000];
      gladiaRate = GLADIA_RATES.reduce((best, r) =>
        Math.abs(r - nativeSampleRate) < Math.abs(best - nativeSampleRate) ? r : best
      );
      console.log('Mic acquired. Native rate:', nativeSampleRate, '→ Gladia:', gladiaRate);
      micReady = true;
      micBtn.disabled = false;
      hintEl.textContent = 'Hold to speak';
    } catch (err) {
      console.error('Mic access denied:', err);
      hintEl.textContent = 'Mic access denied';
      const welcome = document.getElementById('vbotWelcome');
      if (welcome) { welcome.querySelector('.vbot-welcome-text').innerHTML = 'Microphone access is required.<br>Please allow and try again.'; }
    }
  }

  let scanFrame = null;

  function startScanAnimation() {
    if (scanFrame) scanFrame.remove();
    scanFrame = document.createElement('div');
    scanFrame.className = 'vbot-scan-frame';
    ['top', 'bottom', 'left', 'right'].forEach(side => {
      const edge = document.createElement('div');
      edge.className = 'vbot-scan-edge ' + side;
      scanFrame.appendChild(edge);
    });
    document.body.appendChild(scanFrame);
    scanFrame.offsetHeight;
    scanFrame.classList.add('visible');
    setTimeout(() => {
      if (scanFrame) scanFrame.classList.add('breathe');
    }, 1000);
  }

  function stopScanAnimation() {
    if (scanFrame) {
      scanFrame.classList.remove('visible', 'breathe');
      const el = scanFrame;
      setTimeout(() => el.remove(), 1000);
      scanFrame = null;
    }
  }

  fab.addEventListener('click', async () => {
    isOpen = !isOpen;
    console.log('[VBot] FAB click — isOpen:', isOpen);
    panel.classList.toggle('is-open', isOpen);
    if (isOpen) {
      startScanAnimation();
      console.log('[VBot] Acquiring mic...');
      await acquireMic();
      console.log('[VBot] Mic ready:', micReady, '| configLoaded:', configLoaded);
      stopScanAnimation();
    }
  });
  closeBtn.addEventListener('click', () => {
    isOpen = false;
    panel.classList.remove('is-open');
    stopScanAnimation();
    releaseMediaStream();
    micReady = false;
    micBtn.disabled = true;
    hintEl.textContent = 'Initiating...';
  });

  function addMsg(text, cls) {
    const div = document.createElement('div');
    div.className = 'vbot-msg ' + cls;
    if (cls === 'bot') { div.innerHTML = DOMPurify.sanitize(text); } else { div.textContent = text; }
    messagesEl.appendChild(div);
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }
  function addTyping() {
    const div = document.createElement('div');
    div.className = 'vbot-typing'; div.id = 'vbotTyping';
    div.innerHTML = '<span></span><span></span><span></span>';
    messagesEl.appendChild(div);
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }
  function removeTyping() { const t = document.getElementById('vbotTyping'); if (t) t.remove(); }

  function updateLive() {
    if (!finalTranscript && !currentPartial) { liveEl.innerHTML = ''; return; }
    let h = '<div class="vbot-live-text">';
    if (finalTranscript) h += finalTranscript;
    if (currentPartial) h += (finalTranscript ? ' ' : '') + '<span class="vbot-live-partial">' + currentPartial + '</span>';
    liveEl.innerHTML = DOMPurify.sanitize(h + '</div>');
  }
  function clearLive() { liveEl.innerHTML = ''; }

  function float32ToInt16(float32) {
    const int16 = new Int16Array(float32.length);
    for (let i = 0; i < float32.length; i++) {
      const s = Math.max(-1, Math.min(1, float32[i]));
      int16[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
    }
    return int16;
  }

  let recState = 'idle';
  let gladiaRate = 48000;
  let sessionId = 0;

  micBtn.addEventListener('mousedown', handlePressStart);
  micBtn.addEventListener('touchstart', handlePressStart, { passive: false });
  document.addEventListener('mouseup', handlePressEnd);
  document.addEventListener('touchend', handlePressEnd);
  document.addEventListener('touchcancel', handlePressEnd);

  function handlePressStart(e) {
    e.preventDefault();
    console.log('[VBot] Mic press — configLoaded:', configLoaded, '| micReady:', micReady, '| recState:', recState);
    if (!configLoaded) { hintEl.textContent = 'Config not loaded yet'; return; }
    if (!micReady || recState !== 'idle') return;
    holdStartedAt = Date.now();
    recState = 'connecting';
    micBtn.classList.add('recording');
    hintEl.textContent = 'Connecting...';
    startSession();
  }

  function handlePressEnd(e) {
    if (recState === 'idle' || recState === 'stopping') return;
    const held = Date.now() - holdStartedAt;
    console.log('[VBot] Mic release — held:', held, 'ms | recState:', recState);
    if (held < 300) {
      abortSession();
      return;
    }
    if (recState === 'recording') {
      stopRecording();
    } else if (recState === 'connecting') {
      stopRequested = true;
      hintEl.textContent = 'Finishing...';
    }
  }

  async function startSession() {
    const mySession = ++sessionId;
    console.log('[VBot] startSession #' + mySession);
    try {
      if (!mediaStream || !mediaStream.active) {
        await acquireMic();
        if (!mediaStream) { addMsg('Microphone access denied.', 'system'); abortSession(); return; }
      }
      if (mySession !== sessionId) return;

      console.log('[VBot] Calling /api/voice-live...');
      const initRes = await fetch('/api/voice-live', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sample_rate: gladiaRate })
      });

      if (mySession !== sessionId) return;

      if (!initRes.ok) {
        const body = await initRes.text().catch(() => '');
        throw new Error('Gladia init ' + initRes.status + (body ? ': ' + body.slice(0, 120) : ''));
      }
      const { url } = await initRes.json();
      console.log('[VBot] Gladia WS URL received, connecting...');

      gladiaSocket = new WebSocket(url);
      finalTranscript = '';
      currentPartial = '';
      clearLive();

      gladiaSocket.addEventListener('open', () => {
        console.log('[VBot] WebSocket open — stopRequested:', stopRequested);
        if (mySession !== sessionId) { gladiaSocket.close(); return; }
        recState = 'recording';
        isRecording = true;
        hintEl.textContent = 'Listening... Release to send';
        startAudioPipeline();
        if (stopRequested) stopRecording();
      });

      gladiaSocket.addEventListener('message', (event) => {
        if (event.origin && event.origin !== 'https://gladia.io' && event.origin !== window.location.origin) return;
        try {
          const msg = JSON.parse(event.data);
          if (msg.type === 'transcript') {
            const text = (msg.data?.utterance?.text || '').trim();
            if (!text) return;
            if (msg.data.is_final) {
              finalTranscript += (finalTranscript ? ' ' : '') + text;
              currentPartial = '';
            } else {
              currentPartial = text;
            }
            updateLive();
          }
        } catch (e) {}
      });

      gladiaSocket.addEventListener('error', () => {
        if (recState !== 'stopping') addMsg('Connection error. Try again.', 'system');
        resetToIdle();
      });

      gladiaSocket.addEventListener('close', () => {
        stopAudioPipeline();
        if (currentPartial) {
          finalTranscript += (finalTranscript ? ' ' : '') + currentPartial;
          currentPartial = '';
        }
        clearLive();
        if (finalTranscript.trim()) {
          addMsg(finalTranscript.trim(), 'user');
          sendToClaude(finalTranscript.trim());
        }
        resetToIdle();
      });

    } catch (err) {
      if (mySession !== sessionId) return;
      console.error('Recording error:', err);
      addMsg('Error: ' + err.message, 'system');
      resetToIdle();
    }
  }

  function startAudioPipeline() {
    audioContext = new (window.AudioContext || window.webkitAudioContext)();
    if (audioContext.state === 'suspended') audioContext.resume();
    audioBuffer = [];

    sourceNode = audioContext.createMediaStreamSource(mediaStream);
    processorNode = audioContext.createScriptProcessor(4096, 1, 1);

    processorNode.onaudioprocess = (e) => {
      if (!isRecording) return;
      const raw = e.inputBuffer.getChannelData(0);
      audioBuffer.push(new Float32Array(raw));
    };

    sourceNode.connect(processorNode);
    const silentGain = audioContext.createGain();
    silentGain.gain.value = 0;
    silentGain.connect(audioContext.destination);
    processorNode.connect(silentGain);

    sendTimer = setInterval(() => {
      if (!audioBuffer.length || !gladiaSocket || gladiaSocket.readyState !== WebSocket.OPEN) return;
      let totalLen = 0;
      for (const c of audioBuffer) totalLen += c.length;
      const merged = new Float32Array(totalLen);
      let off = 0;
      for (const c of audioBuffer) { merged.set(c, off); off += c.length; }
      audioBuffer = [];
      gladiaSocket.send(float32ToInt16(merged).buffer);
    }, SEND_INTERVAL_MS);
  }

  function stopAudioPipeline() {
    if (sendTimer) { clearInterval(sendTimer); sendTimer = null; }
    if (audioBuffer.length && gladiaSocket && gladiaSocket.readyState === WebSocket.OPEN) {
      let totalLen = 0;
      for (const c of audioBuffer) totalLen += c.length;
      if (totalLen > 0) {
        const merged = new Float32Array(totalLen);
        let off = 0;
        for (const c of audioBuffer) { merged.set(c, off); off += c.length; }
        gladiaSocket.send(float32ToInt16(merged).buffer);
      }
    }
    audioBuffer = [];
    if (processorNode) { processorNode.disconnect(); processorNode = null; }
    if (sourceNode) { sourceNode.disconnect(); sourceNode = null; }
  }

  function stopRecording() {
    recState = 'stopping';
    isRecording = false;
    stopRequested = true;
    micBtn.classList.remove('recording');
    hintEl.textContent = 'Processing...';
    stopAudioPipeline();
    if (gladiaSocket && gladiaSocket.readyState === WebSocket.OPEN) {
      gladiaSocket.send(JSON.stringify({ type: 'stop_recording' }));
    } else { resetToIdle(); }
  }

  function abortSession() {
    sessionId++;
    if (gladiaSocket) {
      try { gladiaSocket.close(); } catch (e) {}
    }
    resetToIdle();
  }

  function resetToIdle() {
    recState = 'idle';
    isRecording = false;
    stopRequested = false;
    micBtn.classList.remove('recording');
    hintEl.textContent = micReady ? 'Hold to speak' : 'Initiating...';
    stopAudioPipeline();
    if (audioContext) { audioContext.close().catch(() => {}); audioContext = null; }
    gladiaSocket = null;
  }

  function releaseMediaStream() {
    abortSession();
    if (mediaStream) { mediaStream.getTracks().forEach(t => t.stop()); mediaStream = null; }
  }

  async function sendToClaude(userText) {
    conversationHistory.push({ role: 'user', content: userText });
    addTyping();

    const MAX_RETRIES = 3;
    let attempt = 0;

    while (attempt < MAX_RETRIES) {
      try {
      const res = await fetch('/api/voice-chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: 'claude-haiku-4-5-20251001',
          max_tokens: 150,
          system: `You are Gladia's voice assistant on gladia.io.

RULES:
- Be ultra-concise. 1-2 sentences max. Give the answer, nothing else.
- NEVER use markdown (no *, **, #, - lists). Output plain text or HTML only.
- Match the user's language (if they speak French, answer in French).
- Tone: calm, factual, direct. No filler words, no introductions, no "Great question".
- Only use HTML components (comparison bars, stat cards) when the user explicitly asks to compare things. For simple questions, just answer in plain text.
- When relevant, add a single link from the URL map below. Don't over-link.

HTML COMPONENTS you can use in responses:
1. Comparison bars: <div class="vbot-compare"><div class="vbot-bar-row"><span class="vbot-bar-label">Gladia</span><div class="vbot-bar-track"><div class="vbot-bar-fill" style="width:94%">94%</div></div></div><div class="vbot-bar-row"><span class="vbot-bar-label">Other</span><div class="vbot-bar-track"><div class="vbot-bar-fill accent" style="width:67%">67%</div></div></div></div>
2. Stat cards: <div class="vbot-stat-row"><div class="vbot-stat"><div class="vbot-stat-val">$0.75</div><div class="vbot-stat-label">RT / hour</div></div><div class="vbot-stat"><div class="vbot-stat-val">$0.61</div><div class="vbot-stat-label">Async / hour</div></div></div>
3. Bold: <b>text</b>. Line break: <br>. Links: <a href="URL" target="_blank">text</a>
Use components only when they genuinely help. Most answers should be plain text.

DYNAMIC LINKING: Always link to relevant pages when mentioning a topic. Use natural anchor text, not raw URLs. Examples:
- "Our <a href="https://gladia.io/blog/assemblyai-vs-deepgram" target="_blank">comparison article</a> covers this in detail."
- "You can try it in the <a href="https://app.gladia.io" target="_blank">playground</a>."
- "Check our <a href="https://gladia.io/pricing" target="_blank">pricing page</a> for details."

URL MAP (use these exact URLs):
Pages: https://gladia.io (home), https://gladia.io/pricing (pricing), https://app.gladia.io (playground/dashboard), https://docs.gladia.io (docs), https://gladia.io/enterprise (enterprise), https://gladia.io/blog (blog index)
Blog: https://gladia.io/blog/assemblyai-vs-deepgram (vs competitors), https://gladia.io/blog/best-tts-apis-for-developers-in-2026-top-7-text-to-speech-services (TTS guide), https://gladia.io/blog/automatic-speech-recognition-asr-how-speech-to-text-models-work--and-which-one-to-use (ASR explainer), https://gladia.io/blog/introducing-partial-transcripts (partials), https://gladia.io/blog/safety-voice-ai-hallucinations (safety/guardrails), https://gladia.io/blog/building-better-voice-agents-with-stt-and-tts (Gladia x Rime), https://gladia.io/blog/building-better-voice-agents-thoughtly (Gladia x Thoughtly), https://gladia.io/blog/road-to-real-time-audio-ai-series-a (Series A)

KNOWLEDGE BASE:

Company: Enterprise AI audio infrastructure. Founded 2022. Series A $16M (Oct 2024, led by XAnge). 300k+ devs. G2: 4.8/5.

Products: Real-time STT (sub-300ms, WebSocket), Batch STT (REST), Solaria-1 model (flagship, universal). Partial transcripts: word-by-word streaming, first words in under 100ms (up to 2x faster than competitors), uses smaller model for speed.

Features: 100+ languages, native code-switching across all language pairs, speaker diarization, NER, sentiment, summarization, translation, custom vocabulary, word timestamps, SRT/VTT export, audio-to-LLM, audio enhancer, endpointing. All features bundled in price (competitors charge add-ons separately).

Accuracy: 94%, up to 39% better than competitors on European languages. Reduced hallucinations with noisy audio. Whisper-Zero proprietary system reduces hallucinations by 99.9%.

Pricing: Self-Serve RT $0.75/hr, Async $0.61/hr (10 free hrs/mo). Scaling RT $0.55/hr, Async $0.50/hr. Enterprise custom. No setup fees. All features included. Competitors charge separately: AssemblyAI $0.15/hr base but +$0.02 diarization, +$0.08 entity detection. Deepgram v3 $0.26-$0.55/hr with add-ons extra.

Compliance: SOC 2 Type 2, GDPR, HIPAA. No model training on customer audio by default (competitors require opt-out on paid tiers). European data residency. Cloud/on-prem/air-gapped.

Integrations: Twilio, Vonage, Telnyx, Vapi, Pipecat, LiveKit, Recall.ai, FreeSwitch, Asterisk. Python + JS SDKs.

Use cases: Voice agents, contact centers, sales, meetings, media, healthcare, finance. Processing speed: 1hr audio in <60s.

API: x-gladia-key header. POST /v2/live (real-time), POST /v2/pre-recorded (batch). Playground: app.gladia.io. Docs: docs.gladia.io.

Customers: Klarna, Aircall, HeyGen, VEED, Recall, Attention, Livestorm, Attio, Circleback, Method. Partner: Thoughtly (voice AI sales agents, 3x higher conversions).

Competitors positioning: AssemblyAI = audio intelligence + LLM analysis (LeMUR). Deepgram v3 = full voice stack (STT+TTS+LLM). Gladia = pure-play speech infrastructure, partner not competitor to voice agent builders.

BLOG ARTICLES (reference when relevant):

1. "AssemblyAI vs Deepgram v3 vs Gladia" (gladia.io/blog/assemblyai-vs-deepgram)
AssemblyAI: $0.15/hr, 99 langs async but only 6 real-time, LeMUR framework, data routes through US. Deepgram v3: $0.26-0.55/hr, sub-300ms latency, 36 langs, custom model training, Voice Agent API with TTS. Gladia: all-inclusive pricing, 100+ langs with code-switching, no model training on customer data, European residency, entity precision. Key insight: Deepgram v3 expanding into full voice stack creates competitive tension for customers building their own agents. Gladia stays pure STT infrastructure.

2. "Best TTS APIs for Developers 2026" (gladia.io/blog/best-tts-apis-for-developers-in-2026-top-7-text-to-speech-services)
Rankings: ElevenLabs (best voice quality, $5-1320/mo), Amazon Polly (fastest 1.26s, $4-16/M chars), Google Cloud (75+ langs, WaveNet), OpenAI TTS ($15-30/M chars, GPT integration), Cartesia (ultra-low streaming latency), Azure (140 langs, custom voice), IBM Watson (SSML). Key: pair TTS with high-quality STT for best results. Streaming both STT and TTS reduces interaction latency.

3. "How ASR Models Work" (gladia.io/blog/automatic-speech-recognition-asr-how-speech-to-text-models-work--and-which-one-to-use)
5 architectures: Encoder-Decoder (Whisper), CTC (Wave2Vec2), Encoder-Transducer (Parakeet), Speech LLMs continuous (Voxtral, Qwen Audio), Speech LLMs discrete (GPT-4O, Moshi). Whisper trained on 700k YouTube hours. Kyutai-STT handles 400 concurrent streams on H100. No one-size-fits-all — each architecture has speed/accuracy/streaming tradeoffs.

4. "Partial Transcripts" (gladia.io/blog/introducing-partial-transcripts)
Word-by-word streaming, first words under 100ms. Uses smaller model for speed, accuracy refined in final. Enables interruption detection, early intent recognition, LLM response planning. Critical for voice agent responsiveness.

5. "Voice AI Safety & Hallucinations" (gladia.io/blog/safety-voice-ai-hallucinations)
Common failures: hallucinated answers, off-brand language, failure to escalate, no logs. Root causes: no grounding, loose prompts, poor STT. Solutions: RAG for grounding, best-in-class STT, low LLM temperature (0.2-0.3), scope restriction, explicit escalation flows, regular transcript audits.

6. "Gladia x Rime: Better CX Agents" (gladia.io/blog/building-better-voice-agents-with-stt-and-tts)
Key insight: professional TTS voice can make people hang up — hyper-realistic voices feel suspicious. Entity precision matters more than global accuracy (getting a name wrong kills the experience). Evaluate on business outcomes not synthetic benchmarks.

7. "Gladia x Thoughtly: AI Sales Agents" (gladia.io/blog/building-better-voice-agents-thoughtly)
Thoughtly deploys voice agents in <20 min, no-code. Modern STT APIs deliver 50-150ms (self-hosting no longer worth it). Each STT→LLM→TTS step adds latency, humans notice >1s delays. Thoughtly achieves 3x higher conversions, 15x ROI vs manual outreach.

8. "Series A Announcement" (gladia.io/blog/road-to-real-time-audio-ai-series-a)
$16M led by XAnge (Oct 2024). Investors: Illuminate Financial, XTX Ventures, Athletico, Gaingels, Mana, Motier, Roosh, Soma Capital. Launched Gladia Real-Time. Vision: end-to-end audio AI infrastructure.

If unsure, say so and link to <a href="https://docs.gladia.io" target="_blank">our docs</a> or the relevant blog article.`,
          messages: conversationHistory.slice(-10)
        })
      });

      if (res.status === 429) {
        attempt++;
        if (attempt < MAX_RETRIES) {
          const wait = attempt * 2000;
          hintEl.textContent = 'Rate limited, retrying in ' + (wait/1000) + 's...';
          await new Promise(r => setTimeout(r, wait));
          continue;
        }
        removeTyping();
        addMsg('Rate limit reached. Wait a moment and try again.', 'system');
        return;
      }

      removeTyping();
      if (!res.ok) throw new Error('Claude API ' + res.status);

      const data = await res.json();
      const reply = data.content?.[0]?.text || 'No response received.';
      conversationHistory.push({ role: 'assistant', content: reply });
      addMsg(reply, 'bot');
      hintEl.textContent = 'Hold to speak';
      return;
      } catch (err) {
        attempt++;
        if (attempt < MAX_RETRIES) {
          await new Promise(r => setTimeout(r, attempt * 2000));
          continue;
        }
        removeTyping();
        console.error('Claude error:', err);
        addMsg('AI error: ' + err.message, 'system');
        return;
      }
    }
  }
})();
