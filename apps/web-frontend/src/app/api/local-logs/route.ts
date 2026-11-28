import { closeSync, existsSync, openSync, readFileSync, readSync, statSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

interface LocalLogEntry {
  id: string;
  ts: number;
  source: "coordinator" | "daemon" | "task" | "system";
  level: string;
  workerId: string;
  line: string;
}

function stripAnsi(input: string): string {
  // Strip ANSI color/style escape sequences emitted by Rust tracing into worker.log
  return input.replace(/\u001b\[[0-9;]*[a-zA-Z]/g, "");
}

function getSharedotsHome(): string {
  return process.env.SHAREDOTS_HOME
    ? path.resolve(process.env.SHAREDOTS_HOME)
    : path.join(os.homedir(), ".sharedots");
}

function readTailText(filePath: string, maxBytes = 96 * 1024): string {
  const st = statSync(filePath);
  if (st.size === 0) return "";
  if (st.size <= maxBytes) {
    return readFileSync(filePath, "utf8");
  }
  const fd = openSync(filePath, "r");
  try {
    const buf = Buffer.alloc(maxBytes);
    readSync(fd, buf, 0, maxBytes, st.size - maxBytes);
    const text = buf.toString("utf8");
    const firstNewline = text.indexOf("\n");
    return firstNewline >= 0 ? text.slice(firstNewline + 1) : text;
  } finally {
    closeSync(fd);
  }
}

export async function GET(req: NextRequest) {
  try {
    const rawLimit = Number(req.nextUrl.searchParams.get("limit") || 250);
    const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 1000) : 250;
    const activeRoomId = req.nextUrl.searchParams.get("roomId")?.trim() || "";
    const home = getSharedotsHome();

    const entries: LocalLogEntry[] = [];

    // 1. Read structured live stream written by the TUI LogProvider
    const tuiStreamPath = path.join(home, "tui-stream.jsonl");
    if (existsSync(tuiStreamPath)) {
      const text = readTailText(tuiStreamPath);
      const lines = text.split(/\r?\n/);
      lines.forEach((raw, idx) => {
        if (!raw.trim()) return;
        try {
          const parsed = JSON.parse(raw) as {
            ts?: number;
            source?: string;
            level?: string;
            message?: string;
            workerId?: string;
          };
          if (!parsed.message) return;
          const cleanMessage = stripAnsi(parsed.message);
          const src =
            parsed.source === "coordinator" || parsed.source === "task" || parsed.source === "system"
              ? parsed.source
              : "daemon";
          entries.push({
            id: `tui-${parsed.ts || idx}-${idx}`,
            ts: typeof parsed.ts === "number" ? parsed.ts : Date.now(),
            source: src,
            level: (parsed.level || "INFO").toUpperCase(),
            workerId: parsed.workerId || src,
            line: cleanMessage,
          });
        } catch {
          // ignore partial JSON line at tail boundary
        }
      });
    }

    // 2. Also read native sharedots-daemon worker.log tail (captures background/CLI daemons too)
    const workerLogPath = path.join(home, "worker.log");
    if (existsSync(workerLogPath)) {
      const text = readTailText(workerLogPath);
      const lines = text.split(/\r?\n/).slice(-Math.max(limit * 3, 600));
      let lastSkippedOtherRoomTs = 0;
      lines.forEach((raw, idx) => {
        const line = stripAnsi(raw).trim();
        if (!line) return;
        // Match format: 2026-11-29T03:00:00.350957Z  INFO Message...
        const m = /^(\d{4}-\d{2}-\d{2}T[\d:.]+Z)\s+(INFO|WARN|ERROR|DEBUG|TRACE)\s+(.*)$/i.exec(line);
        const parsedTs = m?.[1] ? Date.parse(m[1]) : NaN;
        const ts = Number.isFinite(parsedTs) ? parsedTs : Date.now();
        const level = m?.[2] ? m[2].toUpperCase() : "INFO";
        const msg = m?.[3] || line;
        const roomMatch = /room_id[=:]\s*([a-zA-Z0-9_-]+)/i.exec(msg);
        if (activeRoomId && roomMatch?.[1] && roomMatch[1] !== activeRoomId) {
          lastSkippedOtherRoomTs = ts;
          return;
        }
        if (
          activeRoomId &&
          !roomMatch &&
          lastSkippedOtherRoomTs > 0 &&
          Math.abs(ts - lastSkippedOtherRoomTs) < 2000 &&
          /Connection failed;\s*backing off/i.test(msg)
        ) {
          return;
        }
        const widMatch = /worker_id[=:]\s*([a-zA-Z0-9_-]+)/i.exec(msg);
        entries.push({
          id: `wlog-${ts}-${idx}`,
          ts,
          source: "daemon",
          level,
          workerId: widMatch?.[1] || "daemon",
          line: msg,
        });
      });
    }

    entries.sort((a, b) => a.ts - b.ts);
    return NextResponse.json({ logs: entries.slice(-limit) });
  } catch {
    return NextResponse.json({ logs: [] });
  }
}
