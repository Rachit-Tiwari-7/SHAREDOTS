"use client";

import React from "react";
import { FolderOpen, Puzzle, Terminal } from "lucide-react";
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
    icon: <Terminal className="w-4 h-4" />,
    category: "EXECUTION",
    title: "Three ways to control your desktop",
    desc: "Run terminal commands, automate GUI interactions by reading the screen, or drive Chrome directly — the agent picks the fastest tool per task.",
  },
  {
    icon: <FolderOpen className="w-4 h-4" />,
    category: "OPERATIONS",
    title: "Works with any file, any platform",
    desc: "Read and edit source files, PDFs, images, and spreadsheets. Manage windows and monitor processes identically on Windows, macOS, and Linux.",
  },
  {
    icon: <Puzzle className="w-4 h-4" />,
    category: "EXTENSIBILITY",
    title: "Teach it new tricks",
    desc: "Create custom skills to automate repeatable workflows. Chain steps together once and invoke them anytime by voice or text.",
  },
];

export default function AgentToolsSection() {
  const { ref, visible } = useRevealOnView();

  return (
    <section
      id="agent-tools"
      aria-label="Agent and Automation Tools"
      className="relative z-10 py-20 px-6 md:px-10 border-t border-white/10"
    >
      <div ref={ref} className="mx-auto max-w-[1280px]">
        <SectionHeading
          tag="33 Built-In Capabilities"
          title="Agent & Automation"
          subtitle="33 built-in tools letting the agent execute shell commands, read the UI, automate Chrome, edit documents, and manage windows."
          visible={visible}
        />

        <div className="space-y-5 mb-6">
          {/* Row 1: Terminal, Screen Control, Browser */}
          <GlassArchGroup visible={visible} delay={100}>
            <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-white/[0.08]">
              {/* Terminal */}
              <div className="flex flex-col gap-4 p-6">
                <CardTitleBar label="Terminal" sub="Run Any Command" />
                <div
                  className="rounded-xl bg-black/70 border border-white/[0.08] p-3.5 text-xs leading-relaxed"
                  style={{ fontFamily: MONO_FONT }}
                >
                  <div className="flex items-center gap-1.5 mb-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-red-500/70" />
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-400/70" />
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/70" />
                  </div>
                  <div className="text-white/55">$ pip install requests</div>
                  <div className="text-[#C4B5FD] mt-0.5">&#10003; Installed in 1.2s</div>
                </div>
                <p className="text-xs text-white/70 leading-relaxed">
                  Execute shell commands remotely — install packages, run builds, and
                  inspect logs.
                </p>
                <div className="flex flex-col gap-1.5 mt-auto">
                  {[
                    { k: "Safety", v: "Risky scripts run in Docker sandbox" },
                    { k: "Privacy", v: "Sensitive API env vars redacted" },
                    { k: "Timeout", v: "Auto-stops stalled processes" },
                  ].map((r) => (
                    <div
                      key={r.k}
                      className="flex items-center gap-2 rounded-lg bg-white/[0.025] border border-white/[0.05] px-3 py-1.5"
                    >
                      <span
                        className="w-16 shrink-0 text-[11px] text-[#A78BFA]"
                        style={{ fontFamily: MONO_FONT }}
                      >
                        {r.k}
                      </span>
                      <span className="text-xs text-white/70">{r.v}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Screen Control */}
              <div className="flex flex-col gap-4 p-6">
                <CardTitleBar label="Screen Control" sub="See & Interact" />
                <p className="text-xs text-white/70 leading-relaxed">
                  Reads your live display, identifies every clickable element, then
                  clicks, types, and scrolls naturally.
                </p>
                <div className="flex flex-col gap-1.5">
                  {[
                    "Captures desktop state",
                    "Maps interactive elements visually",
                    "Dispatches exact clicks or typing",
                  ].map((step, i) => (
                    <div
                      key={step}
                      className="flex items-center gap-2.5 rounded-lg bg-white/[0.025] border border-white/[0.05] px-3 py-2"
                    >
                      <span
                        className="h-5 w-5 rounded-full bg-[#7C3AED]/25 text-[11px] text-[#DDD6FE] flex items-center justify-center shrink-0"
                        style={{ fontFamily: MONO_FONT }}
                      >
                        {i + 1}
                      </span>
                      <span className="text-xs text-white/75">{step}</span>
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-3 gap-1.5 mt-auto">
                  {["Click", "Type", "Scroll", "Drag", "Hotkeys", "Select"].map(
                    (action) => (
                      <div
                        key={action}
                        className="rounded-md bg-white/[0.03] border border-white/[0.06] py-1.5 text-center text-xs text-white/70"
                        style={{ fontFamily: MONO_FONT }}
                      >
                        {action}
                      </div>
                    ),
                  )}
                </div>
              </div>

              {/* Browser */}
              <div className="flex flex-col gap-4 p-6">
                <CardTitleBar label="Browser" sub="PinchTab Direct" />
                <p className="text-xs text-white/70 leading-relaxed">
                  Drives Chrome directly over CDP — navigates tabs, fills forms, and
                  extracts structured page text cleanly.
                </p>
                <div className="flex flex-col gap-1.5">
                  {[
                    "Navigate to any URL",
                    "Click buttons & links accurately",
                    "Fill forms & inputs",
                    "Extract clean page text",
                    "Capture DOM snapshots",
                    "Manage multiple browser tabs",
                  ].map((item) => (
                    <div
                      key={item}
                      className="flex items-center gap-2 rounded-lg bg-white/[0.025] border border-white/[0.05] px-3 py-1.5 text-xs text-white/75"
                    >
                      <span className="text-[#A78BFA]">&#8594;</span>
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
                <div className="rounded-lg bg-cyan-500/[0.06] border border-cyan-400/20 px-3 py-2 text-xs text-white/75 mt-auto">
                  Reads page DOM text directly instead of blind pixel clicks — faster
                  and far more reliable.
                </div>
              </div>
            </div>
          </GlassArchGroup>

          {/* Row 2: Files, Windows, Apps & Skills */}
          <GlassArchGroup visible={visible} delay={220}>
            <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-white/[0.08]">
              {/* Files */}
              <div className="flex flex-col gap-4 p-6">
                <CardTitleBar label="Files" sub="Read · Edit · Search" />
                <p className="text-xs text-white/70 leading-relaxed">
                  Handles source code, configs, PDFs, images, and spreadsheets across
                  your workstation.
                </p>
                <div className="flex flex-col gap-1.5">
                  {[
                    { k: "Text/Code", v: "Read & patch precisely" },
                    { k: "PDFs", v: "Extract searchable text" },
                    { k: "Images", v: "Analyze screenshots locally" },
                    { k: "Excel", v: "Read sheets & update cells" },
                    { k: "Search", v: "Locate files by pattern" },
                  ].map((row) => (
                    <div
                      key={row.k}
                      className="flex items-center gap-2 rounded-lg bg-white/[0.025] border border-white/[0.05] px-3 py-1.5"
                    >
                      <span
                        className="w-20 shrink-0 text-[11px] text-[#A78BFA]"
                        style={{ fontFamily: MONO_FONT }}
                      >
                        {row.k}
                      </span>
                      <span className="text-xs text-white/70">{row.v}</span>
                    </div>
                  ))}
                </div>
                <div className="flex items-center gap-2 mt-auto">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  <span className="text-xs text-white/50">7 dedicated file tools</span>
                </div>
              </div>

              {/* Windows */}
              <div className="flex flex-col gap-4 p-6">
                <CardTitleBar label="Windows" sub="Cross-Platform" />
                <p className="text-xs text-white/70 leading-relaxed">
                  Focus windows, inspect clipboard, manage active processes, and fetch
                  downloads uniformly across OSes.
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { n: "Window Focus", d: "Switch active app" },
                    { n: "Resize", d: "Arrange layout" },
                    { n: "Clipboard", d: "Read & set text" },
                    { n: "Downloads", d: "Save from URL" },
                  ].map((c) => (
                    <div
                      key={c.n}
                      className="rounded-lg bg-white/[0.03] border border-white/[0.06] p-2.5"
                    >
                      <div className="text-xs font-medium text-white">{c.n}</div>
                      <div className="text-[11px] text-white/50">{c.d}</div>
                    </div>
                  ))}
                </div>
                <div className="flex flex-col gap-1.5 mt-auto">
                  {["Windows", "macOS", "Linux"].map((os) => (
                    <div
                      key={os}
                      className="flex items-center justify-between rounded-lg bg-white/[0.025] border border-white/[0.05] px-3 py-1.5"
                    >
                      <div className="flex items-center gap-2">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                        <span className="text-xs text-white">{os}</span>
                      </div>
                      <span
                        className="text-[11px] text-white/45"
                        style={{ fontFamily: MONO_FONT }}
                      >
                        Native adapter
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Apps & Skills */}
              <div className="flex flex-col gap-4 p-6">
                <CardTitleBar label="Apps & Skills" sub="Launch · Automate · Extend" />
                <p className="text-xs text-white/70 leading-relaxed">
                  Launch apps, handle Save/Open dialogs, and compose reusable workflow
                  skills.
                </p>
                <div className="flex flex-col gap-1.5">
                  {[
                    { a: "Launch any app", d: "Waits until ready" },
                    { a: "Close apps gracefully", d: "Prompts to save" },
                    { a: "Native file dialogs", d: "Save As · Export" },
                  ].map((r) => (
                    <div
                      key={r.a}
                      className="flex items-center justify-between gap-2 rounded-lg bg-white/[0.025] border border-white/[0.05] px-3 py-2"
                    >
                      <span className="text-xs text-white/80">{r.a}</span>
                      <span className="text-[11px] text-white/45">{r.d}</span>
                    </div>
                  ))}
                </div>
                <div className="rounded-xl bg-[#7C3AED]/10 border border-[#8B5CF6]/25 p-3.5 mt-auto">
                  <div className="text-xs font-medium text-white mb-1">
                    Custom Skills
                  </div>
                  <p className="text-xs text-white/65 mb-2.5 leading-relaxed">
                    Chain repeatable steps once and invoke them as a single command.
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {["Prompt", "Workflow", "Python", "Mixed"].map((pill) => (
                      <span
                        key={pill}
                        className="rounded-full bg-[#7C3AED]/20 border border-[#8B5CF6]/35 px-2.5 py-0.5 text-[11px] text-[#DDD6FE]"
                        style={{ fontFamily: MONO_FONT }}
                      >
                        {pill}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </GlassArchGroup>
        </div>

        <SummaryCardsGrid items={SUMMARIES} visible={visible} baseDelay={340} />
      </div>
    </section>
  );
}
