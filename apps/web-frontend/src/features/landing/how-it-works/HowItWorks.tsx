'use client';

import React from 'react';
import Link from 'next/link';
import { APP_ROUTES } from '@/lib/routes';

export default function HowItWorks() {

  return (
    <section className="hiw-section" id="hiwSection">
      {/* Left column: scrollable step texts (each step = ~100vh) */}
      <div className="hiw-col-text">
        <div className="hiw-step" data-hiw-step="0">
          <div className="hiw-step-text">
            <span className="badge badge--brand">Step 1</span>
            <h2 className="hiw-heading">Connect &amp; Discover Nodes</h2>
            <p className="hiw-subtitle">
              Spin up an isolated compute room and join laptops, desktops, or cloud hosts in one command with automatic hardware discovery.
            </p>
            <ul className="hiw-features">
              <li>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="3 8 6.5 11.5 13 5"></polyline>
                </svg>
                One-command onboarding via sharedots up, QR code, &amp; sd_join_ token
              </li>
              <li>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="3 8 6.5 11.5 13 5"></polyline>
                </svg>
                Automatic CPU, RAM, GPU, &amp; Python/NumPy capability probing
              </li>
              <li>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="3 8 6.5 11.5 13 5"></polyline>
                </svg>
                HMAC-SHA256 room authentication with scoped room secrets
              </li>
              <li>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="3 8 6.5 11.5 13 5"></polyline>
                </svg>
                Rust worker daemon (tokio) with --cpu-limit &amp; --memory-limit guards
              </li>
            </ul>
          </div>
        </div>

        <div className="hiw-step" data-hiw-step="1">
          <div className="hiw-step-text">
            <span className="badge badge--brand">Step 2</span>
            <h2 className="hiw-heading">Schedule &amp; Partition</h2>
            <p className="hiw-subtitle">
              Submit Python @remote functions, WASM modules, or job specs and let the Coordinator score, reserve, and shard work.
            </p>
            <ul className="hiw-features">
              <li>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="3 8 6.5 11.5 13 5"></polyline>
                </svg>
                Resource scheduler filters eligible nodes &amp; reserves capacity atomically
              </li>
              <li>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="3 8 6.5 11.5 13 5"></polyline>
                </svg>
                Row-block partitioning for NumPy matrices &amp; .map() parallel batches
              </li>
              <li>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="3 8 6.5 11.5 13 5"></polyline>
                </svg>
                Official TypeScript SDK, Python @client.remote, CLI, &amp; Ink TUI
              </li>
              <li>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="3 8 6.5 11.5 13 5"></polyline>
                </svg>
                SQLite (better-sqlite3) persistence survives Coordinator restarts
              </li>
            </ul>
          </div>
        </div>

        <div className="hiw-step" data-hiw-step="2">
          <div className="hiw-step-text">
            <span className="badge badge--brand">Step 3</span>
            <h2 className="hiw-heading">Execute in Isolation</h2>
            <p className="hiw-subtitle">
              Dispatch tasks over binary MessagePack WebSockets while workers stream SHA-256 artifacts and execute in sandboxes.
            </p>
            <ul className="hiw-features">
              <li>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="3 8 6.5 11.5 13 5"></polyline>
                </svg>
                Sub-256 KB binary MsgPack frames with 5s PING/PONG heartbeats
              </li>
              <li>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="3 8 6.5 11.5 13 5"></polyline>
                </svg>
                Chunked HTTP artifact transfer with Range resume &amp; LRU disk cache
              </li>
              <li>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="3 8 6.5 11.5 13 5"></polyline>
                </svg>
                Pluggable Python/NumPy, Wasmtime WASI, &amp; OCI container executors
              </li>
              <li>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="3 8 6.5 11.5 13 5"></polyline>
                </svg>
                Scrubbed subprocess envs, RLIMIT_AS watchdogs, &amp; SIGKILL recovery
              </li>
            </ul>
          </div>
        </div>

        <div className="hiw-step" data-hiw-step="3">
          <div className="hiw-step-text">
            <span className="badge badge--brand">Step 4</span>
            <h2 className="hiw-heading">Aggregate &amp; Observe</h2>
            <p className="hiw-subtitle">
              Collect verified results into your SDK or pipeline while monitoring live telemetry—and control hosts via Remote-Dots.
            </p>
            <ul className="hiw-features">
              <li>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="3 8 6.5 11.5 13 5"></polyline>
                </svg>
                Automatic .npy row-block merging &amp; SHA-256 integrity verification
              </li>
              <li>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="3 8 6.5 11.5 13 5"></polyline>
                </svg>
                Live topology, worker gauges, &amp; logs in Web Dashboard and Ink TUI
              </li>
              <li>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="3 8 6.5 11.5 13 5"></polyline>
                </svg>
                Hardware-accelerated 60fps P2P Remote-Dots for Windows &amp; Android
              </li>
            </ul>
            <div className="hiw-cta-row">
              <Link href={APP_ROUTES.signup} className="btn btn-primary btn-md">
                <span className="btn-text-wrapper">
                  <span className="btn-text">Start building →</span>
                  <span className="btn-text-clone">Start building →</span>
                </span>
              </Link>
              <a href="#download" className="btn btn-secondary btn-md">
                Download Remote-Dots ↗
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
                    <span>Python @remote</span>
                  </div>
                  <div className="hiw-source-pill-clean" data-hiw-anim="" style={{ ['--anim-order' as any]: 1 }}>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#67e8f9" strokeWidth="2" strokeLinecap="round">
                      <rect x="3" y="3" width="18" height="18" rx="2"></rect>
                      <line x1="3" y1="9" x2="21" y2="9"></line>
                      <line x1="9" y1="21" x2="9" y2="9"></line>
                    </svg>
                    <span>WASM / OCI</span>
                  </div>
                  <div className="hiw-source-pill-clean" data-hiw-anim="" style={{ ['--anim-order' as any]: 2 }}>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#fde68a" strokeWidth="2" strokeLinecap="round">
                      <rect x="2" y="3" width="20" height="14" rx="2"></rect>
                      <line x1="8" y1="21" x2="16" y2="21"></line>
                      <line x1="12" y1="17" x2="12" y2="21"></line>
                    </svg>
                    <span>Rust Daemon</span>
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
                  <span>Mesh Room Connected · HMAC Verified</span>
                </div>
              </div>
            </div>

            <div className="hiw-flow-dot"></div>

            {/* Phase 1: Schedule & Partition */}
            <div className="hiw-phase" data-hiw-phase="1">
              <div className="hiw-clean-card sv-transcript-card" data-hiw-anim="" style={{ ['--anim-order' as any]: 0 }}>
                <div className="hiw-card-header">
                  <div className="hiw-card-title-wrap">
                    <span className="hiw-badge-dot"></span>
                    <span>Coordinator Resource Scheduler</span>
                  </div>
                  <span className="hiw-card-badge">
                    <span style={{ width: 4, height: 4, borderRadius: '50%', background: '#4ade80' }}></span>
                    Scheduling
                  </span>
                </div>
                <div className="hiw-card-body">
                  <div className="hiw-action-row" data-hiw-anim="" style={{ ['--anim-order' as any]: 1 }}>
                    <div className="hiw-action-left">
                      <span className="hiw-action-num">STEP 1</span>
                      <span className="hiw-action-desc">Probe worker capabilities &amp; reserve CPU/RAM ledger</span>
                    </div>
                    <span className="hiw-action-time">12ms</span>
                  </div>
                  <div className="hiw-action-row" data-hiw-anim="" style={{ ['--anim-order' as any]: 2 }}>
                    <div className="hiw-action-left">
                      <span className="hiw-action-num">STEP 2</span>
                      <span className="hiw-action-desc">Partition 2048×2048 float32 matrix into row-blocks</span>
                    </div>
                    <span className="hiw-action-time">18ms</span>
                  </div>
                  <div className="hiw-action-row" data-hiw-anim="" style={{ ['--anim-order' as any]: 3 }}>
                    <div className="hiw-action-left">
                      <span className="hiw-action-num">STEP 3</span>
                      <span className="hiw-action-desc">Dispatch TASK_ASSIGN over binary MsgPack WS</span>
                    </div>
                    <span className="hiw-action-time">9ms</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Phase 2: Execute */}
            <div className="hiw-phase" data-hiw-phase="2">
              <div className="hiw-clean-card sv-enrich-card" data-hiw-anim="" style={{ ['--anim-order' as any]: 0 }}>
                <div className="hiw-card-header">
                  <div className="hiw-card-title-wrap">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#c4b5fd" strokeWidth="2" strokeLinecap="round">
                      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon>
                    </svg>
                    <span>Rust Worker Execution Plane</span>
                  </div>
                  <span className="hiw-card-badge">Sandboxed</span>
                </div>
                <div className="hiw-card-body">
                  <div className="hiw-act-dispatch">
                    <div className="hiw-dispatch-item" data-hiw-anim="" style={{ ['--anim-order' as any]: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span className="hiw-dispatch-tag hiw-tag-purple">PYTHON</span>
                        <span className="hiw-dispatch-val">numpy.dot(block_a, mat_b)</span>
                      </div>
                      <span className="hiw-dispatch-status">RLIMIT Guarded</span>
                    </div>
                    <div className="hiw-dispatch-item" data-hiw-anim="" style={{ ['--anim-order' as any]: 2 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span className="hiw-dispatch-tag hiw-tag-cyan">WASM</span>
                        <span className="hiw-dispatch-val">Wasmtime Fuel-Metered WASI</span>
                      </div>
                      <span className="hiw-dispatch-status">Isolated</span>
                    </div>
                    <div className="hiw-dispatch-item" data-hiw-anim="" style={{ ['--anim-order' as any]: 3 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span className="hiw-dispatch-tag hiw-tag-amber">CACHE</span>
                        <span className="hiw-dispatch-val">SHA-256 Artifact Verified (0 errors)</span>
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

            {/* Phase 3: Aggregate */}
            <div className="hiw-phase" data-hiw-phase="3">
              <div className="hiw-clean-card sv-integrate-card" data-hiw-anim="" style={{ ['--anim-order' as any]: 0 }}>
                <div className="hiw-card-header">
                  <div className="hiw-card-title-wrap">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#4ade80" strokeWidth="2" strokeLinecap="round">
                      <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path>
                    </svg>
                    <span>Aggregated Job Result</span>
                  </div>
                  <span className="hiw-card-badge" style={{ color: '#4ade80', borderColor: 'rgba(74, 222, 128, 0.3)', background: 'rgba(74, 222, 128, 0.1)' }}>
                    200 OK
                  </span>
                </div>
                <div className="hiw-card-body">
                  <div className="hiw-json-block" data-hiw-anim="" style={{ ['--anim-order' as any]: 1 }}>
                    <div>{'{'}</div>
                    <div style={{ paddingLeft: 14 }}>
                      <span className="hiw-json-key">&quot;status&quot;</span>: <span className="hiw-json-str">&quot;completed&quot;</span>,
                    </div>
                    <div style={{ paddingLeft: 14 }}>
                      <span className="hiw-json-key">&quot;job_id&quot;</span>: <span className="hiw-json-str">&quot;SD-8192&quot;</span>,
                    </div>
                    <div style={{ paddingLeft: 14 }}>
                      <span className="hiw-json-key">&quot;duration_ms&quot;</span>: <span className="hiw-json-num">875</span>,
                    </div>
                    <div style={{ paddingLeft: 14 }}>
                      <span className="hiw-json-key">&quot;sha256_verified&quot;</span>: <span className="hiw-json-bool">true</span>
                    </div>
                    <div>{'}'}</div>
                  </div>
                  <div className="hiw-integrations-bar" data-hiw-anim="" style={{ ['--anim-order' as any]: 2 }}>
                    <div className="hiw-int-item">
                      <span className="hiw-int-check">✓</span> .npy Merged
                    </div>
                    <div className="hiw-int-item">
                      <span className="hiw-int-check">✓</span> Ink TUI
                    </div>
                    <div className="hiw-int-item">
                      <span className="hiw-int-check">✓</span> Remote-Dots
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
