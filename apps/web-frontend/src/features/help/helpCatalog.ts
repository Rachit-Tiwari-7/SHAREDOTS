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
  { cmd: "sharedots join <CODE>", desc: "Join a cluster room using an sd_join_ token or URL" },
  { cmd: "sharedots worker start --cpu-limit 50", desc: "Start background worker daemon with CPU cap" },
  { cmd: "sharedots worker status | logs | stop", desc: "Inspect worker metrics, tail logs, or stop daemon" },
  { cmd: "sharedots tui", desc: "Launch the interactive Ink v5 Terminal Dashboard" },
  { cmd: "sharedots run script.py --partitions 4", desc: "Partition and execute a Python script across workers" },
  { cmd: "sharedots bench", desc: "Run distributed matrix compute benchmarks" },
];

export const TUI_SHORTCUTS = [
  { key: "1 - 5", action: "Switch Onboarding, Cluster, Tuner, Job Studio & Logs" },
  { key: "Tab", action: "Cycle forward / backward (Shift+Tab) across views" },
  { key: "r", action: "Trigger instant peer & metric refresh" },
  { key: "w", action: "Open Web Dashboard bridge in default browser" },
  { key: "?", action: "Toggle TUI keyboard help overlay" },
  { key: "q", action: "Detach daemon cleanly or stop worker & exit" },
];

export const JUMP_SECTIONS = [
  { id: "help-requirements", label: "Requirements" },
  { id: "help-use-cli", label: "Use the CLI" },
  { id: "help-one-click", label: "1-Click Onboarding" },
  { id: "help-step-by-step", label: "Step-by-Step Setup" },
  { id: "help-sdks", label: "SDKs" },
  { id: "help-local-dev", label: "Local TUI Testing" },
  { id: "help-reference", label: "CLI & TUI Reference" },
];
