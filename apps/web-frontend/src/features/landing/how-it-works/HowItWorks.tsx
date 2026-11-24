'use client';

import React from 'react';

export default function HowItWorks() {

  return (
    <section className="hiw-section" id="hiwSection">
      {/* Left column: scrollable step texts (each step = ~100vh) */}
      <div className="hiw-col-text">
        <div className="hiw-step" data-hiw-step="0">
          <div className="hiw-step-text">
            <span className="badge badge--brand">Step 1</span>
            <h2 className="hiw-heading">Capture DOM &amp; Viewport</h2>
            <p className="hiw-subtitle">
              Stream live DOM snapshots, accessibility trees, and visual coordinates from real browsers with sub-100ms latency.
            </p>
            <ul className="hiw-features">
              <li>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="3 8 6.5 11.5 13 5"></polyline>
                </svg>
                WebSocket streaming, headless Chromium, &amp; live multi-tab sessions
              </li>
              <li>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="3 8 6.5 11.5 13 5"></polyline>
                </svg>
                Dynamic shadow DOM, iframes, &amp; SPAs resolved automatically
              </li>
              <li>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="3 8 6.5 11.5 13 5"></polyline>
                </svg>
                Official SDKs for Python, TypeScript, Node.js, &amp; cURL
              </li>
              <li>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="3 8 6.5 11.5 13 5"></polyline>
                </svg>
                Visual coordinate grounding synchronized with live DOM mutations
              </li>
            </ul>
          </div>
        </div>

        <div className="hiw-step" data-hiw-step="1">
          <div className="hiw-step-text">
            <span className="badge badge--brand">Step 2</span>
            <h2 className="hiw-heading">Reason &amp; Plan</h2>
            <p className="hiw-subtitle">
              Decompose natural language user requests into atomic, self-correcting browser action sequences.
            </p>
            <ul className="hiw-features">
              <li>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="3 8 6.5 11.5 13 5"></polyline>
                </svg>
                Multimodal reasoning models (DOM tree + visual screenshots)
              </li>
              <li>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="3 8 6.5 11.5 13 5"></polyline>
                </svg>
                Self-healing recovery loops on popups, cookie banners, &amp; captchas
              </li>
              <li>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="3 8 6.5 11.5 13 5"></polyline>
                </svg>
                Few-shot trajectory memory of previous successful paths
              </li>
              <li>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="3 8 6.5 11.5 13 5"></polyline>
                </svg>
                Natural language goal execution with zero hardcoded CSS selectors
              </li>
            </ul>
          </div>
        </div>

        <div className="hiw-step" data-hiw-step="2">
          <div className="hiw-step-text">
            <span className="badge badge--brand">Step 3</span>
            <h2 className="hiw-heading">Actuate &amp; Transact</h2>
            <p className="hiw-subtitle">
              Synthesize human-like mouse movements, keystrokes, form fills, and complete end-to-end web workflows.
            </p>
            <ul className="hiw-features">
              <li>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="3 8 6.5 11.5 13 5"></polyline>
                </svg>
                E-Commerce checkouts, flight/hotel booking, &amp; data extraction
              </li>
              <li>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="3 8 6.5 11.5 13 5"></polyline>
                </svg>
                Stateful session cookie persistence &amp; proxy rotation
              </li>
              <li>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="3 8 6.5 11.5 13 5"></polyline>
                </svg>
                Anti-bot fingerprint masking on enterprise browser clusters
              </li>
              <li>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="3 8 6.5 11.5 13 5"></polyline>
                </svg>
                Real-time visual execution trace &amp; live session replay
              </li>
            </ul>
          </div>
        </div>

        <div className="hiw-step" data-hiw-step="3">
          <div className="hiw-step-text">
            <span className="badge badge--brand">Step 4</span>
            <h2 className="hiw-heading">Self-Learn &amp; Integrate</h2>
            <p className="hiw-subtitle">
              Pipe structured execution payloads into your databases, CRM, or downstream agent workflows with 99.99% reliability.
            </p>
            <ul className="hiw-features">
              <li>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="3 8 6.5 11.5 13 5"></polyline>
                </svg>
                Structured JSON outputs ready for vector databases &amp; webhooks
              </li>
              <li>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="3 8 6.5 11.5 13 5"></polyline>
                </svg>
                Trajectory memory cache: subsequent runs execute 3x faster
              </li>
              <li>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="3 8 6.5 11.5 13 5"></polyline>
                </svg>
                SOC 2 Type II certified with isolated headless browser environments
              </li>
            </ul>
            <div className="hiw-cta-row">
              <a href="#get-started" className="btn btn-primary btn-md">
                <span className="btn-text-wrapper">
                  <span className="btn-text">Start building →</span>
                  <span className="btn-text-clone">Start building →</span>
                </span>
              </a>
              <a href="#features" className="btn btn-secondary btn-md">
                View API Reference ↗
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Right column: sticky diagram panel — continuous flow with live Moving Laser Beams */}
      <div className="hiw-col-diagram">
        <div className="hiw-diagram-stage">
          <div className="hiw-diagram-flow">
            {/* Continuous High-Velocity Laser Conduit Spine */}
            <div className="hiw-laser-conduit" aria-hidden="true">
              <div className="hiw-laser-track"></div>
              <div className="hiw-laser-beam hiw-laser-beam--1"></div>
              <div className="hiw-laser-beam hiw-laser-beam--2"></div>
              <div className="hiw-laser-beam hiw-laser-beam--3"></div>
            </div>

            {/* Dynamic SVG Flow Trace Container */}
            <div className="hiw-flow-line" aria-hidden="true"></div>

            {/* Phase 0: Capture & Multi-Modal Ingestion */}
            <div className="hiw-phase" data-hiw-phase="0">
              <div className="hiw-capture-panel">
                <div className="hiw-sources-row hiw-capture-sources">
                  <div className="hiw-source-pill-clean" data-hiw-anim="" style={{ ['--anim-order' as any]: 0 }}>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#c4b5fd" strokeWidth="2" strokeLinecap="round">
                      <circle cx="12" cy="12" r="10"></circle>
                      <circle cx="12" cy="12" r="3"></circle>
                    </svg>
                    <span>Goal Intent</span>
                  </div>
                  <div className="hiw-source-pill-clean" data-hiw-anim="" style={{ ['--anim-order' as any]: 1 }}>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#67e8f9" strokeWidth="2" strokeLinecap="round">
                      <rect x="3" y="3" width="18" height="18" rx="2"></rect>
                      <line x1="3" y1="9" x2="21" y2="9"></line>
                      <line x1="9" y1="21" x2="9" y2="9"></line>
                    </svg>
                    <span>DOM Stream</span>
                  </div>
                  <div className="hiw-source-pill-clean" data-hiw-anim="" style={{ ['--anim-order' as any]: 2 }}>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#fde68a" strokeWidth="2" strokeLinecap="round">
                      <rect x="2" y="3" width="20" height="14" rx="2"></rect>
                      <line x1="8" y1="21" x2="16" y2="21"></line>
                      <line x1="12" y1="17" x2="12" y2="21"></line>
                    </svg>
                    <span>Live Viewport</span>
                  </div>
                </div>

                {/* Continuously Animated Converging Laser Beams */}
                <div className="hiw-converge-wrap" data-hiw-anim="" style={{ ['--anim-order' as any]: 3 }}>
                  <svg className="hiw-converge-svg" viewBox="0 0 320 54" fill="none" preserveAspectRatio="xMidYMid meet">
                    <defs>
                      <linearGradient id="hiwGradLeft" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#c4b5fd" stopOpacity="0.2" />
                        <stop offset="60%" stopColor="#c4b5fd" stopOpacity="0.9" />
                        <stop offset="100%" stopColor="#ffffff" stopOpacity="1" />
                      </linearGradient>
                      <linearGradient id="hiwGradMid" x1="0%" y1="0%" x2="0%" y2="100%">
                        <stop offset="0%" stopColor="#67e8f9" stopOpacity="0.2" />
                        <stop offset="60%" stopColor="#67e8f9" stopOpacity="0.9" />
                        <stop offset="100%" stopColor="#ffffff" stopOpacity="1" />
                      </linearGradient>
                      <linearGradient id="hiwGradRight" x1="100%" y1="0%" x2="0%" y2="100%">
                        <stop offset="0%" stopColor="#fde68a" stopOpacity="0.2" />
                        <stop offset="60%" stopColor="#fde68a" stopOpacity="0.9" />
                        <stop offset="100%" stopColor="#ffffff" stopOpacity="1" />
                      </linearGradient>
                      <filter id="hiwLaserGlow" x="-50%" y="-50%" width="200%" height="200%">
                        <feGaussianBlur in="SourceGraphic" stdDeviation="2.5" result="blur" />
                        <feMerge>
                          <feMergeNode in="blur" />
                          <feMergeNode in="SourceGraphic" />
                        </feMerge>
                      </filter>
                    </defs>

                    {/* Static subtle guide tracks */}
                    <path d="M 50 0 L 50 26 Q 50 42 68 42 L 160 42 L 160 54" stroke="rgba(148, 122, 252, 0.22)" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                    <path d="M 160 0 L 160 54" stroke="rgba(103, 232, 249, 0.22)" strokeWidth="1.5" fill="none" strokeLinecap="round" />
                    <path d="M 270 0 L 270 26 Q 270 42 252 42 L 160 42 L 160 54" stroke="rgba(253, 230, 138, 0.22)" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />

                    {/* Dynamic Moving Laser Pulses (dash flow) */}
                    <path className="hiw-converge-beam hiw-converge-beam--left" d="M 50 0 L 50 26 Q 50 42 68 42 L 160 42 L 160 54" stroke="url(#hiwGradLeft)" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round" filter="url(#hiwLaserGlow)" />
                    <path className="hiw-converge-beam hiw-converge-beam--mid" d="M 160 0 L 160 54" stroke="url(#hiwGradMid)" strokeWidth="2.5" fill="none" strokeLinecap="round" filter="url(#hiwLaserGlow)" />
                    <path className="hiw-converge-beam hiw-converge-beam--right" d="M 270 0 L 270 26 Q 270 42 252 42 L 160 42 L 160 54" stroke="url(#hiwGradRight)" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round" filter="url(#hiwLaserGlow)" />

                    {/* Continuously Travelling Laser Photons */}
                    <circle r="3.5" fill="#ffffff" filter="url(#hiwLaserGlow)">
                      <animateMotion dur="1.5s" repeatCount="indefinite" path="M 50 0 L 50 26 Q 50 42 68 42 L 160 42 L 160 54" />
                    </circle>
                    <circle r="3" fill="#ffffff" filter="url(#hiwLaserGlow)">
                      <animateMotion dur="1.2s" repeatCount="indefinite" path="M 160 0 L 160 54" />
                    </circle>
                    <circle r="3.5" fill="#ffffff" filter="url(#hiwLaserGlow)">
                      <animateMotion dur="1.6s" repeatCount="indefinite" path="M 270 0 L 270 26 Q 270 42 252 42 L 160 42 L 160 54" />
                    </circle>

                    {/* Convergence Pulse Burst at (160, 54) */}
                    <circle cx="160" cy="54" r="5" fill="none" stroke="#c4b5fd" strokeWidth="1.5">
                      <animate attributeName="r" values="3;12;3" dur="1.8s" repeatCount="indefinite" />
                      <animate attributeName="opacity" values="0.85;0;0.85" dur="1.8s" repeatCount="indefinite" />
                    </circle>
                  </svg>
                </div>

                {/* Gateway Initialized Node */}
                <div className="hiw-gateway-pill hiw-capture-result" data-hiw-anim="" style={{ ['--anim-order' as any]: 4 }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12"></polyline>
                  </svg>
                  <span>Chromium Session Initialized · 42ms</span>
                </div>
              </div>
            </div>

            <div className="hiw-flow-dot"></div>

            {/* Phase 1: Reason & Plan */}
            <div className="hiw-phase" data-hiw-phase="1">
              <div className="hiw-clean-card sv-transcript-card" data-hiw-anim="" style={{ ['--anim-order' as any]: 0 }}>
                <div className="hiw-card-header">
                  <div className="hiw-card-title-wrap">
                    <span className="hiw-badge-dot"></span>
                    <span>Autonomous Agent Planner</span>
                  </div>
                  <span className="hiw-card-badge">
                    <span style={{ width: 4, height: 4, borderRadius: '50%', background: '#4ade80' }}></span>
                    Reasoning
                  </span>
                </div>
                <div className="hiw-card-body">
                  <div className="hiw-action-row" data-hiw-anim="" style={{ ['--anim-order' as any]: 1 }}>
                    <div className="hiw-action-left">
                      <span className="hiw-action-num">STEP 1</span>
                      <span className="hiw-action-desc">Parse DOM tree &amp; identify catalog filter parameters</span>
                    </div>
                    <span className="hiw-action-time">14ms</span>
                  </div>
                  <div className="hiw-action-row" data-hiw-anim="" style={{ ['--anim-order' as any]: 2 }}>
                    <div className="hiw-action-left">
                      <span className="hiw-action-num">STEP 2</span>
                      <span className="hiw-action-desc">Select lowest fare non-stop flight &amp; proceed</span>
                    </div>
                    <span className="hiw-action-time">22ms</span>
                  </div>
                  <div className="hiw-action-row" data-hiw-anim="" style={{ ['--anim-order' as any]: 3 }}>
                    <div className="hiw-action-left">
                      <span className="hiw-action-num">STEP 3</span>
                      <span className="hiw-action-desc">Auto-fill passenger details &amp; verify seat matrix</span>
                    </div>
                    <span className="hiw-action-time">18ms</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Phase 2: Actuate */}
            <div className="hiw-phase" data-hiw-phase="2">
              <div className="hiw-clean-card sv-enrich-card" data-hiw-anim="" style={{ ['--anim-order' as any]: 0 }}>
                <div className="hiw-card-header">
                  <div className="hiw-card-title-wrap">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#c4b5fd" strokeWidth="2" strokeLinecap="round">
                      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon>
                    </svg>
                    <span>Live Browser Actuation Engine</span>
                  </div>
                  <span className="hiw-card-badge">Stealth Active</span>
                </div>
                <div className="hiw-card-body">
                  <div className="hiw-act-dispatch">
                    <div className="hiw-dispatch-item" data-hiw-anim="" style={{ ['--anim-order' as any]: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span className="hiw-dispatch-tag hiw-tag-purple">CLICK</span>
                        <span className="hiw-dispatch-val">#seat-select-14A</span>
                      </div>
                      <span className="hiw-dispatch-status">Confidence 99.8%</span>
                    </div>
                    <div className="hiw-dispatch-item" data-hiw-anim="" style={{ ['--anim-order' as any]: 2 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span className="hiw-dispatch-tag hiw-tag-cyan">INPUT</span>
                        <span className="hiw-dispatch-val">Simulated Human Keystrokes</span>
                      </div>
                      <span className="hiw-dispatch-status">Verified</span>
                    </div>
                    <div className="hiw-dispatch-item" data-hiw-anim="" style={{ ['--anim-order' as any]: 3 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span className="hiw-dispatch-tag hiw-tag-amber">MUTATION</span>
                        <span className="hiw-dispatch-val">DOM State Settled (0 errors)</span>
                      </div>
                      <span className="hiw-dispatch-status">Synced</span>
                    </div>
                  </div>
                  <div className="hiw-progress-conduit" data-hiw-anim="" style={{ ['--anim-order' as any]: 4 }}>
                    <div className="hiw-progress-beam"></div>
                  </div>
                </div>
              </div>
            </div>

            {/* Phase 3: Integrate */}
            <div className="hiw-phase" data-hiw-phase="3">
              <div className="hiw-clean-card sv-integrate-card" data-hiw-anim="" style={{ ['--anim-order' as any]: 0 }}>
                <div className="hiw-card-header">
                  <div className="hiw-card-title-wrap">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#4ade80" strokeWidth="2" strokeLinecap="round">
                      <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path>
                    </svg>
                    <span>Verified Output Stream</span>
                  </div>
                  <span className="hiw-card-badge" style={{ color: '#4ade80', borderColor: 'rgba(74, 222, 128, 0.3)', background: 'rgba(74, 222, 128, 0.1)' }}>
                    200 OK
                  </span>
                </div>
                <div className="hiw-card-body">
                  <div className="hiw-json-block" data-hiw-anim="" style={{ ['--anim-order' as any]: 1 }}>
                    <div>{'{'}</div>
                    <div style={{ paddingLeft: 14 }}>
                      <span className="hiw-json-key">&quot;status&quot;</span>: <span className="hiw-json-str">&quot;confirmed&quot;</span>,
                    </div>
                    <div style={{ paddingLeft: 14 }}>
                      <span className="hiw-json-key">&quot;booking_id&quot;</span>: <span className="hiw-json-str">&quot;SLAB-8192&quot;</span>,
                    </div>
                    <div style={{ paddingLeft: 14 }}>
                      <span className="hiw-json-key">&quot;duration_total&quot;</span>: <span className="hiw-json-num">1.84</span>,
                    </div>
                    <div style={{ paddingLeft: 14 }}>
                      <span className="hiw-json-key">&quot;trajectory_cached&quot;</span>: <span className="hiw-json-bool">true</span>
                    </div>
                    <div>{'}'}</div>
                  </div>
                  <div className="hiw-integrations-bar" data-hiw-anim="" style={{ ['--anim-order' as any]: 2 }}>
                    <div className="hiw-int-item">
                      <span className="hiw-int-check">✓</span> Webhook
                    </div>
                    <div className="hiw-int-item">
                      <span className="hiw-int-check">✓</span> Vector DB
                    </div>
                    <div className="hiw-int-item">
                      <span className="hiw-int-check">✓</span> Database
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
