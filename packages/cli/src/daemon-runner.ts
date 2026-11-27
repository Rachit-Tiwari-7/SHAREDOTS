import { spawn } from "node:child_process";
import {
  closeSync,
  existsSync,
  openSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  getSharedotsHome,
  resolveDaemonBinary as resolveSharedDaemonBinary,
  resolveNodeWorkerScript as resolveSharedNodeWorkerScript,
} from "@sharedots/presets";

const __dirname = dirname(fileURLToPath(import.meta.url));

export interface LocalWorkerConfig {
  coordinator: string;
  roomId: string;
  token: string;
  joinedAt: string;
}

export function getHomeDir(): string {
  return getSharedotsHome();
}

export function configPath(): string {
  return join(getHomeDir(), "worker-config.json");
}

export function pidPath(): string {
  return join(getHomeDir(), "worker.pid");
}

export function logPath(): string {
  return join(getHomeDir(), "worker.log");
}

export function readConfig(): LocalWorkerConfig | null {
  const p = configPath();
  if (!existsSync(p)) return null;
  try {
    return JSON.parse(readFileSync(p, "utf8")) as LocalWorkerConfig;
  } catch {
    return null;
  }
}

export function writeConfig(cfg: LocalWorkerConfig): void {
  writeFileSync(configPath(), `${JSON.stringify(cfg, null, 2)}\n`, "utf8");
}

export function resolveDaemonBinary(): string | null {
  return resolveSharedDaemonBinary(__dirname);
}

export function resolveNodeWorkerScript(): string | null {
  return resolveSharedNodeWorkerScript(__dirname);
}

export function isProcessRunning(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

export interface StartDaemonOptions {
  coordinator: string;
  roomId: string;
  token: string;
  cpuLimit?: string | number;
  memoryLimit?: string | number;
  gpu?: boolean;
  foreground?: boolean;
}

export function startDaemonProcess(options: StartDaemonOptions): { pid?: number; foreground: boolean } {
  const prev = stopDaemonProcess();
  if (prev.stopped && prev.pid) {
    console.log(`Stopped previous worker daemon (PID ${prev.pid}) before restarting.`);
  }

  const nativeBin = resolveDaemonBinary();
  const nodeWorker = resolveNodeWorkerScript();
  const home = getHomeDir();

  const useNodeWorker = !nativeBin;
  const bin = useNodeWorker ? process.execPath : nativeBin;
  const initialArgs = useNodeWorker && nodeWorker ? [nodeWorker] : [];

  const args = [
    ...initialArgs,
    "--coordinator",
    options.coordinator,
    "--room-id",
    options.roomId,
    "--token",
    options.token,
    "--state-dir",
    join(home, "state"),
    "--work-dir",
    join(home, "work"),
  ];

  if (options.cpuLimit !== undefined) {
    args.push("--cpu-limit", String(options.cpuLimit));
  }
  if (options.memoryLimit !== undefined) {
    args.push("--memory-limit", String(options.memoryLimit));
  }
  if (options.gpu === true) {
    args.push("--gpu");
  }

  if (options.foreground === true) {
    const child = spawn(bin, args, { stdio: "inherit" });
    child.on("exit", (code) => process.exit(code ?? 0));
    return { pid: child.pid, foreground: true };
  }

  const logFd = openSync(logPath(), "a");
  const child = spawn(bin, args, {
    detached: true,
    stdio: ["ignore", logFd, logFd],
  });
  child.on("error", (err) => {
    console.error(`Failed to spawn daemon process (${bin}): ${err.message}`);
  });
  child.unref();
  closeSync(logFd);

  if (child.pid) {
    writeFileSync(pidPath(), String(child.pid), "utf8");
  }
  return { pid: child.pid, foreground: false };
}

export function stopDaemonProcess(): { stopped: boolean; pid?: number } {
  const pPath = pidPath();
  if (!existsSync(pPath)) {
    return { stopped: false };
  }
  try {
    const pid = Number.parseInt(readFileSync(pPath, "utf8").trim(), 10);
    if (Number.isFinite(pid) && isProcessRunning(pid)) {
      try {
        process.kill(pid, "SIGTERM");
      } catch {
        // ignore
      }
      rmSync(pPath, { force: true });
      return { stopped: true, pid };
    }
  } catch {
    // ignore
  }
  rmSync(pPath, { force: true });
  return { stopped: false };
}
