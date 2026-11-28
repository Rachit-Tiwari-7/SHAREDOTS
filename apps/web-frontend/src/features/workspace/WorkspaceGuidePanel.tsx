"use client";

import { CircuitLogoSvg } from "@/components/logo";
import { ArrowRight, BookOpen, Cpu, Database, Download, FlaskConical, Layers } from "lucide-react";
import React from "react";
import { MacTerminalBlock } from "@/features/help/HelpCodeBlocks";
import { FaqAccordion, type FaqAccordionItem } from "@/features/help/FaqAccordion";
import { SectionAnchorHeading, useSectionDeepLink } from "@/features/help/SectionAnchorHeading";
import { buildSectionSharePath } from "@/features/help/docsSectionMeta";
import { LOCAL_COORDINATOR_URL } from "@/lib/siteConfig";
import { MermaidDiagram } from "./MermaidDiagram";

const WORKSPACE_PIPELINE_MERMAID = `flowchart LR
    A["1. Notebook & Kaggle\\n(.ipynb · !pip · !kaggle)"] --> B["2. Coordinator Stage\\n(Artifacts & GPU Spread)"]
    B -->|"Shard 0"| G1["GPU Worker A\\nPyTorch CUDA / NumPy"]
    B -->|"Shard 1"| G2["GPU Worker B\\nPyTorch CUDA / NumPy"]
    G1 & G2 -->|"Weights & Metrics"| C["3. FedAvg Reducer\\n(merged_model.json)"]
    C --> D["4. Export & Test\\n(.json / .py Inference)"]`;

interface Props {
  cliRoomId?: string | null;
  cliToken?: string | null;
  cliCoordinator?: string | null;
  onOpenNotebook?: () => void;
}

const GUIDE_JUMP_LINKS = [
  { id: "ws-guide-overview", label: "How Mesh ML Works" },
  { id: "ws-guide-gpus", label: "1. Connect GPUs" },
  { id: "ws-guide-kaggle", label: "2. Connect Kaggle API" },
  { id: "ws-guide-notebook", label: "3. Colab Magic & Cells" },
  { id: "ws-guide-export", label: "4. Export & Test Model" },
  { id: "ws-guide-faq", label: "Tips & FAQ" },
];

const WORKSPACE_GUIDE_FAQS: FaqAccordionItem[] = [
  {
    id: "torch-fallback",
    question: "PyTorch vs. NumPy Fallback — what if a node has no CUDA GPU?",
    answer: (
      <>
        If a worker has <code className="font-mono text-[#101828]">torch</code> with CUDA/MPS installed, training runs on its GPU automatically; otherwise it falls back seamlessly to vectorized NumPy so jobs never fail on CPU-only laptops.
      </>
    ),
  },
  {
    id: "kaggle-rules",
    question: "Competition Datasets on Kaggle — why does a competition download return 403?",
    answer: (
      <>
        Kaggle requires accepting a competition&apos;s rules once on <code className="font-mono text-[#101828]">kaggle.com</code> before the API will permit downloading that competition&apos;s files.
      </>
    ),
  },
  {
    id: "csv-schema",
    question: "Custom CSV Schemas — how do I load multi-class labels or custom columns?",
    answer: (
      <>
        The default starter template expects numeric feature columns with a binary label in the last column; for multi-class labels or custom tabular schemas, adjust <code className="font-mono text-[#101828]">_load_or_generate_shard()</code> inside Cell 2.
      </>
    ),
  },
];

/** Help-styled step-by-step guide explaining how to use ML Workspace, Kaggle API, and multi-GPU training. */
export function WorkspaceGuidePanel({
  cliRoomId,
  cliToken,
  cliCoordinator,
  onOpenNotebook,
}: Props) {
  const roomId = cliRoomId || "room-3f6a02c7";
  const token = cliToken || "<YOUR_ROOM_SECRET>";
  const coordinatorUrl = cliCoordinator || LOCAL_COORDINATOR_URL;

  const gpuWorker1Cmd = `sharedots-daemon --coordinator ${coordinatorUrl} --room-id ${roomId} --token ${token} --worker-id worker-1 --gpu`;
  const gpuWorker2Cmd = `sharedots-daemon --coordinator ${coordinatorUrl} --room-id ${roomId} --token ${token} --worker-id worker-2 --gpu`;
  const colabCellExample = `# Colab commands & pip installs run automatically on mesh nodes
!pip install torch kagglehub
!kaggle datasets download -d uciml/pima-indians-diabetes-database

dev, dev_label = sd_detect_device()
print(f"Running Shard {SHAREDOTS_SHARD + 1}/{SHAREDOTS_WORLD_SIZE} on {dev_label}")`;

  useSectionDeepLink();

  const scrollToSection = (id: string) => {
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", buildSectionSharePath("workspace-guide", id));
    }
    const el = document.getElementById(id);
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="w-full min-w-0 bg-white px-4 py-6 sm:px-8 sm:py-8 lg:px-12 lg:py-10">
      <div className="w-full max-w-4xl min-w-0 space-y-9">
        {/* Clean Editorial Header matching Help Section */}
        <div className="space-y-5 border-b border-[#E2E8F0] pb-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-3.5 min-w-0">
              <CircuitLogoSvg size="38px" />
              <div className="min-w-0">
                <h1 className="text-lg sm:text-xl font-bold text-[#101828] tracking-tight">
                  ML Workspace &amp; Kaggle User Guide
                </h1>
                <p className="hidden md:block text-xs text-[#64748B] mt-0.5">
                  Step-by-step guide to running Google Colab notebooks, pulling Kaggle datasets, and pooling mesh GPUs for ML training.
                </p>
              </div>
            </div>

            {onOpenNotebook && (
              <button
                type="button"
                onClick={onOpenNotebook}
                className="inline-flex w-full sm:w-auto items-center justify-center gap-1.5 rounded-lg bg-[#153026] px-3.5 py-2 text-xs font-extrabold text-[#B9F046] hover:bg-[#1E4235] transition-colors cursor-pointer shrink-0"
              >
                <span>Open Notebook IDE</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <nav className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs">
            {GUIDE_JUMP_LINKS.map((link) => (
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

        {/* Section 0: Overview */}
        <section id="ws-guide-overview" className="scroll-mt-4 space-y-4">
          <div>
            <SectionAnchorHeading
              id="ws-guide-overview"
              nav="workspace-guide"
              shareTitle="How Sharedots Colab Mesh Works"
            >
              How Sharedots Colab Mesh Works
            </SectionAnchorHeading>
            <p className="hidden md:block text-xs text-[#64748B] mt-1">
              Instead of renting a private Google Colab server, ML Workspace executes your Python cells across every GPU machine connected to your Sharedots room.
            </p>
          </div>

          <MermaidDiagram
            caption="End-to-End Pipeline Flow"
            chart={WORKSPACE_PIPELINE_MERMAID}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-extrabold text-[#101828]">
                <Layers className="h-4 w-4 text-[#153026]" />
                <span>Data-Parallel Training (FedAvg)</span>
              </div>
              <p className="text-xs leading-relaxed text-[#475467]">
                Each connected GPU receives a distinct dataset shard (<code className="font-mono text-[#101828]">Shard 0</code> on Peer A, <code className="font-mono text-[#101828]">Shard 1</code> on Peer B), trains locally via PyTorch CUDA/Metal/NumPy, and the Coordinator averages weights into a single <code className="font-mono text-[#101828]">merged_model.json</code>.
              </p>
            </div>

            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-extrabold text-[#101828]">
                <Database className="h-4 w-4 text-[#153026]" />
                <span>Kaggle API &amp; Colab Cell Bridge</span>
              </div>
              <p className="text-xs leading-relaxed text-[#475467]">
                Import <code className="font-mono text-[#101828]">.ipynb</code> notebooks directly, write <code className="font-mono text-[#101828]">!pip install</code> or <code className="font-mono text-[#101828]">!kaggle datasets download</code> magic commands, and view live loss curves cleanly inside the browser.
              </p>
            </div>
          </div>
        </section>

        {/* Step 1: Connect Mesh GPUs */}
        <section id="ws-guide-gpus" className="scroll-mt-4 space-y-3 border-t border-[#E2E8F0] pt-7">
          <SectionAnchorHeading
            id="ws-guide-gpus"
            nav="workspace-guide"
            shareTitle="1. Connect One or More Mesh GPU Workers"
            icon={
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#153026] text-[11px] font-black text-[#B9F046]">
                1
              </span>
            }
          >
            Connect One or More Mesh GPU Workers
          </SectionAnchorHeading>
          <p className="text-xs leading-relaxed text-[#475467]">
            Start a worker daemon with <code className="font-mono font-semibold text-[#101828]">--gpu</code> on each laptop or desktop you want to train on (or launch <strong>Sharedots Desktop</strong> and toggle <strong>GPU Acceleration</strong> on). Once connected, the top-right status pill in <strong>Notebook IDE</strong> updates automatically (e.g. <code className="font-mono text-emerald-700 font-bold">2 GPUs · 12.0 GB VRAM</code>).
          </p>
          <MacTerminalBlock
            title="PowerShell / Terminal — Connect Machine 1 (GPU #1)"
            code={gpuWorker1Cmd}
          />
          <MacTerminalBlock
            title="PowerShell / Terminal — Connect Machine 2 (GPU #2)"
            code={gpuWorker2Cmd}
          />
        </section>

        {/* Step 2: Connect Kaggle API */}
        <section id="ws-guide-kaggle" className="scroll-mt-4 space-y-3 border-t border-[#E2E8F0] pt-7">
          <SectionAnchorHeading
            id="ws-guide-kaggle"
            nav="workspace-guide"
            shareTitle="2. Connect Kaggle & Load Any Dataset"
            icon={
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#153026] text-[11px] font-black text-[#B9F046]">
                2
              </span>
            }
          >
            Connect Kaggle &amp; Load Any Dataset
          </SectionAnchorHeading>
          <ol className="list-decimal pl-5 space-y-2 text-xs leading-relaxed text-[#334155]">
            <li>
              Sign in at <strong>kaggle.com → Settings → API</strong> and click <strong>Create New Token</strong> to download your <code className="font-mono font-semibold text-[#101828]">kaggle.json</code> file.
            </li>
            <li>
              Open <strong>ML Workspace → Notebook IDE</strong> and click <strong>Kaggle API</strong> in the top bar (or the database icon on the left strip).
            </li>
            <li>
              Click <strong>kaggle.json</strong> to auto-fill your Username &amp; Key (kept only in browser session memory; never saved to disk or repo), enter any dataset slug such as <code className="font-mono text-[#101828]">uciml/pima-indians-diabetes-database</code>, and click <strong>Insert Cell</strong>.
            </li>
            <li>
              <em>Optional alternative:</em> Under <strong>Local CSV Stage</strong> in the same panel, upload a <code className="font-mono text-[#101828]">.csv</code> directly once — the Coordinator caches and mirrors it into every worker&apos;s <code className="font-mono text-[#101828]">SHAREDOTS_INPUT_DIR</code> automatically.
            </li>
          </ol>
        </section>

        {/* Step 3: Colab Syntax & Helpers */}
        <section id="ws-guide-notebook" className="scroll-mt-4 space-y-3 border-t border-[#E2E8F0] pt-7">
          <SectionAnchorHeading
            id="ws-guide-notebook"
            nav="workspace-guide"
            shareTitle="3. Colab Commands, Built-in Mesh Helpers & Distribution Modes"
            icon={
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#153026] text-[11px] font-black text-[#B9F046]">
                3
              </span>
            }
          >
            Colab Commands, Built-in Mesh Helpers &amp; Distribution Modes
          </SectionAnchorHeading>
          <p className="text-xs leading-relaxed text-[#475467]">
            You can upload any existing <code className="font-mono text-[#101828]">.ipynb</code> notebook via <strong>Import</strong> or write Python directly. Every cell automatically receives these mesh helpers and runtime variables:
          </p>

          <div className="overflow-x-auto rounded-xl border border-[#E2E8F0]">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#101828] font-bold">
                <tr>
                  <th className="px-3.5 py-2">Variable / Function</th>
                  <th className="px-3.5 py-2">What It Does</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-[#475467]">
                <tr>
                  <td className="px-3.5 py-2 font-mono text-[#153026] font-semibold">SHAREDOTS_SHARD / SHAREDOTS_WORLD_SIZE</td>
                  <td className="px-3.5 py-2">Worker rank (<code className="font-mono">0..N-1</code>) and total shard count for splitting dataset batches across GPUs.</td>
                </tr>
                <tr>
                  <td className="px-3.5 py-2 font-mono text-[#153026] font-semibold">sd_detect_device()</td>
                  <td className="px-3.5 py-2">Returns <code className="font-mono">(&quot;cuda&quot;|&quot;mps&quot;|&quot;cpu&quot;, label)</code> honoring your host GPU hardware toggle.</td>
                </tr>
                <tr>
                  <td className="px-3.5 py-2 font-mono text-[#153026] font-semibold">sd_log_metric(epoch, loss, accuracy)</td>
                  <td className="px-3.5 py-2">Streams real-time points to the inline <strong>Live Mesh Training Curve</strong> SVG chart.</td>
                </tr>
                <tr>
                  <td className="px-3.5 py-2 font-mono text-[#153026] font-semibold">sd_export_model(weights, metrics, samples)</td>
                  <td className="px-3.5 py-2">Saves shard checkpoints for Coordinator FedAvg merging and browser model testing.</td>
                </tr>
              </tbody>
            </table>
          </div>

          <MacTerminalBlock title="Example Workspace Notebook Cell" code={colabCellExample} />
        </section>

        {/* Step 4: Export & Test */}
        <section id="ws-guide-export" className="scroll-mt-4 space-y-3 border-t border-[#E2E8F0] pt-7">
          <SectionAnchorHeading
            id="ws-guide-export"
            nav="workspace-guide"
            shareTitle="4. Run Training, Export Model & Test Predictions"
            icon={
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#153026] text-[11px] font-black text-[#B9F046]">
                4
              </span>
            }
          >
            Run Training, Export Model &amp; Test Predictions
          </SectionAnchorHeading>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
            <div className="rounded-lg border border-[#E2E8F0] p-3.5 space-y-1">
              <div className="flex items-center gap-1.5 font-extrabold text-[#101828]">
                <Cpu className="h-3.5 w-3.5 text-[#153026]" />
                <span>Set Shards = GPUs</span>
              </div>
              <p className="text-[#475467]">
                Choose <strong>Data-Parallel (FedAvg)</strong> + <strong>Pool All GPUs</strong>, set <strong>Shards</strong> to match your connected machines (e.g. <code className="font-mono">2</code>), and click <strong>Run All</strong>.
              </p>
            </div>
            <div className="rounded-lg border border-[#E2E8F0] p-3.5 space-y-1">
              <div className="flex items-center gap-1.5 font-extrabold text-[#101828]">
                <Download className="h-3.5 w-3.5 text-[#153026]" />
                <span>Export Artifacts</span>
              </div>
              <p className="text-[#475467]">
                When all shards finish, the Coordinator merges checkpoints into <code className="font-mono">merged_model.json</code> — click <strong>Export Weights (.json)</strong> or <strong>Export Python Runner (.py)</strong>.
              </p>
            </div>
            <div className="rounded-lg border border-[#E2E8F0] p-3.5 space-y-1">
              <div className="flex items-center gap-1.5 font-extrabold text-[#101828]">
                <FlaskConical className="h-3.5 w-3.5 text-[#153026]" />
                <span>Test Live Inference</span>
              </div>
              <p className="text-[#475467]">
                Enter any comma-separated test feature vector (or click <strong>Random Sample</strong>), then click <strong>Test Exported Model</strong> or <strong>Verify on Mesh GPU</strong>.
              </p>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="ws-guide-faq" className="scroll-mt-4 space-y-3 border-t border-[#E2E8F0] pt-7">
          <SectionAnchorHeading
            id="ws-guide-faq"
            nav="workspace-guide"
            shareTitle="Practical Notes & Troubleshooting"
            icon={<BookOpen className="h-4 w-4 text-[#153026]" />}
          >
            Practical Notes &amp; Troubleshooting
          </SectionAnchorHeading>
          <FaqAccordion items={WORKSPACE_GUIDE_FAQS} />
        </section>
      </div>
    </div>
  );
}
