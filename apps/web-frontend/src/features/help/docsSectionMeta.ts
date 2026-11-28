export type DocsNavKind = "help" | "workspace-guide";

export interface DocsSectionSeoEntry {
  id: string;
  nav: DocsNavKind;
  title: string;
  description: string;
}

export const DOCS_SECTION_ENTRIES: readonly DocsSectionSeoEntry[] = [
  // Help & Reference (?nav=help)
  {
    id: "help-architecture",
    nav: "help",
    title: "How Sharedots Mesh Works",
    description:
      "Learn how Sharedots splits compute workloads into verifiable shards across Coordinator, Rust Worker Daemon, Web Control Plane, and Auth services.",
  },
  {
    id: "help-architecture-coordinator",
    nav: "help",
    title: "Coordinator Control Plane (Port 4000)",
    description:
      "Work-stealing micro-chunking scheduler, HMAC-SHA256 room signature verification, and automatic failover watchdog.",
  },
  {
    id: "help-architecture-worker",
    nav: "help",
    title: "Worker Daemon & Sandbox (sharedots-daemon)",
    description:
      "Connect CPU and GPU nodes over WebSocket with --cpu-limit and --memory-limit isolation across Wasmtime WASI, Python, and containers.",
  },
  {
    id: "help-architecture-dashboard",
    nav: "help",
    title: "Web Dashboard & Live Logs (Port 3000)",
    description:
      "Real-time GPU/RAM/Wi-Fi telemetry, host process inspector, DAG topology, benchmarks, and unified console logs.",
  },
  {
    id: "help-architecture-auth",
    nav: "help",
    title: "Auth, 2FA & Saved Rooms (Port 8000)",
    description:
      "JWT operator sessions, TOTP Multi-Factor Authentication, recovery backup codes, and saved compute room bookmarks.",
  },
  {
    id: "help-ml-workspace",
    nav: "help",
    title: "ML Workspace (Colab Mesh) & Kaggle Datasets",
    description:
      "Run Google Colab .ipynb notebooks, !pip installs, and !kaggle datasets simultaneously across connected mesh GPUs with FedAvg merging.",
  },
  {
    id: "help-requirements",
    nav: "help",
    title: "Sharedots System Requirements",
    description:
      "Required Node.js 20+, Python 3.9+ (numpy & cloudpickle), and optional Rust toolchain prerequisites for Sharedots.",
  },
  {
    id: "help-use-cli",
    nav: "help",
    title: "Use the Sharedots CLI",
    description:
      "Run pnpm dlx, npx, yarn dlx, or bunx @sharedots/cli up to host or join a distributed compute room with zero global install.",
  },
  {
    id: "help-one-click",
    nav: "help",
    title: "1-Click Worker Onboarding",
    description:
      "Two-line PowerShell and Bash setup commands to configure ~/.sharedots/worker-config.json and start a worker node.",
  },
  {
    id: "help-step-by-step",
    nav: "help",
    title: "Set Up Sharedots Step by Step",
    description:
      "5-step walkthrough to install the Sharedots CLI, create an isolated room, connect a worker node, launch Ink TUI, and run a distributed workload.",
  },
  {
    id: "help-step-1-cli",
    nav: "help",
    title: "Step 1: Install the Sharedots CLI",
    description: "Install @sharedots/cli globally with pnpm, npm, yarn, or bun.",
  },
  {
    id: "help-step-2-room",
    nav: "help",
    title: "Step 2: Create an Isolated Compute Room",
    description: "Run sharedots room create to generate a room ID, secret token, and sd_join invite link.",
  },
  {
    id: "help-step-3-worker",
    nav: "help",
    title: "Step 3: Join & Start Your Worker Node",
    description: "Connect your node to a compute room with CPU and RAM guardrails.",
  },
  {
    id: "help-step-4-tui",
    nav: "help",
    title: "Step 4: Launch the Terminal UI (Ink TUI)",
    description: "Monitor mesh peers, tune CPU/RAM limits, and launch preset jobs from sharedots tui.",
  },
  {
    id: "help-step-5-workload",
    nav: "help",
    title: "Step 5: Run Your First Distributed Workload",
    description: "Partition Python scripts or run the distributed 2048x2048 matrix benchmark.",
  },
  {
    id: "help-sdks",
    nav: "help",
    title: "Python (@remote) & TypeScript SDKs",
    description:
      "Execute distributed functions from code using @client.remote in Python or Sharedots rooms in TypeScript/Node.js.",
  },
  {
    id: "help-local-dev",
    nav: "help",
    title: "Local Monorepo & TUI Testing",
    description: "Run the local Coordinator and Ink TUI directly from your Sharedots monorepo checkout.",
  },
  {
    id: "help-reference",
    nav: "help",
    title: "CLI Commands Reference",
    description:
      "Complete subcommand reference for sharedots up, room create, join, worker, tui, dashboard, run, job, and bench.",
  },
  {
    id: "help-tui-shortcuts",
    nav: "help",
    title: "Ink TUI Keyboard Shortcuts",
    description: "Quick keyboard navigation reference (1-5, F1-F5, w dashboard bridge, r refresh, / log search, q exit).",
  },
  {
    id: "help-troubleshooting",
    nav: "help",
    title: "Notifications vs Live Logs & Troubleshooting FAQ",
    description:
      "Answers for separating high-signal alerts from console logs, daemon backoff loops, and HMAC-SHA256 room tokens.",
  },

  // Workspace Guide (?nav=workspace-guide)
  {
    id: "ws-guide-overview",
    nav: "workspace-guide",
    title: "How Sharedots Colab Mesh Works",
    description:
      "Execute Google Colab notebooks, Kaggle datasets, and data-parallel FedAvg training across every connected GPU in your Sharedots room.",
  },
  {
    id: "ws-guide-gpus",
    nav: "workspace-guide",
    title: "1. Connect Mesh GPU Workers",
    description:
      "Start sharedots-daemon --gpu or toggle GPU Acceleration in Sharedots Desktop to pool real-time VRAM in Notebook IDE.",
  },
  {
    id: "ws-guide-kaggle",
    nav: "workspace-guide",
    title: "2. Connect Kaggle API & Datasets",
    description:
      "Load kaggle.json credentials in session memory, insert !kaggle download cells, or replicate a Local CSV Stage across all workers.",
  },
  {
    id: "ws-guide-notebook",
    nav: "workspace-guide",
    title: "3. Colab Magic, Mesh Helpers & Distribution Modes",
    description:
      "Use SHAREDOTS_SHARD, SHAREDOTS_WORLD_SIZE, sd_detect_device(), sd_log_metric(), and sd_export_model() inside imported .ipynb cells.",
  },
  {
    id: "ws-guide-export",
    nav: "workspace-guide",
    title: "4. Run Training, Export Model & Test Predictions",
    description:
      "Run multi-GPU FedAvg training, export merged_model.json or standalone .py runners, and test live inference right in your browser.",
  },
  {
    id: "ws-guide-faq",
    nav: "workspace-guide",
    title: "ML Workspace Practical Notes & Troubleshooting",
    description:
      "Details on PyTorch CUDA/MPS vs NumPy fallback, Kaggle competition rules, and custom CSV dataset schemas.",
  },
];

export const DOCS_SECTION_MAP: Record<string, DocsSectionSeoEntry> = Object.fromEntries(
  DOCS_SECTION_ENTRIES.map((entry) => [entry.id, entry]),
);

/** Builds the canonical, crawler-readable, WhatsApp-shareable URL path for a Help or Guide section. */
export function buildSectionSharePath(nav: DocsNavKind, sectionId?: string): string {
  const params = new URLSearchParams();
  params.set("nav", nav);
  if (sectionId) {
    params.set("section", sectionId);
    return `/dashboard?${params.toString()}#${encodeURIComponent(sectionId)}`;
  }
  return `/dashboard?${params.toString()}`;
}

export function buildWhatsAppShareUrl(shareUrl: string, title: string): string {
  return `https://wa.me/?text=${encodeURIComponent(`${title}\n${shareUrl}`)}`;
}

/** Resolves SSR SEO metadata & canonical path when sharing or indexing Help / Workspace Guide links. */
export function resolveDocsSeoMetadata(
  navParam?: string | null,
  sectionParam?: string | null,
): {
  isPublicDocs: boolean;
  nav: DocsNavKind | null;
  section: DocsSectionSeoEntry | null;
  title: string;
  description: string;
  canonicalPath: string;
} {
  const sectionEntry = sectionParam ? DOCS_SECTION_MAP[sectionParam] ?? null : null;
  const effectiveNav: DocsNavKind | null =
    sectionEntry?.nav ??
    (navParam === "help" || navParam === "workspace-guide" ? navParam : null);

  if (sectionEntry) {
    return {
      isPublicDocs: true,
      nav: sectionEntry.nav,
      section: sectionEntry,
      title: `${sectionEntry.title} | Sharedots Docs`,
      description: sectionEntry.description,
      canonicalPath: `/dashboard?nav=${sectionEntry.nav}&section=${encodeURIComponent(sectionEntry.id)}`,
    };
  }

  if (effectiveNav === "workspace-guide") {
    return {
      isPublicDocs: true,
      nav: "workspace-guide",
      section: null,
      title: "ML Workspace & Kaggle Guide | Sharedots Docs",
      description:
        "Step-by-step guide to running Google Colab notebooks, pulling Kaggle datasets, and pooling mesh GPUs for FedAvg ML training.",
      canonicalPath: "/dashboard?nav=workspace-guide",
    };
  }

  if (effectiveNav === "help") {
    return {
      isPublicDocs: true,
      nav: "help",
      section: null,
      title: "Help & Reference — CLI, SDK & Mesh Docs | Sharedots",
      description:
        "Complete documentation for Sharedots architecture, ML Workspace, 1-click worker onboarding, CLI commands, Python/TypeScript SDKs, and TUI shortcuts.",
      canonicalPath: "/dashboard?nav=help",
    };
  }

  return {
    isPublicDocs: false,
    nav: null,
    section: null,
    title: "Control Plane Dashboard",
    description:
      "Monitor distributed compute mesh rooms, GPU/RAM/Wi-Fi telemetry, live node logs, and Remote-Dots connections.",
    canonicalPath: "/dashboard",
  };
}
