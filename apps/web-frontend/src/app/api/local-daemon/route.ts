import { spawn, spawnSync } from "node:child_process";
import {
  closeSync,
  existsSync,
  mkdirSync,
  openSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

interface LocalWorkerConfig {
  coordinator: string;
  roomId: string;
  token: string;
  joinedAt: string;
}

function getSharedotsHome(): string {
  const dir = process.env.SHAREDOTS_HOME
    ? path.resolve(process.env.SHAREDOTS_HOME)
    : path.join(os.homedir(), ".sharedots");
  mkdirSync(dir, { recursive: true });
  return dir;
}

function isHostedEnvironment(req: NextRequest): boolean {
  if (
    process.env.VERCEL === "1" ||
    process.env.VERCEL === "true" ||
    Boolean(process.env.RENDER) ||
    Boolean(process.env.RAILWAY_ENVIRONMENT)
  ) {
    return true;
  }
  const hostHeader = (req.headers.get("host") || req.nextUrl.hostname || "").toLowerCase();
  const hostname = hostHeader.startsWith("[")
    ? hostHeader.slice(0, hostHeader.indexOf("]") + 1)
    : hostHeader.split(":")[0] || "";
  return hostname !== "" && !["localhost", "127.0.0.1", "::1", "[::1]"].includes(hostname);
}

function isProcessRunning(pid: number): boolean {
  if (!Number.isFinite(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

function readLocalConfig(home: string): LocalWorkerConfig | null {
  const cfgPath = path.join(home, "worker-config.json");
  if (!existsSync(cfgPath)) return null;
  try {
    return JSON.parse(readFileSync(cfgPath, "utf8")) as LocalWorkerConfig;
  } catch {
    return null;
  }
}

function readRunningPid(home: string): number | null {
  const pidFile = path.join(home, "worker.pid");
  if (!existsSync(pidFile)) return null;
  const pid = Number.parseInt(readFileSync(pidFile, "utf8").trim(), 10);
  if (!Number.isFinite(pid) || pid <= 0) return null;
  return isProcessRunning(pid) ? pid : null;
}

function stopExistingPid(home: string): void {
  const pidFile = path.join(home, "worker.pid");
  if (!existsSync(pidFile)) return;
  const pid = Number.parseInt(readFileSync(pidFile, "utf8").trim(), 10);
  if (Number.isFinite(pid) && pid > 0 && isProcessRunning(pid)) {
    try {
      process.kill(pid, "SIGTERM");
    } catch {
      // ignore stale/permission errors
    }
  }
  try {
    rmSync(pidFile, { force: true });
  } catch {
    // ignore cleanup error
  }
}

function findCommandInPath(cmd: string): string | null {
  const probe = process.platform === "win32" ? "where" : "which";
  try {
    const res = spawnSync(probe, [cmd], { encoding: "utf8", timeout: 1500 });
    if (res.status === 0 && res.stdout) {
      const firstLine = res.stdout
        .split(/\r?\n/)
        .map((line) => line.trim())
        .find(Boolean);
      if (firstLine && existsSync(firstLine)) {
        return firstLine;
      }
    }
  } catch {
    // ignore lookup error
  }
  return null;
}

function resolveDaemonCommand(home: string): { bin: string; prefixArgs: string[]; kind: string } | null {
  if (process.env.SHAREDOTS_DAEMON_BIN && existsSync(process.env.SHAREDOTS_DAEMON_BIN)) {
    return {
      bin: path.resolve(process.env.SHAREDOTS_DAEMON_BIN),
      prefixArgs: [],
      kind: "native-env",
    };
  }

  const exe = process.platform === "win32" ? "sharedots-daemon.exe" : "sharedots-daemon";
  const candidates: Array<{ path: string; kind: string }> = [
    { path: path.join(home, "bin", exe), kind: "native-home" },
  ];

  let cur = process.cwd();
  for (let i = 0; i < 4; i++) {
    candidates.push(
      { path: path.join(cur, "target", "release", exe), kind: "native-release" },
      { path: path.join(cur, "target", "debug", exe), kind: "native-debug" },
      { path: path.join(cur, "packages", "cli", "bin", exe), kind: "native-cli" },
    );
    const parent = path.dirname(cur);
    if (parent === cur) break;
    cur = parent;
  }

  for (const cand of candidates) {
    if (existsSync(cand.path)) {
      return { bin: path.resolve(cand.path), prefixArgs: [], kind: cand.kind };
    }
  }

  const pathDaemon = findCommandInPath(exe);
  if (pathDaemon) {
    return { bin: pathDaemon, prefixArgs: [], kind: "native-path" };
  }

  // Fallback to packaged node-worker script when native Rust daemon isn't built locally
  cur = process.cwd();
  for (let i = 0; i < 4; i++) {
    const nodeWorker = path.join(cur, "packages", "cli", "dist", "node-worker.js");
    if (existsSync(nodeWorker)) {
      return { bin: process.execPath, prefixArgs: [nodeWorker], kind: "node-worker" };
    }
    const parent = path.dirname(cur);
    if (parent === cur) break;
    cur = parent;
  }

  return null;
}

function readLogTail(logFile: string, maxLines = 8): string | undefined {
  if (!existsSync(logFile)) return undefined;
  try {
    const content = readFileSync(logFile, "utf8");
    const lines = content
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    return lines.slice(-maxLines).join("\n") || undefined;
  } catch {
    return undefined;
  }
}

export async function GET(req: NextRequest) {
  if (isHostedEnvironment(req)) {
    return NextResponse.json({
      canControlLocalDaemon: false,
      hosted: true,
      running: false,
      pid: null,
      config: null,
      reason: "Hosted dashboard runs remotely and cannot inspect local OS processes directly.",
    });
  }

  const home = getSharedotsHome();
  const pid = readRunningPid(home);
  const config = readLocalConfig(home);
  const resolved = resolveDaemonCommand(home);

  return NextResponse.json({
    canControlLocalDaemon: true,
    hosted: false,
    running: pid !== null,
    pid,
    config,
    binaryAvailable: resolved !== null,
    binaryKind: resolved?.kind ?? null,
  });
}

export async function POST(req: NextRequest) {
  let body: { coordinatorUrl?: string; roomId?: string; token?: string };
  try {
    body = (await req.json()) as { coordinatorUrl?: string; roomId?: string; token?: string };
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const coordinatorUrl = (body.coordinatorUrl || "").trim().replace(/\/+$/, "");
  const roomId = (body.roomId || "").trim();
  const token = (body.token || "").trim();

  if (!coordinatorUrl || !roomId || !token) {
    return NextResponse.json(
      { error: "coordinatorUrl, roomId, and token are required" },
      { status: 400 },
    );
  }

  if (isHostedEnvironment(req)) {
    return NextResponse.json({
      canControlLocalDaemon: false,
      hosted: true,
      started: false,
      running: false,
      reason:
        "Hosted dashboard cannot spawn background processes on your machine automatically. Run the join command in your terminal to start your local daemon.",
    });
  }

  try {
    const home = getSharedotsHome();
    mkdirSync(path.join(home, "state"), { recursive: true });
    mkdirSync(path.join(home, "work"), { recursive: true });

    writeFileSync(
      path.join(home, "worker-config.json"),
      `${JSON.stringify(
        {
          coordinator: coordinatorUrl,
          roomId,
          token,
          joinedAt: new Date().toISOString(),
        },
        null,
        2,
      )}\n`,
      "utf8",
    );

    const resolved = resolveDaemonCommand(home);
    if (!resolved) {
      return NextResponse.json({
        canControlLocalDaemon: true,
        hosted: false,
        started: false,
        running: false,
        reason:
          "No local sharedots-daemon binary or built worker script was found on this machine. Run the join command below to download/launch via npx.",
      });
    }

    stopExistingPid(home);

    const logFile = path.join(home, "worker.log");
    const logFd = openSync(logFile, "a");
    let spawnErrorMessage: string | null = null;

    const child = spawn(
      resolved.bin,
      [
        ...resolved.prefixArgs,
        "--coordinator",
        coordinatorUrl,
        "--room-id",
        roomId,
        "--token",
        token,
        "--state-dir",
        path.join(home, "state"),
        "--work-dir",
        path.join(home, "work"),
      ],
      {
        detached: true,
        stdio: ["ignore", logFd, logFd],
      },
    );

    child.on("error", (err) => {
      spawnErrorMessage = err.message;
    });
    child.unref();
    closeSync(logFd);

    if (child.pid) {
      writeFileSync(path.join(home, "worker.pid"), String(child.pid), "utf8");
    }

    // Give the detached process a brief moment to verify it didn't exit immediately on startup
    await new Promise((r) => setTimeout(r, 600));

    const alive = !spawnErrorMessage && Boolean(child.pid) && isProcessRunning(child.pid!);
    if (!alive) {
      return NextResponse.json({
        canControlLocalDaemon: true,
        hosted: false,
        started: false,
        running: false,
        pid: child.pid ?? null,
        reason:
          spawnErrorMessage ||
          "Background worker daemon exited immediately after launch.",
        logTail: readLogTail(logFile),
      });
    }

    return NextResponse.json({
      canControlLocalDaemon: true,
      hosted: false,
      started: true,
      running: true,
      pid: child.pid,
      binaryKind: resolved.kind,
      roomId,
      coordinatorUrl,
    });
  } catch (err) {
    return NextResponse.json({
      canControlLocalDaemon: true,
      hosted: false,
      started: false,
      running: false,
      reason: err instanceof Error ? err.message : "Failed to start local worker daemon.",
    });
  }
}
