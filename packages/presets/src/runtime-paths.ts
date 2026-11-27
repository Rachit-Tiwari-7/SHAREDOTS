import { existsSync, mkdirSync } from "node:fs";
import os from "node:os";
import path from "node:path";

/** Returns the Sharedots user home directory (~/.sharedots or SHAREDOTS_HOME). */
export function getSharedotsHome(): string {
  const dir = process.env.SHAREDOTS_HOME
    ? path.resolve(process.env.SHAREDOTS_HOME)
    : path.join(os.homedir(), ".sharedots");
  mkdirSync(dir, { recursive: true });
  return dir;
}

/** Walks up from startDir to locate the monorepo root (pnpm-workspace.yaml / Cargo.toml). */
export function findMonorepoRoot(startDir: string): string | null {
  let cur = path.resolve(startDir);
  for (let i = 0; i < 8; i++) {
    if (
      existsSync(path.join(cur, "pnpm-workspace.yaml")) ||
      existsSync(path.join(cur, "Cargo.toml"))
    ) {
      return cur;
    }
    const parent = path.dirname(cur);
    if (parent === cur) break;
    cur = parent;
  }
  return null;
}

/** Locates the native Rust sharedots-daemon binary across packaged, home, and cargo target paths. */
export function resolveDaemonBinary(callerDir?: string): string | null {
  if (process.env.SHAREDOTS_DAEMON_BIN && existsSync(process.env.SHAREDOTS_DAEMON_BIN)) {
    return path.resolve(process.env.SHAREDOTS_DAEMON_BIN);
  }

  const exe = process.platform === "win32" ? "sharedots-daemon.exe" : "sharedots-daemon";
  const home = getSharedotsHome();
  const appDataNpm = process.env.APPDATA ? path.join(process.env.APPDATA, "npm", exe) : null;
  const repoRoot =
    (callerDir ? findMonorepoRoot(callerDir) : null) ?? findMonorepoRoot(process.cwd());

  const candidates = [
    ...(callerDir
      ? [path.join(callerDir, "..", "bin", exe), path.join(callerDir, "bin", exe)]
      : []),
    path.join(home, "bin", exe),
    ...(appDataNpm ? [appDataNpm] : []),
    ...(repoRoot
      ? [
          path.join(repoRoot, "packages", "cli", "bin", exe),
          path.join(repoRoot, "target", "release", exe),
          path.join(repoRoot, "target", "debug", exe),
        ]
      : []),
    path.join(process.cwd(), "packages", "cli", "bin", exe),
    path.join(process.cwd(), "target", "release", exe),
    path.join(process.cwd(), "target", "debug", exe),
  ];

  for (const cand of candidates) {
    if (existsSync(cand)) return path.resolve(cand);
  }
  return null;
}

/** Locates the fallback Node.js worker script when the native daemon binary is unavailable. */
export function resolveNodeWorkerScript(callerDir?: string): string | null {
  const repoRoot =
    (callerDir ? findMonorepoRoot(callerDir) : null) ?? findMonorepoRoot(process.cwd());

  const candidates = [
    ...(callerDir
      ? [
          path.join(callerDir, "node-worker.js"),
          path.join(callerDir, "..", "dist", "node-worker.js"),
          path.join(callerDir, "node-worker.ts"),
          path.join(callerDir, "..", "src", "node-worker.ts"),
        ]
      : []),
    ...(repoRoot
      ? [
          path.join(repoRoot, "packages", "cli", "dist", "node-worker.js"),
          path.join(repoRoot, "packages", "cli", "src", "node-worker.ts"),
        ]
      : []),
    path.join(process.cwd(), "packages", "cli", "dist", "node-worker.js"),
    path.join(process.cwd(), "packages", "cli", "src", "node-worker.ts"),
  ];

  for (const cand of candidates) {
    if (existsSync(cand)) return path.resolve(cand);
  }
  return null;
}
