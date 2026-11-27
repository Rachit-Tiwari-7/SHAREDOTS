import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { COORDINATOR_ROUTES, computeRequestSignature } from "@sharedots/protocol";
import pino from "pino";
import { afterEach, describe, expect, it } from "vitest";
import { DaemonLogStore } from "../../logs/daemon-log-store.js";
import { CoordinatorServer } from "../../server.js";

const silentLogger = pino({ level: "silent" });
const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), "sharedots-daemon-logs-test-"));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    rmSync(tempDirs.pop()!, { recursive: true, force: true });
  }
});

describe("Coordinator daemon logs route & store", () => {
  it("caps stored entries to configured maxEntries ring size", () => {
    const store = new DaemonLogStore(3);
    store.append("room-1", [
      { line: "one" },
      { line: "two" },
      { line: "three" },
      { line: "four", source: "task", level: "WARN" },
    ]);

    const recent = store.list(10);
    expect(recent.map((e) => e.line)).toEqual(["two", "three", "four"]);
    expect(recent[2]?.source).toBe("task");
    expect(recent[2]?.level).toBe("WARN");
  });

  it("requires room HMAC auth on POST /api/daemon-logs and returns logs via GET /api/logs", async () => {
    const server = new CoordinatorServer({
      dataDir: makeTempDir(),
      logger: silentLogger,
    });
    const { url } = await server.listen(0, "127.0.0.1");

    try {
      const roomResp = await fetch(`${url}${COORDINATOR_ROUTES.ROOMS}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: "logs-room" }),
      });
      const room = (await roomResp.json()) as { roomId: string; secret: string };

      const unauthResp = await fetch(`${url}${COORDINATOR_ROUTES.DAEMON_LOGS}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ logs: [{ line: "should fail" }] }),
      });
      expect(unauthResp.status).toBe(401);

      const ts = Math.floor(Date.now() / 1000);
      const sig = computeRequestSignature(room.secret, "POST", COORDINATOR_ROUTES.DAEMON_LOGS, ts, room.roomId);
      const postResp = await fetch(`${url}${COORDINATOR_ROUTES.DAEMON_LOGS}`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-sharedots-room": room.roomId,
          "x-sharedots-ts": String(ts),
          "x-sharedots-sig": sig,
        },
        body: JSON.stringify({
          logs: [
            { workerId: "w-alpha", source: "daemon", level: "INFO", line: "worker connected" },
            { line: "   " },
          ],
        }),
      });
      expect(postResp.status).toBe(200);

      const logsResp = await fetch(`${url}${COORDINATOR_ROUTES.LOGS}?limit=20`);
      expect(logsResp.status).toBe(200);
      const payload = (await logsResp.json()) as {
        logs: unknown[];
        daemonLogs: Array<{ roomId: string; workerId: string; line: string }>;
      };
      expect(payload.daemonLogs).toHaveLength(1);
      expect(payload.daemonLogs[0]?.roomId).toBe(room.roomId);
      expect(payload.daemonLogs[0]?.workerId).toBe("w-alpha");
      expect(payload.daemonLogs[0]?.line).toBe("worker connected");

      const jobFilteredResp = await fetch(`${url}${COORDINATOR_ROUTES.LOGS}?jobId=job-123`);
      const filteredPayload = (await jobFilteredResp.json()) as { daemonLogs: unknown[] };
      expect(filteredPayload.daemonLogs).toEqual([]);
    } finally {
      await server.close();
    }
  });
});
