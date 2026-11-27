"use client";

import React, { useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Lock,
  Pause,
  Play,
  QrCode,
  Smartphone,
  Sparkles,
  Terminal,
} from "lucide-react";
import { MONO_FONT } from "../download/RemoteDotsAIHowItWorks";

interface ExplainerScene {
  id: string;
  tag: string;
  headline: string;
  subline: string;
  visual: "pocket" | "voice" | "agent" | "qr" | "models" | "joystick";
}

const SCENES: ExplainerScene[] = [
  {
    id: "remote-moment",
    tag: "01 · Anywhere",
    headline: "Your phone is in your pocket. Your workstation is miles away.",
    subline:
      "When a build breaks, a render freezes, or you need a file on your PC, you shouldn't need to carry a laptop.",
    visual: "pocket",
  },
  {
    id: "voice-input",
    tag: "02 · Speak or Type",
    headline: "Describe the outcome in plain English.",
    subline:
      'Say or type "Export slides as PDF and email the team" or "Search Google Flights for Delhi to Mumbai tomorrow" — chat answers stay on mobile; desktop work dispatches instantly.',
    visual: "voice",
  },
  {
    id: "agent-loop",
    tag: "03 · Autonomous Loop",
    headline: "Reading your screen. Planning steps. Executing live.",
    subline:
      "The agent combines shell execution, Chrome PinchTab automation, accessibility trees, and OmniParser vision while streaming live frames back to your phone.",
    visual: "agent",
  },
  {
    id: "qr-tunnel",
    tag: "04 · Zero Config Security",
    headline: "One QR scan. Encrypted DTLS tunnel.",
    subline:
      "Connects over Direct LAN first, falls back to Tailscale VPN or Cloudflare Tunnel with zero port forwarding, and protects risky commands behind DualToolEvaluator approvals.",
    visual: "qr",
  },
  {
    id: "models-sub",
    tag: "05 · Any Model or CLI Subscription",
    headline: "Use API keys or your existing ChatGPT Plus, Claude, or Gemini login.",
    subline:
      "Mix a fast Conversation Model with a powerful Execution Model, toggle Extended Thinking, and route requests through the local CLI Subscription Proxy with zero API costs.",
    visual: "models",
  },
  {
    id: "layouts-joystick",
    tag: "06 · Full Control",
    headline: "5 adaptive layouts plus a landscape virtual joystick.",
    subline:
      "Switch between Split View, Video Focus, Thread Focus, Side-by-Side, and Fullscreen Video — or tap the Hand icon for direct cursor movement, hold-to-drag, scroll, and shortcut keys.",
    visual: "joystick",
  },
];

function SceneVisual({ visual }: { visual: ExplainerScene["visual"] }) {
  switch (visual) {
    case "pocket":
      return (
        <div className="flex flex-col items-center justify-center gap-4 text-center py-6">
          <div className="relative flex items-center justify-center">
            <span className="absolute h-24 w-24 rounded-full bg-[#7C3AED]/20 animate-ping" />
            <div className="relative h-16 w-16 rounded-2xl border border-[#8B5CF6]/45 bg-[#6D28D9]/25 flex items-center justify-center text-[#DDD6FE]">
              <Smartphone className="w-8 h-8" />
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs text-white/60">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>Workstation reachable over LAN · Tailscale · Tunnel</span>
          </div>
        </div>
      );
    case "voice":
      return (
        <div className="w-full max-w-md mx-auto space-y-3 py-3">
          <div className="flex items-center gap-2">
            {[0.4, 0.9, 0.6, 1, 0.5, 0.8, 0.4].map((h, i) => (
              <span
                key={i}
                className="w-1 rounded-full bg-[#A78BFA] animate-pulse"
                style={{
                  height: `${Math.round(h * 22)}px`,
                  animationDelay: `${i * 90}ms`,
                }}
              />
            ))}
            <span className="text-xs text-white/55 ml-2">
              Aurora Voice Capture
            </span>
          </div>
          <div className="rounded-xl border border-[#8B5CF6]/40 bg-[#6D28D9]/25 px-4 py-3 text-sm text-white">
            &ldquo;My server keeps crashing &mdash; check the logs, restart the container, and confirm health.&rdquo;
          </div>
          <div className="flex items-center gap-2 text-xs text-[#C4B5FD]">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Classified as desktop execution &rarr; routing via WebRTC</span>
          </div>
        </div>
      );
    case "agent":
      return (
          <div
            className="w-full max-w-md mx-auto rounded-xl border border-white/[0.14] bg-[#333333] p-4 text-xs space-y-2"
            style={{ fontFamily: MONO_FONT }}
          >
            <div className="text-emerald-300">&#10003; Reading your screen (OmniParser V2)...</div>
            <div className="text-emerald-300">&#10003; Planning steps (2 tools queued)...</div>
            <div className="text-[#DDD6FE]">&#9656; Executing actions on your computer...</div>
            <div className="text-white/75">Done in 8.4s &mdash; streaming updated desktop frame.</div>
          </div>
      );
    case "qr":
      return (
        <div className="flex flex-col sm:flex-row items-center justify-center gap-6 py-4">
          <div className="h-24 w-24 rounded-2xl border border-[#8B5CF6]/45 bg-[#6D28D9]/20 flex items-center justify-center text-[#DDD6FE]">
            <QrCode className="w-12 h-12" />
          </div>
          <div className="space-y-2 text-left text-xs">
            <div className="flex items-center gap-2 text-emerald-400">
              <Lock className="w-4 h-4" />
              <span>30-day biometric pairing token or Temp QR</span>
            </div>
            <div className="text-white/75">
              Same Wi-Fi (LAN) &bull; Tailscale VPN &bull; Cloudflare Tunnel
            </div>
            <div className="text-white/55">
              High-risk CLI actions pause for tap approval on mobile.
            </div>
          </div>
        </div>
      );
    case "models":
      return (
        <div className="w-full max-w-md mx-auto space-y-2.5 py-2">
          <div className="grid grid-cols-3 gap-2 text-center">
            {[
              { name: "ChatGPT Plus", sub: "Codex :3458" },
              { name: "Claude Pro", sub: "CLI :3456" },
              { name: "Gemini Adv", sub: "CLI :3457" },
            ].map((p) => (
              <div
                key={p.name}
                className="rounded-lg border border-[#8B5CF6]/35 bg-[#7C3AED]/15 px-2.5 py-2.5"
              >
                <div className="text-xs font-medium text-white">{p.name}</div>
                <div className="text-[11px] text-[#C4B5FD] mt-0.5">{p.sub}</div>
              </div>
            ))}
          </div>
          <div className="rounded-lg border border-white/[0.08] bg-white/[0.03] px-3.5 py-2 text-xs text-white/70 text-center">
            Or switch anytime to Gemini, OpenAI, Anthropic, or OpenRouter API keys.
          </div>
        </div>
      );
    case "joystick":
      return (
          <div className="w-full max-w-md mx-auto flex items-center justify-between gap-4 rounded-xl border border-white/[0.14] bg-[#333333] p-4">
          <div className="h-16 w-16 rounded-full border border-[#8B5CF6]/45 bg-[#6D28D9]/20 flex items-center justify-center shrink-0">
            <div className="h-7 w-7 rounded-full bg-[#A78BFA]/70 border border-white/40" />
          </div>
          <div className="flex-1 space-y-1.5 text-xs text-white/75">
            <div className="text-white font-medium">
              Landscape Manual Control
            </div>
            <div>Hold L + Joystick to drag &bull; R = right-click</div>
            <div>Continuous ▲/▼ scroll + Esc / Tab / Copy / Paste keys</div>
          </div>
        </div>
      );
  }
}

const SECTION_JUMPS = [
  { href: "#connectivity", label: "Connectivity" },
  { href: "#features", label: "Features & Experience" },
  { href: "#agent-tools", label: "33 Agent Tools" },
  { href: "#model-providers", label: "Model Providers" },
  { href: "#skills", label: "Skills" },
  { href: "#security", label: "Security & Away Mode" },
  { href: "#use-cases", label: "Use Cases" },
];

export default function RemoteDotsAnimatedExplainer() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [autoplay, setAutoplay] = useState(true);

  useEffect(() => {
    if (!autoplay) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % SCENES.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [autoplay]);

  const current = SCENES[activeIndex]!;
  const pct = ((activeIndex + 1) / SCENES.length) * 100;

  return (
    <div className="relative z-10 mx-auto max-w-[1280px] px-6 md:px-10">
      {/* Interactive Animated Explainer */}
      <section aria-label="Animated Explainer" className="pt-8 pb-16">
        <div className="text-center max-w-3xl mx-auto mb-10">
          <div className="tag-label justify-center mb-4">
            <span className="tag-indicator" />
            <span className="tag-text">Interactive Walkthrough</span>
          </div>
          <h1 className="text-3xl md:text-5xl font-medium tracking-[-0.02em] text-white mb-4">
            RemoteDots AI &mdash; Complete Architecture &amp; Explainer
          </h1>
          <p className="text-base md:text-lg text-white/65 leading-relaxed mb-6">
            Walk through the live animated explainer below, then explore every
            subsystem: connectivity, mobile UI modes, 33 automation tools, model
            providers, skills, security, and real-world use cases.
          </p>

          <nav
            aria-label="Page sections"
            className="flex flex-wrap items-center justify-center gap-2"
          >
            {SECTION_JUMPS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="rounded-full border border-white/[0.14] bg-[#333333] px-3.5 py-1.5 text-xs text-white/90 hover:border-[#8B5CF6]/70 hover:text-white transition-colors"
              >
                {item.label}
              </a>
            ))}
          </nav>
        </div>

        {/* Interactive Stage */}
        <div className="relative rounded-2xl border border-white/[0.12] bg-[#030305] p-6 md:p-10 overflow-hidden">
          {/* Progress strip */}
          <div className="-mx-6 md:-mx-10 -mt-6 md:-mt-10 px-6 md:px-10 py-4 bg-[#333333] border-b border-white/[0.12] flex flex-wrap items-center justify-between gap-3 mb-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#8B5CF6]/35 bg-[#7C3AED]/20 px-3 py-1 text-xs font-medium text-[#DDD6FE]">
              <Terminal className="w-3.5 h-3.5" />
              {current.tag}
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setActiveIndex((prev) => (prev - 1 + SCENES.length) % SCENES.length)
                }
                aria-label="Previous scene"
                className="inline-flex items-center justify-center h-8 w-8 rounded-lg border border-white/15 bg-white/[0.04] text-white/80 hover:border-[#8B5CF6]/50 hover:text-white transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setAutoplay((p) => !p)}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-white/15 bg-white/[0.04] text-xs font-medium text-white/85 hover:border-[#8B5CF6]/50 hover:text-white transition-colors"
              >
                {autoplay ? (
                  <>
                    <Pause className="w-3.5 h-3.5" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" />
                    <span>Auto-Play</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveIndex((prev) => (prev + 1) % SCENES.length)}
                aria-label="Next scene"
                className="inline-flex items-center justify-center h-8 w-8 rounded-lg border border-white/15 bg-white/[0.04] text-white/80 hover:border-[#8B5CF6]/50 hover:text-white transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="h-1 w-full rounded-full bg-white/[0.08] overflow-hidden mb-8">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#6D28D9] to-[#A78BFA] transition-all duration-500"
              style={{ width: `${pct}%` }}
            />
          </div>

          {/* Stage Body */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center min-h-[250px]">
            <div className="lg:col-span-6 space-y-4">
              <h2 className="text-2xl md:text-3xl font-medium tracking-tight text-white leading-snug">
                {current.headline}
              </h2>
              <p className="text-sm md:text-base text-white/70 leading-relaxed">
                {current.subline}
              </p>
            </div>

            <div className="lg:col-span-6 rounded-xl border border-white/[0.14] bg-[#333333] p-5">
              <SceneVisual visual={current.visual} />
            </div>
          </div>

          {/* Scene Selector Dots */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 mt-8 pt-6 border-t border-white/[0.08]">
            {SCENES.map((scene, idx) => {
              const active = idx === activeIndex;
              return (
                <button
                  key={scene.id}
                  type="button"
                  onClick={() => {
                    setAutoplay(false);
                    setActiveIndex(idx);
                  }}
                  className={`text-left rounded-lg border px-3 py-2 transition-colors ${
                    active
                      ? "border-[#8B5CF6]/70 bg-[#7C3AED]/20 text-white"
                      : "border-white/[0.07] bg-white/[0.02] text-white/55 hover:border-white/20 hover:text-white/85"
                  }`}
                >
                  <div className="text-xs font-medium truncate">{scene.tag}</div>
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
