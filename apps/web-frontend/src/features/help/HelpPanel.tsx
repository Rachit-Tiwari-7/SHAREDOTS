"use client";

import { CircuitLogoSvg } from "@/components/logo";
import { Keyboard, Terminal } from "lucide-react";
import React, { useEffect, useState } from "react";
import {
  CLI_COMMANDS,
  CLI_DLX_COMMANDS,
  CLI_GLOBAL_COMMANDS,
  JUMP_SECTIONS,
  PKG_MANAGERS,
  TUI_SHORTCUTS,
  type OsShell,
  type PkgManager,
  type SdkTab,
} from "./helpCatalog";
import { CopyIconButton, MacTerminalBlock, highlightLine } from "./HelpCodeBlocks";
import { FaqAccordion, type FaqAccordionItem } from "./FaqAccordion";
import { SectionAnchorHeading, useSectionDeepLink } from "./SectionAnchorHeading";
import { buildSectionSharePath } from "./docsSectionMeta";
import { MermaidDiagram } from "@/features/workspace/MermaidDiagram";
import { DEFAULT_COORDINATOR_URL, LOCAL_COORDINATOR_URL } from "@/lib/siteConfig";

const HELP_WORKSPACE_MERMAID = `flowchart LR
    A["1. Notebook & Kaggle\\n(.ipynb · !pip · !kaggle)"] --> B["2. Coordinator Stage\\n(Artifacts & GPU Spread)"]
    B -->|"Shard 0"| G1["GPU Worker A\\nCUDA / MPS / NumPy"]
    B -->|"Shard 1"| G2["GPU Worker B\\nCUDA / MPS / NumPy"]
    G1 & G2 -->|"Weights & Metrics"| C["3. FedAvg Reducer\\n(merged_model.json)"]
    C --> D["4. Export & Test\\n(.json / .py Inference)"]`;

const HELP_TROUBLESHOOTING_FAQS: FaqAccordionItem[] = [
  {
    id: "notif-vs-logs",
    question: "Notifications vs >_ Logs — What goes where?",
    answer: (
      <>
        <strong>Notifications</strong> only surface high-signal alerts: Coordinator outages, worker disconnects, high host RAM/CPU guardrails (&ge;92%), job completions/failures, and account/room changes. Raw daemon startup traces, WebSocket heartbeats, and console streams belong exclusively in the{" "}
        <code className="font-mono text-[#101828]">&gt;_ Logs</code> tab so your alert inbox stays quiet and actionable.
      </>
    ),
  },
  {
    id: "daemon-backoff",
    question: "Why does a worker show “Connection failed; backing off” repeatedly?",
    answer: (
      <>
        By design, <code className="font-mono text-[#101828]">sharedots-daemon</code> retries WebSocket handshakes with exponential backoff until the Coordinator accepts the room &amp; token (or until stopped). If you switched rooms and left an older detached daemon running in the background, stop stale workers with{" "}
        <code className="font-mono text-[#101828]">sharedots worker stop</code> (or check <code className="font-mono text-[#101828]">sharedots worker status</code>).
      </>
    ),
  },
  {
    id: "hmac-signature",
    question: "Seeing HMAC-SHA256 signature errors when submitting jobs?",
    answer: (
      <>
        Every job dispatch signs requests with your room&apos;s secret token. Launch the dashboard directly from the TUI by pressing{" "}
        <kbd className="rounded border border-[#D0D5DD] bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#101828]">w</kbd>{" "}
        (which attaches <code className="font-mono text-[#101828]">?room=...&amp;token=...</code> automatically), or paste your Room Authentication Secret inside <strong>Settings</strong>.
      </>
    ),
  },
];

interface Props {
  cliRoomId?: string | null;
  cliToken?: string | null;
  cliCoordinator?: string | null;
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
      ? cliCoordinator || LOCAL_COORDINATOR_URL
      : DEFAULT_COORDINATOR_URL;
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

  useSectionDeepLink();

  const scrollToSection = (id: string) => {
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", buildSectionSharePath("help", id));
    }
    const el = document.getElementById(id);
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="w-full min-w-0 bg-white px-4 py-6 sm:px-8 sm:py-8 lg:px-12 lg:py-10">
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
                <p className="hidden md:block text-xs text-[#64748B] mt-0.5">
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
            <SectionAnchorHeading
              id="help-architecture"
              nav="help"
              shareTitle="How Sharedots Mesh Works"
            >
              How Sharedots Mesh Works
            </SectionAnchorHeading>
            <p className="hidden md:block text-xs text-[#64748B] mt-1">
              Sharedots splits heavy workloads into verifiable shards and steals work across laptops, desktops, and servers inside isolated HMAC-signed compute rooms.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div id="help-architecture-coordinator" className="scroll-mt-4 rounded-xl border border-[#E2E8F0] bg-[#FAFAFC] p-4 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <SectionAnchorHeading
                  id="help-architecture-coordinator"
                  nav="help"
                  shareTitle="1. Coordinator Control Plane"
                  as="h3"
                  className="text-xs font-extrabold text-[#101828]"
                >
                  1. Coordinator Control Plane
                </SectionAnchorHeading>
                <span className="font-mono text-[10px] font-bold text-[#153026] bg-[#B9F046]/30 px-2 py-0.5 rounded shrink-0">
                  Port 4000
                </span>
              </div>
              <p className="text-xs text-[#475467] leading-relaxed">
                Maintains room registries, schedules tasks with dynamic work-stealing &amp; micro-chunking, verifies{" "}
                <code className="font-mono text-[#101828]">HMAC-SHA256</code> room signatures, and tracks worker heartbeats with an automatic failover watchdog.
              </p>
            </div>

            <div id="help-architecture-worker" className="scroll-mt-4 rounded-xl border border-[#E2E8F0] bg-[#FAFAFC] p-4 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <SectionAnchorHeading
                  id="help-architecture-worker"
                  nav="help"
                  shareTitle="2. Worker Daemon & Sandbox"
                  as="h3"
                  className="text-xs font-extrabold text-[#101828]"
                >
                  2. Worker Daemon &amp; Sandbox
                </SectionAnchorHeading>
                <span className="font-mono text-[10px] font-bold text-[#475467] bg-[#F2F4F7] px-2 py-0.5 rounded shrink-0">
                  sharedots-daemon
                </span>
              </div>
              <p className="text-xs text-[#475467] leading-relaxed">
                Runs your node&apos;s compute agent over WebSocket, verifies CPU/RAM guardrails (<code className="font-mono text-[#101828]">--cpu-limit</code>, <code className="font-mono text-[#101828]">--memory-limit</code>), and executes shards safely in Wasmtime WASI, isolated Python, or containers.
              </p>
            </div>

            <div id="help-architecture-dashboard" className="scroll-mt-4 rounded-xl border border-[#E2E8F0] bg-[#FAFAFC] p-4 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <SectionAnchorHeading
                  id="help-architecture-dashboard"
                  nav="help"
                  shareTitle="3. Web Dashboard & Live Logs"
                  as="h3"
                  className="text-xs font-extrabold text-[#101828]"
                >
                  3. Web Dashboard &amp; Live Logs
                </SectionAnchorHeading>
                <span className="font-mono text-[10px] font-bold text-[#475467] bg-[#F2F4F7] px-2 py-0.5 rounded shrink-0">
                  Port 3000
                </span>
              </div>
              <p className="text-xs text-[#475467] leading-relaxed">
                Displays live CPU/RAM metrics, host OS processes/services, DAG topology, benchmarks, and unified <code className="font-mono text-[#101828]">&gt;_ Logs</code> streamed from both Coordinator and your local TUI/daemon log files.
              </p>
            </div>

            <div id="help-architecture-auth" className="scroll-mt-4 rounded-xl border border-[#E2E8F0] bg-[#FAFAFC] p-4 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <SectionAnchorHeading
                  id="help-architecture-auth"
                  nav="help"
                  shareTitle="4. Auth, 2FA & Saved Rooms"
                  as="h3"
                  className="text-xs font-extrabold text-[#101828]"
                >
                  4. Auth, 2FA &amp; Saved Rooms
                </SectionAnchorHeading>
                <span className="font-mono text-[10px] font-bold text-[#475467] bg-[#F2F4F7] px-2 py-0.5 rounded shrink-0">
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

        {/* ML Workspace (Colab Mesh) & Kaggle Step-by-Step Guide (Positioned Near Top) */}
        <section id="help-ml-workspace" className="scroll-mt-4 space-y-5">
          <div>
            <SectionAnchorHeading
              id="help-ml-workspace"
              nav="help"
              shareTitle="Using the ML Workspace (Colab Mesh) & Kaggle Datasets"
            >
              Using the ML Workspace (Colab Mesh) &amp; Kaggle Datasets
            </SectionAnchorHeading>
            <p className="hidden md:block text-xs text-[#64748B] mt-1 leading-relaxed">
              ML Workspace works like Google Colab inside your dashboard — except instead of running on Google&apos;s private cloud server, it transpiles your cells (<code className="font-mono text-[#101828]">.ipynb</code>, <code className="font-mono text-[#101828]">!pip</code>, <code className="font-mono text-[#101828]">!kaggle</code>, PyTorch/NumPy) and distributes training shards simultaneously across every GPU machine connected to your room, then averages checkpoints via FedAvg into one downloadable &amp; testable model.
            </p>
          </div>

          <MermaidDiagram
            caption="How It Works Under the Hood"
            chart={HELP_WORKSPACE_MERMAID}
          />

          <div className="space-y-4">
            <div className="rounded-xl border border-[#E2E8F0] bg-[#FAFAFC] p-4 space-y-3 text-xs text-[#475467]">
              <div className="flex items-start gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#153026] text-[10px] font-black text-[#B9F046]">
                  1
                </span>
                <p className="leading-relaxed">
                  <strong className="text-[#101828]">Connect GPUs in Real Time:</strong> Start workers with{" "}
                  <code className="font-mono text-[#101828]">--gpu</code> on each machine (or toggle{" "}
                  <strong>GPU Acceleration</strong> inside Sharedots Desktop). In <strong>ML Workspace → Notebook IDE</strong>, the top-right hardware chip updates live (e.g.{" "}
                  <code className="font-mono font-semibold text-emerald-700">2 GPUs · 12.0 GB VRAM</code>).
                </p>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#153026] text-[10px] font-black text-[#B9F046]">
                  2
                </span>
                <p className="leading-relaxed">
                  <strong className="text-[#101828]">Connect Kaggle API:</strong> Download{" "}
                  <code className="font-mono text-[#101828]">kaggle.json</code> from{" "}
                  <strong>kaggle.com → Settings → API → Create New Token</strong>. Click{" "}
                  <strong>Kaggle API</strong> (or the left database icon) inside ML Workspace, import{" "}
                  <code className="font-mono text-[#101828]">kaggle.json</code>, enter your dataset slug (e.g.{" "}
                  <code className="font-mono text-[#101828]">uciml/pima-indians-diabetes-database</code>), and click{" "}
                  <strong>Insert Cell</strong> — or upload a local CSV under <strong>Local CSV Stage</strong> to replicate it once across all peers.
                </p>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#153026] text-[10px] font-black text-[#B9F046]">
                  3
                </span>
                <p className="leading-relaxed">
                  <strong className="text-[#101828]">Distribute &amp; Merge (FedAvg):</strong> Select{" "}
                  <strong>Data-Parallel (FedAvg)</strong> + <strong>Pool All GPUs</strong>, set{" "}
                  <strong>Shards</strong> to match your connected workers (e.g. <code className="font-mono text-[#101828]">2</code>), and click <strong>Run All</strong>. Each GPU worker automatically downloads/reads only its shard (<code className="font-mono text-[#101828]">idx % N == shard</code>), trains via PyTorch CUDA/MPS or NumPy fallback, and uploads weights for Coordinator merging into <code className="font-mono text-[#101828]">merged_model.json</code>.
                </p>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#153026] text-[10px] font-black text-[#B9F046]">
                  4
                </span>
                <p className="leading-relaxed">
                  <strong className="text-[#101828]">Export &amp; Test Live:</strong> Once complete, use{" "}
                  <strong>Export Weights (.json)</strong>, <strong>Export Python Runner (.py)</strong>, and{" "}
                  <strong>Test Exported Model</strong> (or <strong>Verify on Mesh GPU</strong>) right below your cells.
                </p>
              </div>
            </div>

            <MacTerminalBlock
              title="Kaggle + Mesh GPU Training Cell Commands"
              code={`!pip install torch kagglehub\n!kaggle datasets download -d uciml/pima-indians-diabetes-database\n\n# Start two GPU peers pointing at the room:\nsharedots-daemon --coordinator ${coordinatorUrl} --room-id ${roomId} --token ${token} --worker-id worker-1 --gpu\nsharedots-daemon --coordinator ${coordinatorUrl} --room-id ${roomId} --token ${token} --worker-id worker-2 --gpu`}
            />
          </div>
        </section>

        <hr className="border-[#F1F5F9]" />

        {/* Requirements */}
        <section id="help-requirements" className="scroll-mt-4 space-y-3">
          <SectionAnchorHeading id="help-requirements" nav="help" shareTitle="Requirements">
            Requirements
          </SectionAnchorHeading>
          <p className="hidden md:block text-xs text-[#64748B]">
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
          <SectionAnchorHeading id="help-use-cli" nav="help" shareTitle="Use the CLI">
            Use the CLI
          </SectionAnchorHeading>
          <p className="hidden md:block text-xs text-[#64748B]">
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
          <SectionAnchorHeading
            id="help-one-click"
            nav="help"
            shareTitle="1-Click Worker Onboarding"
          >
            1-Click Worker Onboarding
          </SectionAnchorHeading>
          <p className="hidden md:block text-xs text-[#64748B]">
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
            <SectionAnchorHeading
              id="help-step-by-step"
              nav="help"
              shareTitle="Set up step by step"
            >
              Set up step by step
            </SectionAnchorHeading>
            <p className="hidden md:block text-xs text-[#64748B] mt-1">
              First time using Sharedots? Follow these 5 steps in order to install the CLI, create a room, connect a worker, launch the TUI, and run a distributed job.
            </p>
          </div>

          <div className="relative space-y-6 pl-8 before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-px before:bg-[#E2E8F0]">
            {/* Step 1 */}
            <div id="help-step-1-cli" className="scroll-mt-4 relative min-w-0 space-y-2.5">
              <span className="absolute -left-8 top-0.5 flex h-6 w-6 items-center justify-center rounded-full border border-[#E2E8F0] bg-white font-mono text-[11px] font-extrabold text-[#101828] shadow-xs">
                1
              </span>
              <SectionAnchorHeading
                id="help-step-1-cli"
                nav="help"
                shareTitle="Step 1: Install the Sharedots CLI"
                as="h3"
              >
                Install the Sharedots CLI
              </SectionAnchorHeading>
              <p className="hidden md:block text-xs text-[#64748B]">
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
            <div id="help-step-2-room" className="scroll-mt-4 relative min-w-0 space-y-2.5">
              <span className="absolute -left-8 top-0.5 flex h-6 w-6 items-center justify-center rounded-full border border-[#E2E8F0] bg-white font-mono text-[11px] font-extrabold text-[#101828] shadow-xs">
                2
              </span>
              <SectionAnchorHeading
                id="help-step-2-room"
                nav="help"
                shareTitle="Step 2: Create an isolated compute room"
                as="h3"
              >
                Create an isolated compute room
              </SectionAnchorHeading>
              <p className="hidden md:block text-xs text-[#64748B]">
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
            <div id="help-step-3-worker" className="scroll-mt-4 relative min-w-0 space-y-2.5">
              <span className="absolute -left-8 top-0.5 flex h-6 w-6 items-center justify-center rounded-full border border-[#E2E8F0] bg-white font-mono text-[11px] font-extrabold text-[#101828] shadow-xs">
                3
              </span>
              <SectionAnchorHeading
                id="help-step-3-worker"
                nav="help"
                shareTitle="Step 3: Join & start your worker node"
                as="h3"
              >
                Join &amp; start your worker node
              </SectionAnchorHeading>
              <p className="hidden md:block text-xs text-[#64748B]">
                Paste the invite code printed in Step 2 (or join with explicit room flags) and enforce CPU/RAM guardrails.
              </p>
              <MacTerminalBlock
                title="zsh — join & start worker"
                code={`sharedots join <INVITE_CODE>\n# Or configure & start manually:\nsharedots worker join ${roomId} --coordinator ${coordinatorUrl} --token ${token}\nsharedots worker start --cpu-limit 50 --memory-limit 4096`}
              />
            </div>

            {/* Step 4 */}
            <div id="help-step-4-tui" className="scroll-mt-4 relative min-w-0 space-y-2.5">
              <span className="absolute -left-8 top-0.5 flex h-6 w-6 items-center justify-center rounded-full border border-[#E2E8F0] bg-white font-mono text-[11px] font-extrabold text-[#101828] shadow-xs">
                4
              </span>
              <SectionAnchorHeading
                id="help-step-4-tui"
                nav="help"
                shareTitle="Step 4: Launch the Terminal UI (Ink TUI)"
                as="h3"
              >
                Launch the Terminal UI (Ink TUI)
              </SectionAnchorHeading>
              <p className="hidden md:block text-xs text-[#64748B]">
                Monitor connected peers, tune CPU/RAM limits live, scan QR onboarding codes, and launch preset jobs directly from your shell.
              </p>
              <MacTerminalBlock
                title="zsh — launch tui"
                code={`sharedots tui --coordinator ${coordinatorUrl}`}
              />
            </div>

            {/* Step 5 */}
            <div id="help-step-5-workload" className="scroll-mt-4 relative min-w-0 space-y-2.5">
              <span className="absolute -left-8 top-0.5 flex h-6 w-6 items-center justify-center rounded-full border border-[#E2E8F0] bg-white font-mono text-[11px] font-extrabold text-[#101828] shadow-xs">
                5
              </span>
              <SectionAnchorHeading
                id="help-step-5-workload"
                nav="help"
                shareTitle="Step 5: Run your first distributed workload"
                as="h3"
              >
                Run your first distributed workload
              </SectionAnchorHeading>
              <p className="hidden md:block text-xs text-[#64748B]">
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
          <SectionAnchorHeading
            id="help-sdks"
            nav="help"
            shareTitle="Python & TypeScript SDKs"
          >
            Python &amp; TypeScript SDKs
          </SectionAnchorHeading>
          <p className="hidden md:block text-xs text-[#64748B]">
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
              <SectionAnchorHeading
                id="help-local-dev"
                nav="help"
                shareTitle="Local Monorepo & TUI Testing"
              >
                Local Monorepo &amp; TUI Testing
              </SectionAnchorHeading>
              <p className="hidden md:block text-xs text-[#64748B] mt-0.5">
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
            <SectionAnchorHeading
              id="help-reference"
              nav="help"
              shareTitle="CLI Reference"
              icon={<Terminal className="h-4 w-4 text-[#153026]" />}
            >
              CLI Reference
            </SectionAnchorHeading>
            <p className="hidden md:block text-xs text-[#64748B]">
              Common <code className="font-mono text-[#101828]">sharedots</code> subcommands for rooms, worker daemons, TUI, and distributed jobs.
            </p>

            {/* Mobile CLI Cards (< md) */}
            <div className="md:hidden divide-y divide-[#F1F5F9] rounded-xl border border-[#E2E8F0] bg-white">
              {CLI_COMMANDS.map((item) => (
                <div key={item.cmd} className="p-3.5 space-y-1.5 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-mono text-[12px] [overflow-wrap:anywhere] min-w-0 flex-1">
                      {highlightLine(item.cmd)}
                    </div>
                    <CopyIconButton text={item.cmd} label={`Copy ${item.cmd}`} />
                  </div>
                  <p className="text-[11px] text-[#475467]">{item.desc}</p>
                </div>
              ))}
            </div>

            {/* Desktop CLI Reference Table (>= md, unchanged) */}
            <div className="hidden md:block overflow-x-auto rounded-xl border border-[#E2E8F0]">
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
          <div id="help-tui-shortcuts" className="scroll-mt-4 space-y-2.5">
            <SectionAnchorHeading
              id="help-tui-shortcuts"
              nav="help"
              shareTitle="Ink TUI Keyboard Shortcuts"
              icon={<Keyboard className="h-4 w-4 text-[#153026]" />}
            >
              Ink TUI Keyboard Shortcuts
            </SectionAnchorHeading>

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
        <section id="help-troubleshooting" className="scroll-mt-4 space-y-3 pb-4">
          <div>
            <SectionAnchorHeading
              id="help-troubleshooting"
              nav="help"
              shareTitle="Notifications vs Live Logs & Troubleshooting"
            >
              Notifications vs Live Logs &amp; Troubleshooting
            </SectionAnchorHeading>
            <p className="hidden md:block text-xs text-[#64748B] mt-1">
              Quick answers for monitoring alerts, daemon loops, and room authentication.
            </p>
          </div>

          <FaqAccordion items={HELP_TROUBLESHOOTING_FAQS} />
        </section>
      </div>
      </div>
    </div>
  );
}
