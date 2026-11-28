export type PkgManager = "pnpm" | "npm" | "yarn" | "bun";
export type OsShell = "powershell" | "bash";
export type SdkTab = "python" | "typescript";

export const PKG_MANAGERS: PkgManager[] = ["pnpm", "npm", "yarn", "bun"];

export const CLI_DLX_COMMANDS: Record<PkgManager, string> = {
  pnpm: "pnpm dlx @sharedots/cli up",
  npm: "npx @sharedots/cli up",
  yarn: "yarn dlx @sharedots/cli up",
  bun: "bunx @sharedots/cli up",
};

export const CLI_GLOBAL_COMMANDS: Record<PkgManager, string> = {
  pnpm: "pnpm add -g @sharedots/cli",
  npm: "npm install -g @sharedots/cli",
  yarn: "yarn global add @sharedots/cli",
  bun: "bun add -g @sharedots/cli",
};

export const CLI_COMMANDS = [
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

export const TUI_SHORTCUTS = [
  { key: "1 - 5", action: "Switch Onboarding, Daemon, Fleet, Job Studio & Logs" },
  { key: "F1-F5 / Alt+1-5", action: "Switch tabs safely even while typing inside an input field" },
  { key: "Tab / Shift+Tab", action: "Cycle forward or backward across views and form fields" },
  { key: "r", action: "Trigger instant peer & telemetry refresh" },
  { key: "w", action: "Open Web Dashboard bridge in browser with active room & secret" },
  { key: "/ & Space", action: "In Logs tab: focus regex search (/) or pause/resume stream (Space)" },
  { key: "?", action: "Toggle TUI keyboard help overlay" },
  { key: "q / Ctrl+C", action: "Open Exit Dialog ([d] Detach background worker or [s] Stop & exit)" },
];

export const JUMP_SECTIONS = [
  { id: "help-architecture", label: "How It Works" },
  { id: "help-requirements", label: "Requirements" },
  { id: "help-use-cli", label: "Use the CLI" },
  { id: "help-one-click", label: "1-Click Onboarding" },
  { id: "help-step-by-step", label: "Step-by-Step Setup" },
  { id: "help-ml-workspace", label: "ML Workspace & Kaggle" },
  { id: "help-sdks", label: "SDKs" },
  { id: "help-local-dev", label: "Local Monorepo" },
  { id: "help-reference", label: "CLI & TUI Reference" },
  { id: "help-troubleshooting", label: "Alerts & FAQ" },
];
