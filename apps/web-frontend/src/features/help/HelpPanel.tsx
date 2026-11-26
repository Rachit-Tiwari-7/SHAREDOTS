"use client";

import { CircuitLogoSvg } from "@/components/logo";
import {
  Check,
  Copy,
  Keyboard,
  Terminal,
} from "lucide-react";
import React, { useEffect, useState } from "react";

interface Props {
  cliRoomId?: string | null;
  cliToken?: string | null;
  cliCoordinator?: string | null;
}

type PkgManager = "pnpm" | "npm" | "yarn" | "bun";
type OsShell = "powershell" | "bash";
type SdkTab = "python" | "typescript";

const PKG_MANAGERS: PkgManager[] = ["pnpm", "npm", "yarn", "bun"];

const CLI_DLX_COMMANDS: Record<PkgManager, string> = {
  pnpm: "pnpm dlx @sharedots/cli up",
  npm: "npx @sharedots/cli up",
  yarn: "yarn dlx @sharedots/cli up",
  bun: "bunx @sharedots/cli up",
};

const CLI_GLOBAL_COMMANDS: Record<PkgManager, string> = {
  pnpm: "pnpm add -g @sharedots/cli",
  npm: "npm install -g @sharedots/cli",
  yarn: "yarn global add @sharedots/cli",
  bun: "bun add -g @sharedots/cli",
};

const CLI_COMMANDS = [
  { cmd: "sharedots up", desc: "Interactive onboarding wizard (create room or join mesh)" },
  { cmd: "sharedots room create", desc: "Create an isolated compute room and generate invite code" },
  { cmd: "sharedots join <CODE|URL>", desc: "Join a cluster room using an sd_join_ token or coordinator URL" },
  { cmd: "sharedots worker start --cpu-limit 50 --memory-limit 4096", desc: "Start background worker daemon with CPU & RAM guardrails" },
  { cmd: "sharedots worker join <ROOM> --token <SECRET>", desc: "Connect local daemon explicitly to an existing room" },
  { cmd: "sharedots worker status | logs | stop | leave", desc: "Inspect status/PID, tail ~/.sharedots/worker.log, stop, or leave room" },
  { cmd: "sharedots tui", desc: "Launch the interactive Ink Terminal Dashboard (F1-F5 / 1-5)" },
  { cmd: "sharedots dashboard", desc: "Open the Web Dashboard control bridge with room/token pre-filled" },
  { cmd: "sharedots run script.py --partitions 4", desc: "Partition and execute a Python script across connected workers" },
  { cmd: "sharedots job run | job submit <spec>", desc: "Run interactive job presets or submit a declarative JSON job spec" },
  { cmd: "sharedots bench", desc: "Run distributed matrix compute & speedup benchmarks" },
];

const TUI_SHORTCUTS = [
  { key: "1 - 5", action: "Switch Onboarding, Daemon, Fleet, Job Studio & Logs" },
  { key: "F1-F5 / Alt+1-5", action: "Switch tabs safely even while typing inside an input field" },
  { key: "Tab / Shift+Tab", action: "Cycle forward or backward across views and form fields" },
  { key: "r", action: "Trigger instant peer & telemetry refresh" },
  { key: "w", action: "Open Web Dashboard bridge in browser with active room & secret" },
  { key: "/ & Space", action: "In Logs tab: focus regex search (/) or pause/resume stream (Space)" },
  { key: "?", action: "Toggle TUI keyboard help overlay" },
  { key: "q / Ctrl+C", action: "Open Exit Dialog ([d] Detach background worker or [s] Stop & exit)" },
];

const JUMP_SECTIONS = [
  { id: "help-architecture", label: "How It Works" },
  { id: "help-requirements", label: "Requirements" },
  { id: "help-use-cli", label: "Use the CLI" },
  { id: "help-one-click", label: "1-Click Onboarding" },
  { id: "help-step-by-step", label: "Step-by-Step Setup" },
  { id: "help-sdks", label: "SDKs" },
  { id: "help-local-dev", label: "Local Monorepo" },
  { id: "help-reference", label: "CLI & TUI Reference" },
  { id: "help-troubleshooting", label: "Alerts & FAQ" },
];

const CLI_WORDS = new Set([
  "sharedots",
  "pnpm",
  "npx",
  "yarn",
  "bun",
  "bunx",
  "pip",
  "irm",
  "iex",
  "curl",
  "sh",
  "dlx",
  "add",
  "install",
  "global",
]);

const CODE_KEYWORDS = new Set([
  "import",
  "from",
  "as",
  "def",
  "return",
  "const",
  "let",
  "await",
  "async",
  "print",
  "new",
]);

const TOKEN_RE =
  /("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|https?:\/\/[^\s"'`]+|--?[a-zA-Z0-9-]+|@[a-zA-Z0-9_./-]+|\$[A-Za-z0-9_:]+|\b[A-Za-z_][A-Za-z0-9_]*\b|\b\d+(?:\.\d+)?\b|[|\\`])/g;

function highlightLine(line: string): React.ReactNode {
  if (line.trim().startsWith("#")) {
    return <span className="italic text-[#64748B]">{line}</span>;
  }

  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  TOKEN_RE.lastIndex = 0;

  while ((match = TOKEN_RE.exec(line)) !== null) {
    if (match.index > lastIndex) {
      parts.push(line.slice(lastIndex, match.index));
    }

    const token = match[0];
    let cls = "text-[#1E293B]";

    if (token.startsWith('"') || token.startsWith("'")) {
      cls = "text-[#0284C7]";
    } else if (token.startsWith("http://") || token.startsWith("https://")) {
      cls = "text-[#0369A1] underline decoration-[#0369A1]/30";
    } else if (token.startsWith("-")) {
      cls = "font-medium text-[#C2410C]";
    } else if (token.startsWith("@")) {
      cls = "font-semibold text-[#BE185D]";
    } else if (token.startsWith("$")) {
      cls = "font-medium text-[#4338CA]";
    } else if (CLI_WORDS.has(token)) {
      cls = "font-bold text-[#047857]";
    } else if (CODE_KEYWORDS.has(token)) {
      cls = "font-semibold text-[#7C3AED]";
    } else if (/^\d+(?:\.\d+)?$/.test(token)) {
      cls = "font-medium text-[#9333EA]";
    } else if (token === "|" || token === "\\" || token === "`") {
      cls = "font-bold text-[#94A3B8]";
    }

    parts.push(
      <span key={`${match.index}-${token}`} className={cls}>
        {token}
      </span>,
    );
    lastIndex = TOKEN_RE.lastIndex;
  }

  if (lastIndex < line.length) {
    parts.push(line.slice(lastIndex));
  }

  return parts.length > 0 ? parts : line;
}

function CopyIconButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);

  const onCopy = () => {
    void navigator.clipboard?.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <button
      type="button"
      onClick={onCopy}
      aria-label={label}
      title={copied ? "Copied" : label}
      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#E2E8F0] bg-white text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#101828] transition-colors cursor-pointer"
    >
      {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
    </button>
  );
}

function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);

  const onCopy = () => {
    void navigator.clipboard?.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <button
      type="button"
      onClick={onCopy}
      aria-label={label}
      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#D0D5DD] bg-white px-2.5 py-1 font-mono text-[11px] font-bold text-[#344054] shadow-2xs hover:bg-[#F8FAFC] hover:text-[#101828] transition-colors cursor-pointer"
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5 text-emerald-600" />
          <span className="text-emerald-700">Copied</span>
        </>
      ) : (
        <>
          <Copy className="h-3.5 w-3.5 text-[#64748B]" />
          <span>Copy</span>
        </>
      )}
    </button>
  );
}

function MacTrafficLights() {
  return (
    <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
      <span className="h-2.5 w-2.5 rounded-full bg-[#FF5F56] ring-1 ring-[#E0443E]/40" />
      <span className="h-2.5 w-2.5 rounded-full bg-[#FFBD2E] ring-1 ring-[#DEA123]/40" />
      <span className="h-2.5 w-2.5 rounded-full bg-[#27C93F] ring-1 ring-[#1AAB29]/40" />
    </div>
  );
}

function MacTerminalBlock({
  title = "zsh — sharedots",
  code,
  promptPrefix = "$",
  headerLeft,
}: {
  title?: string;
  code: string;
  promptPrefix?: string;
  headerLeft?: React.ReactNode;
}) {
  return (
    <div className="min-w-0 max-w-full overflow-hidden rounded-2xl border border-[#E2E8F0] bg-[#FAFAFC] shadow-[0_6px_24px_-8px_rgba(16,24,40,0.08)]">
      {/* Light macOS Titlebar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] bg-[#F1F5F9]/85 px-4 py-2.5">
        <div className="flex items-center gap-3 min-w-0">
          <MacTrafficLights />
          {headerLeft ? (
            headerLeft
          ) : (
            <span className="truncate font-mono text-[11px] font-semibold text-[#64748B]">
              {title}
            </span>
          )}
        </div>
        <CopyButton text={code} />
      </div>

      {/* Light Code Body (No Scrollbars, Clean Wrapping) */}
      <div className="px-4 py-3.5 bg-white/90">
        <pre className="whitespace-pre-wrap [overflow-wrap:anywhere] font-mono text-[12.5px] leading-relaxed text-[#1E293B]">
          <code>
            {code.split("\n").map((line, i) => {
              const isComment = line.trim().startsWith("#");
              return (
                <div key={i} className="whitespace-pre-wrap [overflow-wrap:anywhere]">
                  {!isComment && promptPrefix && (
                    <span className="mr-2 select-none font-bold text-[#10B981]">
                      {promptPrefix}
                    </span>
                  )}
                  {highlightLine(line)}
                </div>
              );
            })}
          </code>
        </pre>
      </div>
    </div>
  );
}

export function HelpPanel({ cliRoomId, cliToken, cliCoordinator }: Props) {
  const [pkgManager, setPkgManager] = useState<PkgManager>("pnpm");
  const [globalPkgManager, setGlobalPkgManager] = useState<PkgManager>("npm");
  const [osShell, setOsShell] = useState<OsShell>("powershell");
  const [sdkTab, setSdkTab] = useState<SdkTab>("python");
  const [coordMode, setCoordMode] = useState<"local" | "hosted">("local");
  const [origin, setOrigin] = useState("http://localhost:3000");

  useEffect(() => {
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin);
    }
  }, []);

  const coordinatorUrl =
    coordMode === "local"
      ? cliCoordinator || "http://localhost:4000"
      : "https://sharedots.onrender.com";
  const roomId = cliRoomId || "room-alpha-123";
  const token = cliToken || "sec_default";

  const oneClickPs = `$url = "${origin}/api/install.ps1?coordinator=${encodeURIComponent(
    coordinatorUrl,
  )}&room=${encodeURIComponent(roomId)}&token=${encodeURIComponent(token)}"
irm $url | iex`;

  const oneClickBash = `URL="${origin}/api/install.sh?coordinator=${encodeURIComponent(
    coordinatorUrl,
  )}&room=${encodeURIComponent(roomId)}&token=${encodeURIComponent(token)}"
curl -fsSL "$URL" | sh`;

  const localDevScript = `pnpm coordinator:dev
$env:SHAREDOTS_COORDINATOR="${coordinatorUrl}"
pnpm --filter @sharedots/tui dev`;

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="w-full min-w-0 bg-white px-8 py-8 sm:px-12 sm:py-10">
      <div className="w-full max-w-4xl min-w-0 space-y-9">
        {/* Clean, Spacious Header */}
        <div className="space-y-5 border-b border-[#E2E8F0] pb-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <CircuitLogoSvg size="38px" />
              <div className="min-w-0">
                <h1 className="text-xl font-bold text-[#101828] tracking-tight">
                  Installation &amp; CLI Guide
                </h1>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Install <code className="font-mono font-semibold text-[#101828]">@sharedots/cli</code>,
                  connect a node, and run distributed compute workloads.
                </p>
              </div>
            </div>

            {/* Clean Target Switcher Only */}
            <div className="inline-flex shrink-0 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-0.5">
              <button
                type="button"
                onClick={() => setCoordMode("local")}
                className={`rounded-md px-3 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                  coordMode === "local"
                    ? "bg-white text-[#101828] shadow-2xs border border-[#E2E8F0]"
                    : "text-[#64748B] hover:text-[#101828]"
                }`}
              >
                Local (:4000)
              </button>
              <button
                type="button"
                onClick={() => setCoordMode("hosted")}
                className={`rounded-md px-3 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                  coordMode === "hosted"
                    ? "bg-white text-[#101828] shadow-2xs border border-[#E2E8F0]"
                    : "text-[#64748B] hover:text-[#101828]"
                }`}
              >
                Hosted Mesh
              </button>
            </div>
          </div>

          {/* Minimal Inline Section Links */}
          <nav className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs">
            {JUMP_SECTIONS.map((link) => (
              <button
                key={link.id}
                type="button"
                onClick={() => scrollToSection(link.id)}
                className="font-medium text-[#64748B] hover:text-[#101828] underline-offset-4 hover:underline transition-colors cursor-pointer"
              >
                {link.label}
              </button>
            ))}
          </nav>
        </div>

        {/* Seamless Documentation Sections */}
        <div className="min-w-0 space-y-9">
        {/* How Sharedots Mesh Works */}
        <section id="help-architecture" className="scroll-mt-4 space-y-4">
          <div>
            <h2 className="text-base font-extrabold tracking-tight text-[#101828]">
              How Sharedots Mesh Works
            </h2>
            <p className="text-xs text-[#64748B] mt-1">
              Sharedots splits heavy workloads into verifiable shards and steals work across laptops, desktops, and servers inside isolated HMAC-signed compute rooms.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-[#E2E8F0] bg-[#FAFAFC] p-4 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-[#101828]">1. Coordinator Control Plane</span>
                <span className="font-mono text-[10px] font-bold text-[#153026] bg-[#B9F046]/30 px-2 py-0.5 rounded">
                  Port 4000
                </span>
              </div>
              <p className="text-xs text-[#475467] leading-relaxed">
                Maintains room registries, schedules tasks with dynamic work-stealing &amp; micro-chunking, verifies{" "}
                <code className="font-mono text-[#101828]">HMAC-SHA256</code> room signatures, and tracks worker heartbeats with an automatic failover watchdog.
              </p>
            </div>

            <div className="rounded-xl border border-[#E2E8F0] bg-[#FAFAFC] p-4 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-[#101828]">2. Worker Daemon &amp; Sandbox</span>
                <span className="font-mono text-[10px] font-bold text-[#475467] bg-[#F2F4F7] px-2 py-0.5 rounded">
                  sharedots-daemon
                </span>
              </div>
              <p className="text-xs text-[#475467] leading-relaxed">
                Runs your node&apos;s compute agent over WebSocket, verifies CPU/RAM guardrails (<code className="font-mono text-[#101828]">--cpu-limit</code>, <code className="font-mono text-[#101828]">--memory-limit</code>), and executes shards safely in Wasmtime WASI, isolated Python, or containers.
              </p>
            </div>

            <div className="rounded-xl border border-[#E2E8F0] bg-[#FAFAFC] p-4 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-[#101828]">3. Web Dashboard &amp; Live Logs</span>
                <span className="font-mono text-[10px] font-bold text-[#475467] bg-[#F2F4F7] px-2 py-0.5 rounded">
                  Port 3000
                </span>
              </div>
              <p className="text-xs text-[#475467] leading-relaxed">
                Displays live CPU/RAM metrics, host OS processes/services, DAG topology, benchmarks, and unified <code className="font-mono text-[#101828]">&gt;_ Logs</code> streamed from both Coordinator and your local TUI/daemon log files.
              </p>
            </div>

            <div className="rounded-xl border border-[#E2E8F0] bg-[#FAFAFC] p-4 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-[#101828]">4. Auth, 2FA &amp; Saved Rooms</span>
                <span className="font-mono text-[10px] font-bold text-[#475467] bg-[#F2F4F7] px-2 py-0.5 rounded">
                  Port 8000
                </span>
              </div>
              <p className="text-xs text-[#475467] leading-relaxed">
                Secures your Sharedots operator account with JWT sessions, TOTP Multi-Factor Authentication, backup recovery codes, and cross-browser saved room bookmarks.
              </p>
            </div>
          </div>
        </section>

        <hr className="border-[#F1F5F9]" />

        {/* Requirements */}
        <section id="help-requirements" className="scroll-mt-4 space-y-3">
          <h2 className="text-base font-extrabold tracking-tight text-[#101828]">Requirements</h2>
          <p className="text-xs text-[#64748B]">
            Make sure your machine has these runtimes before installing the Sharedots CLI or joining a worker node:
          </p>
          <ul className="space-y-2 text-xs text-[#344054]">
            <li className="flex items-start gap-2.5">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#153026]" />
              <span>
                <strong className="text-[#101828]">Node.js 20+</strong> (required for{" "}
                <code className="rounded bg-[#F2F4F7] px-1.5 py-0.5 font-mono text-[11px] text-[#101828]">
                  @sharedots/cli
                </code>
                , Ink TUI, and the Coordinator).
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#153026]" />
              <span>
                <strong className="text-[#101828]">Python 3.9+</strong> with{" "}
                <code className="rounded bg-[#F2F4F7] px-1.5 py-0.5 font-mono text-[11px] text-[#101828]">
                  numpy
                </code>{" "}
                and{" "}
                <code className="rounded bg-[#F2F4F7] px-1.5 py-0.5 font-mono text-[11px] text-[#101828]">
                  cloudpickle
                </code>{" "}
                (needed for Python <code className="font-mono">@remote</code> jobs).
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#98A2B3]" />
              <span>
                <strong className="text-[#101828]">Rust stable toolchain</strong>{" "}
                <span className="text-[#64748B]">
                  (optional — only needed if building the native{" "}
                  <code className="font-mono">sharedots-daemon</code> binary from source).
                </span>
              </span>
            </li>
          </ul>
        </section>

        <hr className="border-[#F1F5F9]" />

        {/* Use the CLI (Mac Light Terminal + Package Manager Tabs) */}
        <section id="help-use-cli" className="scroll-mt-4 space-y-3">
          <h2 className="text-base font-extrabold tracking-tight text-[#101828]">Use the CLI</h2>
          <p className="text-xs text-[#64748B]">
            Run the interactive onboarding wizard directly from your terminal with zero global setup, or install{" "}
            <code className="rounded bg-[#F2F4F7] px-1.5 py-0.5 font-mono text-[11px] text-[#101828]">
              sharedots
            </code>{" "}
            globally:
          </p>

          <MacTerminalBlock
            code={CLI_DLX_COMMANDS[pkgManager]}
            headerLeft={
              <div className="flex items-center gap-1">
                {PKG_MANAGERS.map((pm) => {
                  const active = pkgManager === pm;
                  return (
                    <button
                      key={pm}
                      type="button"
                      onClick={() => setPkgManager(pm)}
                      className={`rounded-md px-2.5 py-1 font-mono text-[11px] font-bold transition-all cursor-pointer ${
                        active
                          ? "bg-white text-[#101828] shadow-2xs border border-[#D0D5DD]"
                          : "text-[#64748B] hover:text-[#101828]"
                      }`}
                    >
                      {pm}
                    </button>
                  );
                })}
              </div>
            }
          />

          <p className="text-xs text-[#64748B]">
            The <code className="font-mono text-[#101828]">up</code> wizard lets you either{" "}
            <strong className="text-[#101828]">Host a new compute room</strong> (prints an invite code &amp; QR) or{" "}
            <strong className="text-[#101828]">Join an existing mesh</strong> as a worker node.
          </p>
        </section>

        <hr className="border-[#F1F5F9]" />

        {/* 1-Click Command Center Installer */}
        <section id="help-one-click" className="scroll-mt-4 space-y-3">
          <h2 className="text-base font-extrabold tracking-tight text-[#101828]">
            1-Click Worker Onboarding
          </h2>
          <p className="text-xs text-[#64748B]">
            Paste these two lines into your terminal on Windows, macOS, or Linux to save{" "}
            <code className="font-mono text-[#101828]">~/.sharedots/worker-config.json</code> and start a worker connected to{" "}
            <code className="font-mono text-[#101828]">{coordinatorUrl}</code>:
          </p>

          <MacTerminalBlock
            promptPrefix={osShell === "powershell" ? "PS>" : "$"}
            code={osShell === "powershell" ? oneClickPs : oneClickBash}
            headerLeft={
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setOsShell("powershell")}
                  className={`rounded-md px-2.5 py-1 font-mono text-[11px] font-bold transition-colors cursor-pointer ${
                    osShell === "powershell"
                      ? "bg-[#153026] text-[#B9F046] shadow-2xs"
                      : "text-[#64748B] hover:text-[#101828]"
                  }`}
                >
                  Windows (PowerShell)
                </button>
                <button
                  type="button"
                  onClick={() => setOsShell("bash")}
                  className={`rounded-md px-2.5 py-1 font-mono text-[11px] font-bold transition-colors cursor-pointer ${
                    osShell === "bash"
                      ? "bg-[#153026] text-[#B9F046] shadow-2xs"
                      : "text-[#64748B] hover:text-[#101828]"
                  }`}
                >
                  Linux / macOS (Bash)
                </button>
              </div>
            }
          />
        </section>

        <hr className="border-[#F1F5F9]" />

        {/* Step-by-Step Timeline */}
        <section id="help-step-by-step" className="scroll-mt-4 space-y-5">
          <div>
            <h2 className="text-base font-extrabold tracking-tight text-[#101828]">
              Set up step by step
            </h2>
            <p className="text-xs text-[#64748B] mt-1">
              First time using Sharedots? Follow these 5 steps in order to install the CLI, create a room, connect a worker, launch the TUI, and run a distributed job.
            </p>
          </div>

          <div className="relative space-y-6 pl-8 before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-px before:bg-[#E2E8F0]">
            {/* Step 1 */}
            <div className="relative min-w-0 space-y-2.5">
              <span className="absolute -left-8 top-0.5 flex h-6 w-6 items-center justify-center rounded-full border border-[#E2E8F0] bg-white font-mono text-[11px] font-extrabold text-[#101828] shadow-xs">
                1
              </span>
              <h3 className="text-sm font-extrabold text-[#101828]">Install the Sharedots CLI</h3>
              <p className="text-xs text-[#64748B]">
                Install{" "}
                <code className="rounded bg-[#F2F4F7] px-1.5 py-0.5 font-mono text-[11px] text-[#101828]">
                  @sharedots/cli
                </code>{" "}
                globally so the <code className="font-mono text-[#101828]">sharedots</code> command works in any terminal.
              </p>
              <MacTerminalBlock
                code={CLI_GLOBAL_COMMANDS[globalPkgManager]}
                headerLeft={
                  <div className="flex items-center gap-1">
                    {PKG_MANAGERS.map((pm) => (
                      <button
                        key={pm}
                        type="button"
                        onClick={() => setGlobalPkgManager(pm)}
                        className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-bold transition-colors cursor-pointer ${
                          globalPkgManager === pm
                            ? "bg-[#153026] text-[#B9F046]"
                            : "text-[#64748B] hover:text-[#101828]"
                        }`}
                      >
                        {pm}
                      </button>
                    ))}
                  </div>
                }
              />
            </div>

            {/* Step 2 */}
            <div className="relative min-w-0 space-y-2.5">
              <span className="absolute -left-8 top-0.5 flex h-6 w-6 items-center justify-center rounded-full border border-[#E2E8F0] bg-white font-mono text-[11px] font-extrabold text-[#101828] shadow-xs">
                2
              </span>
              <h3 className="text-sm font-extrabold text-[#101828]">Create an isolated compute room</h3>
              <p className="text-xs text-[#64748B]">
                Create a room on your Coordinator. This prints your{" "}
                <code className="font-mono text-[#101828]">ROOM_ID</code>,{" "}
                <code className="font-mono text-[#101828]">ROOM_SECRET</code>, and a 1-command{" "}
                <code className="font-mono text-[#101828]">sd_join_...</code> invite token.
              </p>
              <MacTerminalBlock
                title="zsh — create room"
                code={`sharedots room create --name my-mesh --coordinator ${coordinatorUrl}`}
              />
            </div>

            {/* Step 3 */}
            <div className="relative min-w-0 space-y-2.5">
              <span className="absolute -left-8 top-0.5 flex h-6 w-6 items-center justify-center rounded-full border border-[#E2E8F0] bg-white font-mono text-[11px] font-extrabold text-[#101828] shadow-xs">
                3
              </span>
              <h3 className="text-sm font-extrabold text-[#101828]">Join &amp; start your worker node</h3>
              <p className="text-xs text-[#64748B]">
                Paste the invite code printed in Step 2 (or join with explicit room flags) and enforce CPU/RAM guardrails.
              </p>
              <MacTerminalBlock
                title="zsh — join & start worker"
                code={`sharedots join <INVITE_CODE>\n# Or configure & start manually:\nsharedots worker join ${roomId} --coordinator ${coordinatorUrl} --token ${token}\nsharedots worker start --cpu-limit 50 --memory-limit 4096`}
              />
            </div>

            {/* Step 4 */}
            <div className="relative min-w-0 space-y-2.5">
              <span className="absolute -left-8 top-0.5 flex h-6 w-6 items-center justify-center rounded-full border border-[#E2E8F0] bg-white font-mono text-[11px] font-extrabold text-[#101828] shadow-xs">
                4
              </span>
              <h3 className="text-sm font-extrabold text-[#101828]">Launch the Terminal UI (Ink TUI)</h3>
              <p className="text-xs text-[#64748B]">
                Monitor connected peers, tune CPU/RAM limits live, scan QR onboarding codes, and launch preset jobs directly from your shell.
              </p>
              <MacTerminalBlock
                title="zsh — launch tui"
                code={`sharedots tui --coordinator ${coordinatorUrl}`}
              />
            </div>

            {/* Step 5 */}
            <div className="relative min-w-0 space-y-2.5">
              <span className="absolute -left-8 top-0.5 flex h-6 w-6 items-center justify-center rounded-full border border-[#E2E8F0] bg-white font-mono text-[11px] font-extrabold text-[#101828] shadow-xs">
                5
              </span>
              <h3 className="text-sm font-extrabold text-[#101828]">Run your first distributed workload</h3>
              <p className="text-xs text-[#64748B]">
                Partition a Python script across connected workers or run the built-in matrix multiplication benchmark.
              </p>
              <MacTerminalBlock
                title="zsh — run job & benchmark"
                code={`sharedots run monte_carlo.py --partitions 4 --coordinator ${coordinatorUrl}\nsharedots bench --size 2048 --partitions 4`}
              />
            </div>
          </div>
        </section>

        <hr className="border-[#F1F5F9]" />

        {/* SDK Installation */}
        <section id="help-sdks" className="scroll-mt-4 space-y-3">
          <h2 className="text-base font-extrabold tracking-tight text-[#101828]">
            Python &amp; TypeScript SDKs
          </h2>
          <p className="text-xs text-[#64748B]">
            Call distributed functions directly from your application code using{" "}
            <code className="font-mono text-[#101828]">@client.remote</code> in Python or{" "}
            <code className="font-mono text-[#101828]">Sharedots</code> in TypeScript.
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSdkTab("python")}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                sdkTab === "python"
                  ? "bg-[#153026] text-white"
                  : "border border-[#E2E8F0] bg-white text-[#64748B] hover:text-[#101828]"
              }`}
            >
              Python (@remote)
            </button>
            <button
              type="button"
              onClick={() => setSdkTab("typescript")}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                sdkTab === "typescript"
                  ? "bg-[#153026] text-white"
                  : "border border-[#E2E8F0] bg-white text-[#64748B] hover:text-[#101828]"
              }`}
            >
              TypeScript / Node.js
            </button>
          </div>

          {sdkTab === "python" ? (
            <div className="space-y-3">
              <MacTerminalBlock
                title="zsh — install python sdk"
                code="pip install sharedots numpy cloudpickle"
              />
              <MacTerminalBlock
                title="remote_example.py"
                promptPrefix=""
                code={`import numpy as np
import sharedots as sd

client = sd.Client(
    coordinator="${coordinatorUrl}",
    room_id="${roomId}",
    token="${token}",
)

@client.remote(cpu=2, memory="1GB")
def matmul(a, b):
    return np.dot(a, b)

result = matmul(np.eye(256), np.eye(256)).result(timeout=30)
print(result.shape)`}
              />
            </div>
          ) : (
            <div className="space-y-3">
              <MacTerminalBlock
                title="zsh — install typescript sdk"
                code={`${pkgManager} add sharedots`}
              />
              <MacTerminalBlock
                title="submit_job.ts"
                promptPrefix=""
                code={`import { Sharedots } from "sharedots";

const client = new Sharedots({
  coordinator: "${coordinatorUrl}",
  token: "${token}",
});
const room = await client.connect("${roomId}");

const job = await room.submit({
  name: "matrix-multiply",
  runtime: "python",
  strategy: "row_partition",
  spec: { matrixSize: 1024, partitions: 4 },
});

const result = await job.result();`}
              />
            </div>
          )}
        </section>

        <hr className="border-[#F1F5F9]" />

        {/* Local Repo / TUI Testing Callout */}
        <section id="help-local-dev" className="scroll-mt-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold tracking-tight text-[#101828]">
                Local Monorepo &amp; TUI Testing
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                Developing directly from your local Sharedots monorepo checkout? Start the local Coordinator and Ink TUI from source:
              </p>
            </div>
            <span className="rounded bg-[#B9F046] px-2 py-0.5 font-mono text-[10px] font-extrabold text-[#0A0B0D]">
              LOCAL DEV
            </span>
          </div>
          <MacTerminalBlock
            title="zsh / powershell — local coordinator + tui"
            code={localDevScript}
          />
        </section>

        <hr className="border-[#F1F5F9]" />

        {/* CLI Commands & TUI Shortcuts Reference */}
        <section id="help-reference" className="scroll-mt-4 space-y-6">
          {/* CLI Commands Clean Docs Table */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-2">
              <Terminal className="h-4 w-4 text-[#153026]" />
              <h2 className="text-base font-extrabold tracking-tight text-[#101828]">
                CLI Reference
              </h2>
            </div>
            <p className="text-xs text-[#64748B]">
              Common <code className="font-mono text-[#101828]">sharedots</code> subcommands for rooms, worker daemons, TUI, and distributed jobs.
            </p>

            <div className="overflow-hidden rounded-xl border border-[#E2E8F0]">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                  <tr>
                    <th className="px-4 py-2.5">Command</th>
                    <th className="px-4 py-2.5">Description</th>
                    <th className="w-12 px-3 py-2.5 text-right">Copy</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9] bg-white">
                  {CLI_COMMANDS.map((item) => (
                    <tr key={item.cmd} className="hover:bg-[#FAFAFC] transition-colors">
                      <td className="px-4 py-2.5 font-mono text-[12px] [overflow-wrap:anywhere]">
                        {highlightLine(item.cmd)}
                      </td>
                      <td className="px-4 py-2.5 text-[#475467]">{item.desc}</td>
                      <td className="px-3 py-2.5 text-right">
                        <CopyIconButton text={item.cmd} label={`Copy ${item.cmd}`} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* TUI Shortcuts Clean Balanced Strip */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-2">
              <Keyboard className="h-4 w-4 text-[#153026]" />
              <h2 className="text-base font-extrabold tracking-tight text-[#101828]">
                Ink TUI Keyboard Shortcuts
              </h2>
            </div>

            <div className="grid grid-cols-1 divide-y divide-[#E2E8F0] overflow-hidden rounded-xl border border-[#E2E8F0] bg-white sm:grid-cols-2 sm:divide-y-0">
              {TUI_SHORTCUTS.map((s, idx) => (
                <div
                  key={s.key}
                  className={`flex items-center gap-3 px-4 py-3 text-xs ${
                    idx < TUI_SHORTCUTS.length - (TUI_SHORTCUTS.length % 2 === 0 ? 2 : 1)
                      ? "sm:border-b sm:border-[#F1F5F9]"
                      : ""
                  } ${idx % 2 === 0 ? "sm:border-r sm:border-[#F1F5F9]" : ""}`}
                >
                  <kbd className="inline-flex min-w-[44px] shrink-0 items-center justify-center rounded-md border border-[#D0D5DD] bg-[#F8FAFC] px-2 py-1 font-mono text-[11px] font-bold text-[#101828] shadow-2xs">
                    {s.key}
                  </kbd>
                  <span className="text-[#475467]">{s.action}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <hr className="border-[#F1F5F9]" />

        {/* Alerts vs Logs & Troubleshooting FAQ */}
        <section id="help-troubleshooting" className="scroll-mt-4 space-y-4 pb-4">
          <div>
            <h2 className="text-base font-extrabold tracking-tight text-[#101828]">
              Notifications vs Live Logs &amp; Troubleshooting
            </h2>
            <p className="text-xs text-[#64748B] mt-1">
              Quick answers for monitoring alerts, daemon loops, and room authentication.
            </p>
          </div>

          <div className="divide-y divide-[#F1F5F9] rounded-xl border border-[#E2E8F0] bg-[#FAFAFC]">
            <div className="p-4 space-y-1">
              <h3 className="text-xs font-extrabold text-[#101828]">
                Notifications vs &gt;_ Logs — What goes where?
              </h3>
              <p className="text-xs text-[#475467] leading-relaxed">
                <strong>Notifications</strong> only surface high-signal alerts: Coordinator outages, worker disconnects, high host RAM/CPU guardrails (&ge;92%), job completions/failures, and account/room changes. Raw daemon startup traces, WebSocket heartbeats, and console streams belong exclusively in the{" "}
                <code className="font-mono text-[#101828]">&gt;_ Logs</code> tab so your alert inbox stays quiet and actionable.
              </p>
            </div>

            <div className="p-4 space-y-1">
              <h3 className="text-xs font-extrabold text-[#101828]">
                Why does a worker show &ldquo;Connection failed; backing off&rdquo; repeatedly?
              </h3>
              <p className="text-xs text-[#475467] leading-relaxed">
                By design, <code className="font-mono text-[#101828]">sharedots-daemon</code> retries WebSocket handshakes with exponential backoff until the Coordinator accepts the room &amp; token (or until stopped). If you switched rooms and left an older detached daemon running in the background, stop stale workers with{" "}
                <code className="font-mono text-[#101828]">sharedots worker stop</code> (or check <code className="font-mono text-[#101828]">sharedots worker status</code>).
              </p>
            </div>

            <div className="p-4 space-y-1">
              <h3 className="text-xs font-extrabold text-[#101828]">
                Seeing HMAC-SHA256 signature errors when submitting jobs?
              </h3>
              <p className="text-xs text-[#475467] leading-relaxed">
                Every job dispatch signs requests with your room&apos;s secret token. Launch the dashboard directly from the TUI by pressing{" "}
                <kbd className="rounded border border-[#D0D5DD] bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#101828]">w</kbd>{" "}
                (which attaches <code className="font-mono text-[#101828]">?room=...&amp;token=...</code> automatically), or paste your Room Authentication Secret inside <strong>Settings</strong>.
              </p>
            </div>
          </div>
        </section>
      </div>
      </div>
    </div>
  );
}
