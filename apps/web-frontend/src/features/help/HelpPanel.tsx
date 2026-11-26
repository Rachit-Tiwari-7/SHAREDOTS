"use client";

import {
  BookOpen,
  Check,
  Copy,
  ExternalLink,
  HelpCircle,
  Keyboard,
  MonitorSmartphone,
  Terminal,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";

const CLI_COMMANDS = [
  { cmd: "sharedots up", desc: "Interactive onboarding wizard (create room or join mesh)" },
  { cmd: "sharedots room create", desc: "Create an isolated compute room and generate invite code" },
  { cmd: "sharedots join sd_join_...", desc: "Join a cluster room using an invite token or QR code" },
  { cmd: "sharedots worker start --cpu-limit 50", desc: "Start background Rust/Node worker daemon with CPU cap" },
  { cmd: "sharedots tui", desc: "Launch the interactive Ink v5 Terminal Dashboard" },
  { cmd: "sharedots run script.py --partitions 4", desc: "Partition and execute a Python script across workers" },
];

const TUI_SHORTCUTS = [
  { key: "1 - 5", action: "Switch between Onboarding, Cluster, Tuner, Job Studio & Logs" },
  { key: "r", action: "Trigger instant peer & metric refresh" },
  { key: "w", action: "Open Web Dashboard bridge in default browser" },
  { key: "?", action: "Toggle TUI keyboard help overlay" },
  { key: "q", action: "Detach daemon cleanly or stop worker & exit" },
];

export function HelpPanel() {
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  const handleCopy = (idx: number, cmd: string) => {
    void navigator.clipboard?.writeText(cmd);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 1500);
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#153026] text-[#B9F046]">
            <HelpCircle className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-sm font-extrabold text-[#101828]">Sharedots Help &amp; Quick Reference</h1>
            <p className="text-xs text-[#64748B]">
              CLI commands, TUI keyboard shortcuts, and Remote-Dots pairing instructions.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/#download"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D0D5DD] bg-white px-3 py-1.5 text-xs font-bold text-[#101828] hover:bg-[#F9FAFB]"
          >
            <MonitorSmartphone className="h-3.5 w-3.5" />
            Remote-Dots Downloads
          </Link>
          <a
            href="https://github.com/Rachit-Tiwari-7/SHAREDOTS"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#153026] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#1e4235]"
          >
            <BookOpen className="h-3.5 w-3.5 text-[#B9F046]" />
            GitHub Docs
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>

      {/* 2-Column Reference: CLI + TUI Shortcuts */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* CLI Command Reference */}
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
          <div className="flex items-center gap-2 pb-3 border-b border-[#F1F5F9]">
            <Terminal className="h-4 w-4 text-[#153026]" />
            <h2 className="text-xs font-extrabold text-[#101828]">CLI Command Reference</h2>
          </div>

          <div className="mt-3 space-y-2.5">
            {CLI_COMMANDS.map((item, idx) => (
              <div
                key={item.cmd}
                className="flex items-center justify-between gap-3 rounded-lg border border-[#F1F5F9] bg-[#F9FAFB] px-3 py-2.5"
              >
                <div className="min-w-0">
                  <code className="block font-mono text-xs font-bold text-[#101828] truncate">
                    {item.cmd}
                  </code>
                  <span className="block text-[11px] text-[#64748B] mt-0.5">{item.desc}</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(idx, item.cmd)}
                  className="shrink-0 rounded-md border border-[#E2E8F0] bg-white p-1.5 text-[#64748B] hover:text-[#101828] cursor-pointer"
                  aria-label={`Copy ${item.cmd}`}
                >
                  {copiedIdx === idx ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* TUI Shortcuts & Remote-Dots Guide */}
        <div className="space-y-4">
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
            <div className="flex items-center gap-2 pb-3 border-b border-[#F1F5F9]">
              <Keyboard className="h-4 w-4 text-[#153026]" />
              <h2 className="text-xs font-extrabold text-[#101828]">Terminal UI (Ink TUI) Shortcuts</h2>
            </div>

            <div className="mt-3 divide-y divide-[#F1F5F9]">
              {TUI_SHORTCUTS.map((s) => (
                <div key={s.key} className="flex items-center justify-between gap-4 py-2 text-xs">
                  <kbd className="rounded border border-[#D0D5DD] bg-[#F2F4F7] px-2 py-0.5 font-mono text-[11px] font-bold text-[#101828]">
                    {s.key}
                  </kbd>
                  <span className="text-[#64748B] text-right">{s.action}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-[#111315] p-5 text-white shadow-xs">
            <h3 className="text-xs font-extrabold text-[#B9F046] uppercase tracking-wider">
              Testing with Local Coordinator
            </h3>
            <p className="mt-1.5 text-xs text-[#9CA3AF] leading-relaxed">
              Run <code className="font-mono text-white">pnpm coordinator:dev</code> on port{" "}
              <code className="font-mono text-white">4000</code>, then launch the local TUI with{" "}
              <code className="font-mono text-[#B9F046]">SHAREDOTS_COORDINATOR=http://localhost:4000</code>{" "}
              to inspect workers, jobs, and logs locally.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
