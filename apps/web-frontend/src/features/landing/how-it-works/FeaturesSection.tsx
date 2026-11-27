"use client";

import React from "react";
import {
  Activity,
  Grid,
  History,
  Layout,
  Lock,
  Power,
  RotateCw,
  Sliders,
  Hand,
  Zap,
} from "lucide-react";
import {
  CardTitleBar,
  FadeUp,
  GlassArchGroup,
  MONO_FONT,
  SectionHeading,
  SummaryCardsGrid,
  type SummaryCardItem,
  useRevealOnView,
} from "./HowItWorksPrimitives";

function PhonePortraitFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto w-[148px] rounded-xl border border-white/[0.12] bg-black/55 overflow-hidden">
      <div className="h-3.5 border-b border-white/[0.08] flex items-center justify-center">
        <div className="w-9 h-[2px] rounded-full bg-white/20" />
      </div>
      <div className="h-[192px] flex flex-col">{children}</div>
    </div>
  );
}

function PhoneLandscapeFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-[260px] rounded-xl border border-white/[0.12] bg-black/55 overflow-hidden">
      <div className="h-[118px] flex flex-row">{children}</div>
    </div>
  );
}

function LayoutModeCard({
  label,
  sub,
  desc,
  bestFor,
  preview,
}: {
  label: string;
  sub: string;
  desc: string;
  bestFor: string;
  preview: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3.5 p-6">
      <CardTitleBar label={label} sub={sub} />
      {preview}
      <p className="text-xs text-white/70 leading-relaxed">{desc}</p>
      <div className="flex items-center gap-2 mt-auto">
        <span className="h-2 w-2 rounded-full bg-emerald-400 shrink-0" />
        <span className="text-xs text-white/50">{bestFor}</span>
      </div>
    </div>
  );
}

function RoleDropdown({
  label,
  desc,
  value,
  active,
}: {
  label: string;
  desc: string;
  value: string;
  active?: boolean;
}) {
  return (
    <div className="px-2.5 py-1.5">
      <div className="text-[10px] text-white/75" style={{ fontFamily: MONO_FONT }}>
        {label}
      </div>
      <div className="text-[10px] text-white/40 mb-1 leading-tight">{desc}</div>
      <div
        className={`flex items-center justify-between rounded px-2 py-1 text-[10px] border ${
          active
            ? "bg-[#7C3AED]/20 border-[#8B5CF6]/45 text-[#DDD6FE]"
            : "bg-white/[0.04] border-white/[0.09] text-white/75"
        }`}
        style={{ fontFamily: MONO_FONT }}
      >
        <span>{value}</span>
        <span className="text-white/45">▾</span>
      </div>
    </div>
  );
}

const LAYOUT_SUMMARIES: SummaryCardItem[] = [
  {
    icon: <Layout className="w-4 h-4" />,
    category: "LAYOUTS",
    title: "5 Modes for Every Use Case",
    desc: "Split View for balanced monitoring, Video Focus for watching the agent work, Thread Focus for reading results, Side-by-Side, and Fullscreen Video.",
  },
  {
    icon: <RotateCw className="w-4 h-4" />,
    category: "ORIENTATION",
    title: "Smart Rotation",
    desc: "Rotate your phone and the layout adapts instantly. Preferences for portrait and landscape persist across sessions automatically.",
  },
  {
    icon: <Hand className="w-4 h-4" />,
    category: "INTERACTION",
    title: "Drag to Resize",
    desc: "Drag the divider between video and chat anywhere from 30% to 70%, horizontally in portrait or vertically in landscape.",
  },
];

const MODEL_SUMMARIES: SummaryCardItem[] = [
  {
    icon: <Sliders className="w-4 h-4" />,
    category: "CONFIGURATION",
    title: "Per-Role Model Selection",
    desc: "Independently assign models across Conversation, Execution, and Screen Interaction roles — switch providers anytime directly from mobile settings.",
  },
  {
    icon: <Grid className="w-4 h-4" />,
    category: "BACKENDS",
    title: "Nine Screen Strategies",
    desc: "Pick from local OmniParser, 6 cloud vision models (UI-TARS, Kimi, Qwen, Phi, Molmo, Holotron), Gemini Computer Use, or Accessibility Tree.",
  },
  {
    icon: <Zap className="w-4 h-4" />,
    category: "RUNTIME",
    title: "Switch Without Restarting",
    desc: "Change models, API providers, and vision backends on the fly. The desktop daemon applies your updated configuration on the very next command.",
  },
];

const EXPERIENCE_SUMMARIES: SummaryCardItem[] = [
  {
    icon: <Activity className="w-4 h-4" />,
    category: "EXECUTION",
    title: "See Every Step in Real Time",
    desc: "Watch the agent work through your request step by step. Messages, tool calls, and results stream live into your mobile thread.",
  },
  {
    icon: <History className="w-4 h-4" />,
    category: "SESSIONS",
    title: "Pick Up Where You Left Off",
    desc: "Every conversation and execution timeline saves automatically. Filter past sessions and resume any multi-step workflow with one tap.",
  },
  {
    icon: <Power className="w-4 h-4" />,
    category: "CONTROL",
    title: "Your Desktop, Your Rules",
    desc: "Lock your screen, keep it awake, set custom system instructions, use voice input, or take direct control via the landscape joystick.",
  },
];

export default function FeaturesSection() {
  const { ref, visible } = useRevealOnView();

  return (
    <section
      id="features"
      aria-label="Features and Everyday Experience"
      className="relative z-10 py-20 px-6 md:px-10 border-t border-white/10"
    >
      <div ref={ref} className="mx-auto max-w-[1280px]">
        <SectionHeading
          tag="Mobile Workspace"
          title="Features"
          subtitle="A powerful mobile interface designed for every workflow — adaptive layouts, 9 vision backends, live execution threads, voice, and direct joystick control."
          visible={visible}
        />

        {/* Part 1: Adaptive Layouts */}
        <FadeUp visible={visible} delay={75} className="mb-5">
          <h3 className="text-xl font-medium text-white">Adaptive Layouts</h3>
        </FadeUp>

        <div className="space-y-5 mb-6">
          <GlassArchGroup visible={visible} delay={110}>
            <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-white/[0.08]">
              <LayoutModeCard
                label="Split View"
                sub="Default Mode"
                desc="See your desktop screen and conversation side by side. Drag the separator to resize anywhere from 30% to 70%."
                bestFor="Best for monitoring tasks as they run"
                preview={
                  <PhonePortraitFrame>
                    <div
                      className="bg-[#7C3AED]/15 flex items-center justify-center"
                      style={{ flex: "0 0 46%" }}
                    >
                      <span className="text-xs text-[#C4B5FD]" style={{ fontFamily: MONO_FONT }}>
                        Screen
                      </span>
                    </div>
                    <div className="flex items-center justify-center h-2 bg-white/[0.03]">
                      <div className="w-10 h-1 rounded-full bg-[#A78BFA]/50" />
                    </div>
                    <div className="flex-1 bg-white/[0.02] flex items-center justify-center">
                      <span className="text-xs text-white/50" style={{ fontFamily: MONO_FONT }}>
                        Chat
                      </span>
                    </div>
                  </PhonePortraitFrame>
                }
              />
              <LayoutModeCard
                label="Video Focus"
                sub="Watch Mode"
                desc="Maximize your desktop feed. The chat floats on top as a translucent overlay — tap right through to keep watching."
                bestFor="Best for watching the agent work"
                preview={
                  <PhonePortraitFrame>
                    <div className="flex-1 bg-[#7C3AED]/15 flex items-center justify-center relative">
                      <span className="text-xs text-[#C4B5FD]" style={{ fontFamily: MONO_FONT }}>
                        Full Screen
                      </span>
                      <div className="absolute bottom-2 inset-x-2 h-8 rounded border border-white/15 bg-black/60 flex items-center justify-center">
                        <span className="text-[10px] text-white/60" style={{ fontFamily: MONO_FONT }}>
                          chat overlay
                        </span>
                      </div>
                    </div>
                  </PhonePortraitFrame>
                }
              />
              <LayoutModeCard
                label="Thread Focus"
                sub="Read Mode"
                desc="Prioritize reading outputs and logs while a crisp mini video preview remains pinned to the top."
                bestFor="Best for reading detailed results"
                preview={
                  <PhonePortraitFrame>
                    <div className="h-11 bg-[#7C3AED]/15 border-b border-[#8B5CF6]/30 flex items-center justify-center shrink-0">
                      <span className="text-[10px] text-[#C4B5FD]" style={{ fontFamily: MONO_FONT }}>
                        mini screen
                      </span>
                    </div>
                    <div className="flex-1 bg-white/[0.02] flex items-center justify-center">
                      <span className="text-xs text-white/50" style={{ fontFamily: MONO_FONT }}>
                        Full Chat
                      </span>
                    </div>
                  </PhonePortraitFrame>
                }
              />
            </div>
          </GlassArchGroup>

          <GlassArchGroup visible={visible} delay={190}>
            <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-white/[0.08]">
              <LayoutModeCard
                label="Side-by-Side"
                sub="Landscape Mode"
                desc="Rotate your phone for a widescreen split: live desktop feed on the left, execution chat on the right."
                bestFor="Best for extended work sessions"
                preview={
                  <PhoneLandscapeFrame>
                    <div
                      className="bg-[#7C3AED]/15 flex items-center justify-center"
                      style={{ flex: "0 0 56%" }}
                    >
                      <span className="text-xs text-[#C4B5FD]" style={{ fontFamily: MONO_FONT }}>
                        Screen
                      </span>
                    </div>
                    <div className="flex items-center justify-center w-2 bg-white/[0.03]">
                      <div className="w-1 h-10 rounded-full bg-[#A78BFA]/50" />
                    </div>
                    <div className="flex-1 bg-white/[0.02] flex items-center justify-center">
                      <span className="text-xs text-white/50" style={{ fontFamily: MONO_FONT }}>
                        Chat
                      </span>
                    </div>
                  </PhoneLandscapeFrame>
                }
              />
              <LayoutModeCard
                label="Fullscreen Video"
                sub="Landscape Mode"
                desc="Dedicate the entire display to 60fps desktop monitoring with minimal floating controls tucked out of the way."
                bestFor="Best for dedicated desktop monitoring"
                preview={
                  <PhoneLandscapeFrame>
                    <div className="flex-1 bg-[#7C3AED]/15 flex items-center justify-center relative">
                      <span className="text-xs text-[#C4B5FD]" style={{ fontFamily: MONO_FONT }}>
                        Full Screen Stream
                      </span>
                      <div className="absolute bottom-2 right-2 flex gap-1.5">
                        <span className="h-4 w-4 rounded border border-white/15 bg-black/50" />
                        <span className="h-4 w-4 rounded border border-white/15 bg-black/50" />
                      </div>
                    </div>
                  </PhoneLandscapeFrame>
                }
              />
            </div>
          </GlassArchGroup>
        </div>

        <SummaryCardsGrid items={LAYOUT_SUMMARIES} visible={visible} baseDelay={260} />

        {/* Part 2: Intelligent Model Configuration */}
        <FadeUp visible={visible} delay={340} className="mt-16 mb-5">
          <h3 className="text-xl font-medium text-white">
            Intelligent Model Configuration
          </h3>
        </FadeUp>

        <GlassArchGroup visible={visible} delay={380} className="mb-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-white/[0.08]">
            {/* AI Roles */}
            <div className="flex flex-col gap-4 p-6">
              <CardTitleBar label="AI Roles" sub="Independent · Per-Task" />
              <div className="mx-auto w-[176px] rounded-xl border border-white/[0.12] bg-black/55 overflow-hidden py-1.5">
                <RoleDropdown
                  label="Conversation"
                  desc="Powers chat & voice"
                  value="Flash / Codex"
                  active
                />
                <RoleDropdown
                  label="Execution"
                  desc="Drives desktop actions"
                  value="Claude / GPT"
                />
                <RoleDropdown
                  label="Screen Vision"
                  desc="UI element grounding"
                  value="OmniParser"
                />
              </div>
              <p className="text-xs text-white/70 leading-relaxed">
                Configure each AI role independently from your phone — no daemon
                restart needed.
              </p>
            </div>

            {/* 9 Vision Backends */}
            <div className="flex flex-col gap-3 p-6">
              <CardTitleBar label="Screen Interaction" sub="9 Backends · Your Choice" />
              {[
                { name: "Local Vision", tag: "OmniParser", desc: "Runs locally on host GPU/CPU · Works offline" },
                { name: "Cloud Vision", tag: "UI-TARS + 5 more", desc: "Kimi · Qwen · Phi · Molmo · Holotron" },
                { name: "Native AI Vision", tag: "Gemini CU", desc: "Autonomous multi-step browser & UI loop" },
                { name: "Keyboard First", tag: "Accessibility", desc: "OS UI Automation tree · Minimal tokens" },
              ].map((b) => (
                <div
                  key={b.name}
                  className="rounded-lg border border-white/[0.08] bg-white/[0.03] px-3.5 py-2.5"
                >
                  <div className="flex items-center justify-between gap-2 mb-0.5">
                    <span className="text-xs font-medium text-white">{b.name}</span>
                    <span
                      className="text-[11px] text-[#A78BFA]"
                      style={{ fontFamily: MONO_FONT }}
                    >
                      {b.tag}
                    </span>
                  </div>
                  <p className="text-xs text-white/55">{b.desc}</p>
                </div>
              ))}
            </div>

            {/* Multi-Provider Models */}
            <div className="flex flex-col gap-3 p-6">
              <CardTitleBar label="Models" sub="Keys or Subscriptions" />
              {[
                { p: "Gemini", m: "3.1 Pro · 3 Flash · 2.5 Pro · 2.5 Flash", def: true },
                { p: "OpenAI", m: "GPT-5.4 · Codex CLI · GPT-4.1 · o3 / o4 Mini" },
                { p: "Anthropic", m: "Claude Opus · Sonnet · Haiku (+ Thinking)" },
                { p: "OpenRouter", m: "Grok · Devstral · Qwen · 300+ models" },
              ].map((row) => (
                <div
                  key={row.p}
                  className={`rounded-lg px-3.5 py-2.5 border ${
                    row.def
                      ? "bg-[#7C3AED]/15 border-[#8B5CF6]/45"
                      : "bg-white/[0.03] border-white/[0.08]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-0.5">
                    <span className="text-xs font-medium text-white">{row.p}</span>
                    {row.def && (
                      <span
                        className="text-[10px] px-1.5 py-0.5 rounded bg-[#7C3AED]/30 text-[#DDD6FE]"
                        style={{ fontFamily: MONO_FONT }}
                      >
                        SUBSCRIPTION / KEY
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-white/55">{row.m}</p>
                </div>
              ))}
            </div>
          </div>
        </GlassArchGroup>

        <SummaryCardsGrid items={MODEL_SUMMARIES} visible={visible} baseDelay={440} />

        {/* Part 3: Everyday Experience (matching Contop screenshot block) */}
        <FadeUp visible={visible} delay={520} className="mt-16 mb-5">
          <h3 className="text-xl font-medium text-white">Everyday Experience</h3>
        </FadeUp>

        <div className="space-y-5 mb-6">
          <GlassArchGroup visible={visible} delay={560}>
            <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-white/[0.08]">
              {/* Live Thread */}
              <div className="flex flex-col gap-4 p-6">
                <CardTitleBar label="Live Thread" sub="Real-Time Updates" />
                <PhonePortraitFrame>
                  <div className="flex-1 flex flex-col gap-2 p-2.5 overflow-hidden">
                    <div className="rounded-lg bg-[#7C3AED]/25 border border-[#8B5CF6]/35 px-2.5 py-1.5 self-end max-w-[92%] text-[11px] text-white">
                      Check if the API server is running
                    </div>
                    <p className="text-[11px] text-white/65 px-1">
                      I&apos;ll inspect running processes...
                    </p>
                    <div className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5">
                      <div className="flex items-center gap-1.5 text-[10px] text-emerald-400">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                        Running command...
                      </div>
                      <div
                        className="text-[10px] text-white/50 mt-0.5"
                        style={{ fontFamily: MONO_FONT }}
                      >
                        ps aux | grep server
                      </div>
                    </div>
                  </div>
                </PhonePortraitFrame>
                <p className="text-xs text-white/70 leading-relaxed">
                  See every step live — messages, tool calls, and results stream into
                  one clean execution thread.
                </p>
              </div>

              {/* Session History */}
              <div className="flex flex-col gap-4 p-6">
                <CardTitleBar label="Sessions" sub="Auto-Saved · Resumable" />
                <PhonePortraitFrame>
                  <div className="flex-1 flex flex-col gap-1.5 p-2.5 overflow-hidden">
                    <div className="flex gap-1 mb-1">
                      <span className="rounded-full bg-[#7C3AED]/30 px-2 py-0.5 text-[10px] text-[#DDD6FE]">
                        All
                      </span>
                      <span className="rounded-full bg-white/[0.06] px-2 py-0.5 text-[10px] text-white/55">
                        Today
                      </span>
                    </div>
                    {[
                      { name: "Deploy API fix", date: "Today", active: true },
                      { name: "Debug login timeout", date: "Yesterday", active: false },
                      { name: "Setup CI pipeline", date: "2d ago", active: false },
                    ].map((s) => (
                      <div
                        key={s.name}
                        className="flex items-center justify-between gap-2 py-1.5 border-b border-white/[0.06] last:border-0"
                      >
                        <div className="min-w-0">
                          <div className="text-[11px] text-white truncate">{s.name}</div>
                          <div className="text-[10px] text-white/45">{s.date}</div>
                        </div>
                        {s.active && (
                          <span className="text-[10px] text-[#DDD6FE] bg-[#7C3AED]/30 rounded-full px-2 py-0.5 shrink-0">
                            Continue
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </PhonePortraitFrame>
                <p className="text-xs text-white/70 leading-relaxed">
                  Sessions persist across restarts with full history — resume long
                  workflows anytime.
                </p>
              </div>

              {/* Custom Instructions */}
              <div className="flex flex-col gap-4 p-6">
                <CardTitleBar label="Custom Prompt" sub="Your Rules · Your Way" />
                <PhonePortraitFrame>
                  <div className="flex-1 flex flex-col p-2.5 overflow-hidden">
                    <div
                      className="flex-1 rounded-lg border border-white/10 bg-white/[0.03] p-2.5 text-[11px] text-white/75 space-y-1.5 leading-snug"
                      style={{ fontFamily: MONO_FONT }}
                    >
                      <div>Always use PowerShell</div>
                      <div>Project: D:\SHAREDOTS</div>
                      <div>Be concise</div>
                    </div>
                    <div className="mt-2 flex justify-end">
                      <span className="text-[10px] text-white/60 border border-white/15 rounded-full px-2.5 py-0.5">
                        Saved
                      </span>
                    </div>
                  </div>
                </PhonePortraitFrame>
                <p className="text-xs text-white/70 leading-relaxed">
                  Personalize how the agent works — set workspace defaults, shell
                  preferences, and tone.
                </p>
              </div>
            </div>
          </GlassArchGroup>

          <GlassArchGroup visible={visible} delay={640}>
            <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-white/[0.08]">
              {/* Device Control */}
              <div className="flex flex-col gap-4 p-6">
                <CardTitleBar label="Device Control" sub="Remote · Instant" />
                <div className="flex flex-col gap-3 py-2">
                  <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3">
                    <span className="text-xs font-medium text-white">
                      Keep Screen Awake
                    </span>
                    <div className="w-9 h-5 rounded-full bg-emerald-500/35 border border-emerald-400/50 flex items-center justify-end px-0.5">
                      <div className="w-3.5 h-3.5 rounded-full bg-emerald-400" />
                    </div>
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-red-500/30 bg-red-500/[0.08] px-4 py-3">
                    <span className="text-xs font-medium text-white">
                      Lock Desktop
                    </span>
                    <Lock className="w-4 h-4 text-red-400" />
                  </div>
                  <p className="text-xs text-white/45 text-center pt-1">
                    Control your desktop state from anywhere
                  </p>
                </div>
                <p className="text-xs text-white/70 leading-relaxed mt-auto">
                  Lock your screen or keep it awake during long tasks — all from your
                  phone.
                </p>
              </div>

              {/* Voice Input */}
              <div className="flex flex-col gap-4 p-6">
                <CardTitleBar label="Voice Input" sub="Speak · Send · Execute" />
                <PhonePortraitFrame>
                  <div className="flex-1 flex flex-col items-center justify-center gap-3 p-3">
                    <svg width="96" height="34" viewBox="0 0 80 32" fill="none">
                      <path
                        d="M5 16 Q15 4 25 16 Q35 28 45 16 Q55 4 65 16 Q70 22 75 16"
                        stroke="#3b82f6"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                      />
                      <path
                        d="M5 16 Q15 9 25 16 Q35 23 45 16 Q55 9 65 16 Q70 20 75 16"
                        stroke="#06b6d4"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                      />
                      <path
                        d="M5 16 Q15 11 25 16 Q35 21 45 16 Q55 11 65 16"
                        stroke="#8b5cf6"
                        strokeWidth="1.4"
                        strokeLinecap="round"
                      />
                    </svg>
                    <span
                      className="text-sm text-white"
                      style={{ fontFamily: MONO_FONT }}
                    >
                      0:12
                    </span>
                    <div className="flex gap-2">
                      <span className="text-[11px] text-white/70 border border-white/15 rounded-full px-3 py-0.5">
                        Cancel
                      </span>
                      <span className="text-[11px] text-white bg-[#7C3AED] rounded-full px-3 py-0.5">
                        Send
                      </span>
                    </div>
                  </div>
                </PhonePortraitFrame>
                <p className="text-xs text-white/70 leading-relaxed">
                  Speak naturally or type — review transcribed intent, then dispatch to
                  your desktop in one tap.
                </p>
              </div>

              {/* Manual Control */}
              <div className="flex flex-col gap-4 p-6">
                <CardTitleBar label="Manual Control" sub="Joystick · Hybrid Mode" />
                <PhoneLandscapeFrame>
                  <div className="flex-1 bg-[#7C3AED]/10 relative overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-br from-[#095BB9]/15 to-transparent" />
                    {/* Joystick */}
                    <div className="absolute bottom-2.5 left-3 w-9 h-9 rounded-full border border-white/30 bg-black/45 flex items-center justify-center">
                      <div className="w-4 h-4 rounded-full bg-white/35 border border-white/50" />
                    </div>
                    {/* Keys */}
                    <div className="absolute bottom-2.5 left-14 right-14 flex gap-1 justify-center">
                      {["Esc", "Tab", "Del", "Ctrl"].map((k) => (
                        <span
                          key={k}
                          className="px-1.5 py-0.5 rounded bg-black/55 border border-white/15 text-[10px] text-white/80"
                          style={{ fontFamily: MONO_FONT }}
                        >
                          {k}
                        </span>
                      ))}
                    </div>
                    {/* L / R */}
                    <div className="absolute bottom-2.5 right-3 flex flex-col gap-1">
                      <span
                        className="w-6 h-4 rounded bg-black/55 border border-white/20 text-[10px] text-white flex items-center justify-center"
                        style={{ fontFamily: MONO_FONT }}
                      >
                        L
                      </span>
                      <span
                        className="w-6 h-4 rounded bg-black/55 border border-white/20 text-[10px] text-white flex items-center justify-center"
                        style={{ fontFamily: MONO_FONT }}
                      >
                        R
                      </span>
                    </div>
                  </div>
                </PhoneLandscapeFrame>
                <p className="text-xs text-white/70 leading-relaxed">
                  Take direct control anytime — steer the cursor with a virtual
                  joystick, click, scroll, and send shortcuts.
                </p>
              </div>
            </div>
          </GlassArchGroup>
        </div>

        <SummaryCardsGrid items={EXPERIENCE_SUMMARIES} visible={visible} baseDelay={720} />
      </div>
    </section>
  );
}
