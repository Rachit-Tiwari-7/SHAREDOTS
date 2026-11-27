"use client";

import React from "react";
import { Filter, Lock, Shield, Smartphone, XCircle } from "lucide-react";
import {
  CardTitleBar,
  GlassArchGroup,
  MONO_FONT,
  SectionHeading,
  SummaryCardsGrid,
  type SummaryCardItem,
  useRevealOnView,
} from "./HowItWorksPrimitives";

const SUMMARIES: SummaryCardItem[] = [
  {
    icon: <Shield className="w-4 h-4" />,
    category: "PHYSICAL SECURITY",
    title: "Away Mode",
    desc: "Locks your physical screen behind a dark PIN overlay while keeping live WebRTC streaming uninterrupted on your phone.",
  },
  {
    icon: <Filter className="w-4 h-4" />,
    category: "EXECUTION SAFETY",
    title: "Command Classification",
    desc: "Every action passes through a 7-step rule cascade before running — risky scripts isolate into Docker, destructive actions ask first.",
  },
  {
    icon: <Lock className="w-4 h-4" />,
    category: "CONNECTION TRUST",
    title: "End-to-End Encrypted",
    desc: "Peer-to-peer WebRTC protected by DTLS SHA-256 fingerprints, hardware biometric unlock, and automatic token rotation.",
  },
  {
    icon: <Smartphone className="w-4 h-4" />,
    category: "DEVICE VISIBILITY",
    title: "Paired Device Management",
    desc: "Inspect every paired phone or tablet, check its active route and location, and revoke access in one tap.",
  },
];

export default function SecuritySection() {
  const { ref, visible } = useRevealOnView();

  const evaluatorSteps = [
    { n: "1", rule: "Explicit user host action", result: "run on host", tone: "text-emerald-400" },
    { n: "2", rule: "GUI / browser / screen observation", result: "run on host", tone: "text-emerald-400" },
    { n: "3", rule: "Unrecognized script or binary", result: "sandbox it", tone: "text-amber-300" },
    { n: "4", rule: "Forbidden destructive command (rm -rf /, format)", result: "block completely", tone: "text-red-400" },
    { n: "5", rule: "Touches protected path (/root, C:\\Windows)", result: "sandbox it", tone: "text-amber-300" },
    { n: "6", rule: "Destructive pattern (rm, kill, DROP TABLE)", result: "ask phone first", tone: "text-yellow-300" },
    { n: "7", rule: "Standard verified command", result: "run on host", tone: "text-emerald-400" },
  ];

  const sandboxCaps = [
    { what: "No network access", detail: "Isolated from internet" },
    { what: "256 MB memory limit", detail: "No OOM host impact" },
    { what: "50% CPU cap", detail: "Prevents CPU starvation" },
    { what: "100 process cap", detail: "Fork-bomb protection" },
    { what: "Read-only rootfs", detail: "Immutable image" },
    { what: "Dropped capabilities", detail: "Runs unprivileged" },
  ];

  return (
    <section
      id="security"
      aria-label="Security Architecture"
      className="relative z-10 py-20 px-6 md:px-10 border-t border-white/10"
    >
      <div ref={ref} className="mx-auto max-w-[1280px]">
        <SectionHeading
          tag="Defense in Depth"
          title="Security"
          subtitle="Multi-layer protection from physical desk privacy (Away Mode) to command classification, Docker sandboxing, and DTLS encryption."
          visible={visible}
        />

        <div className="space-y-5 mb-6">
          {/* Row 1: Away Mode */}
          <GlassArchGroup visible={visible} delay={100}>
            <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-white/[0.08]">
              {/* Bystander vs Owner */}
              <div className="flex flex-col gap-4 p-6">
                <CardTitleBar label="Away Mode" sub="away_mode.rs · Physical Privacy" />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="rounded-xl bg-black/70 border border-white/[0.08] p-4">
                    <div
                      className="text-[11px] uppercase tracking-wider text-white/50 mb-3"
                      style={{ fontFamily: MONO_FONT }}
                    >
                      Bystander sees
                    </div>
                    <div className="flex flex-col items-center gap-2 py-3">
                      <Lock className="w-6 h-6 text-white/55" />
                      <span className="text-xs text-white/80">Dark PIN Overlay</span>
                      <div className="flex gap-1.5">
                        {[1, 2, 3, 4].map((d) => (
                          <span key={d} className="h-2 w-2 rounded-full bg-white/30" />
                        ))}
                      </div>
                    </div>
                    <div
                      className="mt-2 rounded bg-black/80 border border-white/[0.06] px-2.5 py-1.5 text-[11px] truncate"
                      style={{ fontFamily: MONO_FONT }}
                    >
                      <span className="text-[#C4B5FD]">WDA_EXCLUDEFROMCAPTURE</span>
                    </div>
                  </div>

                  <div className="rounded-xl bg-black/70 border border-white/[0.08] p-4">
                    <div
                      className="text-[11px] uppercase tracking-wider text-white/50 mb-3"
                      style={{ fontFamily: MONO_FONT }}
                    >
                      Owner sees
                    </div>
                    <div className="flex flex-col items-center gap-2 py-3">
                      <Smartphone className="w-6 h-6 text-[#A78BFA]" />
                      <span className="text-xs text-white/80">Live WebRTC Feed</span>
                      <div className="flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                        <span
                          className="text-[11px] text-emerald-400"
                          style={{ fontFamily: MONO_FONT }}
                        >
                          streaming
                        </span>
                      </div>
                    </div>
                    <div className="mt-2 rounded bg-black/80 border border-white/[0.06] px-2.5 py-1.5 text-[11px] text-white/55">
                      Desktop AI continues running safely
                    </div>
                  </div>
                </div>
              </div>

              {/* Away Mode Layers */}
              <div className="flex flex-col gap-3.5 p-6">
                <CardTitleBar label="Away Mode Layers" sub="3 Safeguards" />
                {[
                  {
                    t: "PIN-locked privacy overlay",
                    d: "Fullscreen topmost shield with keyboard hook blocking accidental or unauthorized local input.",
                  },
                  {
                    t: "Auto-engage on idle",
                    d: "Engages automatically after configurable idle timeout so unattended laptops stay protected.",
                  },
                  {
                    t: "Three unlock methods",
                    d: "Desktop screen PIN (bcrypt hashed), remote phone command, or offline emergency recovery PIN.",
                  },
                ].map((item) => (
                  <div
                    key={item.t}
                    className="rounded-xl bg-white/[0.03] border border-white/[0.06] px-4 py-3"
                  >
                    <div className="text-xs font-medium text-[#C4B5FD] mb-1">
                      {item.t}
                    </div>
                    <p className="text-xs text-white/65 leading-relaxed">{item.d}</p>
                  </div>
                ))}
              </div>
            </div>
          </GlassArchGroup>

          {/* Row 2: Classifier, Sandbox, Mobile Confirmation */}
          <GlassArchGroup visible={visible} delay={220}>
            <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-white/[0.08]">
              {/* Command Classifier */}
              <div className="flex flex-col gap-3 p-6">
                <CardTitleBar label="Command Classifier" sub="dual_tool_evaluator.py" />
                <p className="text-xs text-white/65">
                  Top-to-bottom 7-rule cascade evaluated before execution:
                </p>
                <div className="flex flex-col gap-1.5">
                  {evaluatorSteps.map((s) => (
                    <div
                      key={s.n}
                      className="flex items-start justify-between gap-2 rounded-lg bg-white/[0.025] border border-white/[0.05] px-2.5 py-1.5"
                    >
                      <span className="text-[11px] text-white/75 leading-snug">
                        {s.n}. {s.rule}
                      </span>
                      <span
                        className={`shrink-0 text-[10px] ${s.tone}`}
                        style={{ fontFamily: MONO_FONT }}
                      >
                        &#8594; {s.result}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Docker Sandbox */}
              <div className="flex flex-col gap-3 p-6">
                <CardTitleBar label="Docker Sandbox" sub="docker_sandbox.py" />
                <p className="text-xs text-white/65">
                  Untrusted commands run inside an isolated container:
                </p>
                <div className="flex flex-col gap-1.5">
                  {sandboxCaps.map((c) => (
                    <div
                      key={c.what}
                      className="flex items-center justify-between gap-2 rounded-lg bg-white/[0.025] border border-white/[0.05] px-3 py-1.5"
                    >
                      <span className="text-xs font-medium text-[#C4B5FD]">
                        {c.what}
                      </span>
                      <span className="text-[11px] text-white/50">{c.detail}</span>
                    </div>
                  ))}
                </div>
                <div className="rounded-lg bg-white/[0.03] border border-white/[0.06] px-3 py-2 text-xs text-white/70 mt-auto">
                  Auto-starts Docker Engine if installed and currently idle.
                </div>
              </div>

              {/* Mobile Approval */}
              <div className="flex flex-col gap-3 p-6">
                <CardTitleBar label="Mobile Approval" sub="WebRTC Gate" />
                <p className="text-xs text-white/65">
                  Destructive steps pause cleanly until you tap Approve on mobile:
                </p>
                <div className="flex flex-col gap-2">
                  {[
                    "1. Desktop agent pauses before acting",
                    "2. Phone displays exact command & diff",
                    "3. Executes only upon your confirmation",
                  ].map((s) => (
                    <div
                      key={s}
                      className="rounded-lg bg-white/[0.03] border border-white/[0.06] px-3 py-2 text-xs text-white/80"
                    >
                      {s}
                    </div>
                  ))}
                </div>
                <div
                  className="rounded-xl bg-black/70 border border-white/[0.08] p-3 text-xs leading-relaxed mt-auto"
                  style={{ fontFamily: MONO_FONT }}
                >
                  <div className="text-white/45 mb-1">// Encrypted data channel</div>
                  <div className="text-[#C4B5FD]">
                    &quot;type&quot;: &quot;agent_confirmation_response&quot;
                  </div>
                  <div className="text-cyan-300">
                    &quot;approved&quot;: true
                  </div>
                </div>
              </div>
            </div>
          </GlassArchGroup>

          {/* Row 3: Audit, Crypto, Configurable Rules */}
          <GlassArchGroup visible={visible} delay={340}>
            <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-white/[0.08]">
              {/* Audit Log */}
              <div className="flex flex-col gap-3 p-6">
                <CardTitleBar label="Audit Logging" sub="audit_logger.py" />
                <div
                  className="rounded-lg bg-black/70 border border-white/[0.08] p-3 text-xs"
                  style={{ fontFamily: MONO_FONT }}
                >
                  <span className="text-white/50">~/.remotedots/logs/</span>
                  <span className="text-[#C4B5FD]">session-YYYY-MM-DD.jsonl</span>
                </div>
                <div
                  className="rounded-lg bg-black/70 border border-white/[0.08] p-3 text-xs space-y-1"
                  style={{ fontFamily: MONO_FONT }}
                >
                  {[
                    ["timestamp", "UTC ISO 8601"],
                    ["session_id", "str"],
                    ["classified_command", "str"],
                    ["tool_used", "str"],
                    ["duration_ms", "int"],
                  ].map(([k, v]) => (
                    <div key={k}>
                      <span className="text-[#C4B5FD]">{k}</span>
                      <span className="text-white/45">: </span>
                      <span className="text-cyan-300">{v}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Auth & Encryption */}
              <div className="flex flex-col gap-3 p-6">
                <CardTitleBar label="Auth & Encryption" sub="pairing.py" />
                <div className="flex flex-col gap-2">
                  {[
                    ["Permanent Token TTL", "30 days"],
                    ["Quick Session TTL", "4 hours"],
                    ["DTLS Fingerprint", "SHA-256"],
                    ["Token Storage", "Atomic .tmp -> rename"],
                  ].map(([k, v]) => (
                    <div
                      key={k}
                      className="flex items-center justify-between rounded-lg bg-white/[0.03] border border-white/[0.06] px-3 py-2"
                    >
                      <span className="text-xs text-white/75">{k}</span>
                      <span
                        className="text-xs text-cyan-300"
                        style={{ fontFamily: MONO_FONT }}
                      >
                        {v}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Configurable Rules */}
              <div className="flex flex-col gap-3 p-6">
                <CardTitleBar label="Configurable Rules" sub="settings.py" />
                <div
                  className="rounded-lg bg-black/70 border border-white/[0.08] p-3 text-xs space-y-2"
                  style={{ fontFamily: MONO_FONT }}
                >
                  <div>
                    <div className="text-[#C4B5FD]">restricted_paths[]</div>
                    <div className="text-white/60 text-[11px]">
                      /root · /etc/shadow · C:\Windows\System32
                    </div>
                  </div>
                  <div>
                    <div className="text-[#C4B5FD]">forbidden_commands[]</div>
                    <div className="text-white/60 text-[11px]">
                      rm -rf / · mkfs · format C:
                    </div>
                  </div>
                  <div>
                    <div className="text-[#C4B5FD]">away_mode.auto_engage_minutes</div>
                    <div className="text-cyan-300 text-[11px]">5</div>
                  </div>
                </div>
              </div>
            </div>
          </GlassArchGroup>

          {/* Row 4: Paired Devices + Alerts */}
          <GlassArchGroup visible={visible} delay={440}>
            <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-white/[0.08]">
              <div className="flex flex-col gap-3.5 p-6">
                <CardTitleBar label="Paired Devices" sub="Live Visibility" />
                {[
                  {
                    name: "Alex's Phone",
                    online: true,
                    via: "Local Network",
                    time: "Just now",
                  },
                  {
                    name: "Work Tablet",
                    online: false,
                    via: "Cloudflare Tunnel",
                    time: "2 hours ago",
                  },
                ].map((d) => (
                  <div
                    key={d.name}
                    className="rounded-xl bg-black/65 border border-white/[0.08] p-3.5 flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`h-2 w-2 rounded-full ${
                            d.online ? "bg-emerald-400 animate-pulse" : "bg-white/30"
                          }`}
                        />
                        <span className="text-xs font-medium text-white">
                          {d.name}
                        </span>
                      </div>
                      <div className="text-xs text-white/55 mt-1">
                        via {d.via} · {d.time}
                      </div>
                    </div>
                    <span
                      className={`text-xs ${
                        d.online ? "text-emerald-400" : "text-white/45"
                      }`}
                      style={{ fontFamily: MONO_FONT }}
                    >
                      {d.online ? "Connected" : "Idle"}
                    </span>
                  </div>
                ))}
                <div className="flex items-center gap-2 rounded-lg bg-red-500/10 border border-red-400/25 px-3 py-2 text-xs text-red-300">
                  <XCircle className="w-4 h-4 shrink-0" />
                  <span>One-click revoke immediately disconnects and blocks device</span>
                </div>
              </div>

              <div className="flex flex-col gap-3.5 p-6">
                <CardTitleBar label="Alerts & Smart Pairing" sub="OS Notifications" />
                <div className="rounded-lg border border-emerald-400/20 bg-emerald-500/[0.08] px-3.5 py-2.5 text-xs">
                  <div className="font-medium text-emerald-300">
                    Device Connected
                  </div>
                  <div className="text-white/65 mt-0.5">
                    Paired phone connected via Local Network
                  </div>
                </div>
                <div className="rounded-lg border border-amber-400/20 bg-amber-500/[0.08] px-3.5 py-2.5 text-xs">
                  <div className="font-medium text-amber-300">Token Replaced</div>
                  <div className="text-white/65 mt-0.5">
                    New QR pairing revoked prior device credential
                  </div>
                </div>
                <div
                  className="rounded-xl bg-black/70 border border-white/[0.08] p-3.5 text-xs space-y-1 mt-auto"
                  style={{ fontFamily: MONO_FONT }}
                >
                  <div className="text-white/70">
                    192.168.x.x &#8594; <span className="text-emerald-400">Local Network</span>
                  </div>
                  <div className="text-white/70">
                    100.64.0.0/10 &#8594; <span className="text-cyan-300">Tailscale VPN</span>
                  </div>
                  <div className="text-white/70">
                    Public Edge &#8594; <span className="text-amber-300">Cloudflare Tunnel</span>
                  </div>
                </div>
              </div>
            </div>
          </GlassArchGroup>
        </div>

        <SummaryCardsGrid
          items={SUMMARIES}
          visible={visible}
          baseDelay={520}
          cols={4}
        />
      </div>
    </section>
  );
}
