import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import http from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  computeRequestSignature,
  createEnvelope,
  decodeEnvelope,
  encodeEnvelope,
  type MessageEnvelope,
} from "@sharedots/protocol";
import pino from "pino";
import { afterEach, describe, expect, it } from "vitest";
import WebSocket from "ws";
import { CoordinatorServer } from "./server.js";

const silentLogger = pino({ level: "silent" });
const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), "sharedots-coord-failure-test-"));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const d = tempDirs.pop()!;
    rmSync(d, { recursive: true, force: true });
  }
});

interface MockWorker {
  workerId: string;
  ws: WebSocket;
  assigned: Array<{ taskId: string; jobId: string; attempt: number }>;
  cancelled: Array<{ taskId: string; jobId: string; reason?: string }>;
  messages: MessageEnvelope[];
  sendEnvelope: (type: any, payload: any) => void;
  close: () => Promise<void>;
}

async function createMockWorker(
  url: string,
  roomId: string,
  roomSecret: string,
  workerId: string,
  cores = 4,
): Promise<MockWorker> {
  const wsUrl = url.replace("http://", "ws://") + "/ws";
  const ts = Math.floor(Date.now() / 1000);
  const sig = computeRequestSignature(roomSecret, "GET", "/ws", ts, roomId);

  const ws = new WebSocket(wsUrl, {
    headers: {
      "x-sharedots-room": roomId,
      "x-sharedots-ts": String(ts),
      "x-sharedots-sig": sig,
    },
  });

  await new Promise<void>((resolve, reject) => {
    ws.once("open", () => resolve());
    ws.once("error", reject);
  });

  const assigned: Array<{ taskId: string; jobId: string; attempt: number }> = [];
  const cancelled: Array<{ taskId: string; jobId: string; reason?: string }> = [];
  const messages: MessageEnvelope[] = [];

  ws.on("message", (data: Buffer) => {
    try {
      const env = decodeEnvelope(data);
      messages.push(env);
      if (env.type === "task.assign") {
        const m = (env.payload as { manifest: { taskId: string; jobId: string; attempt: number } }).manifest;
        assigned.push({ taskId: m.taskId, jobId: m.jobId, attempt: m.attempt });
      } else if (env.type === "job.cancel") {
        const p = env.payload as { taskId: string; jobId: string; reason?: string };
        cancelled.push(p);
      }
    } catch {
      // ignore malformed test frames
    }
  });

  const reg = createEnvelope("worker.register", workerId, {
    roomId,
    daemonVersion: "0.1.0",
    capabilities: {
      workerId,
      hostname: workerId,
      operatingSystem: "linux",
      architecture: "x86_64",
      cpu: { model: "Mock CPU", cores, utilization: 5 },
      memory: { total: 8 * 1024 ** 3, available: 6 * 1024 ** 3, utilization: 25 },
      gpus: [],
      supportedRuntimes: ["python"],
      status: "online",
      limits: { gpuEnabled: false },
    },
  });
  ws.send(encodeEnvelope(reg));
  await new Promise((r) => setTimeout(r, 60));

  const sendEnvelope = (type: any, payload: any) => {
    ws.send(encodeEnvelope(createEnvelope(type, workerId, payload)));
  };

  const close = async () => {
    if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
      ws.close();
      await new Promise<void>((r) => {
        ws.once("close", () => r());
        setTimeout(r, 100);
      });
    }
  };

  return { workerId, ws, assigned, cancelled, messages, sendEnvelope, close };
}

describe("Coordinator Failure & Edge-Case Resilience", () => {
  // =========================================================================
  // Test Group 1: HMAC Authentication Resilience
  // =========================================================================
  describe("HMAC Authentication Resilience", () => {
    it("rejects requests with missing HMAC headers (401)", async () => {
      const dir = makeTempDir();
      const server = new CoordinatorServer({ dataDir: dir, logger: silentLogger });
      const { url } = await server.listen(0, "127.0.0.1");

      try {
        const res = await fetch(`${url}/api/jobs`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({}),
        });
        expect(res.status).toBe(401);
        const data = (await res.json()) as { code: string };
        expect(data.code).toBe("AUTH_FAILED");
      } finally {
        await server.close();
      }
    });

    it("rejects requests with expired timestamps (>300s in past)", async () => {
      const dir = makeTempDir();
      const server = new CoordinatorServer({ dataDir: dir, logger: silentLogger });
      const { url } = await server.listen(0, "127.0.0.1");

      try {
        const room = server.rooms.createRoom("auth-room-expired");
        const tsExpired = Math.floor(Date.now() / 1000) - 305;
        const sig = computeRequestSignature(room.secret, "POST", "/api/jobs", tsExpired, room.roomId);

        const res = await fetch(`${url}/api/jobs`, {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-sharedots-room": room.roomId,
            "x-sharedots-ts": String(tsExpired),
            "x-sharedots-sig": sig,
          },
          body: JSON.stringify({}),
        });
        expect(res.status).toBe(401);
      } finally {
        await server.close();
      }
    });

    it("rejects requests with future timestamps (>300s in future)", async () => {
      const dir = makeTempDir();
      const server = new CoordinatorServer({ dataDir: dir, logger: silentLogger });
      const { url } = await server.listen(0, "127.0.0.1");

      try {
        const room = server.rooms.createRoom("auth-room-future");
        const tsFuture = Math.floor(Date.now() / 1000) + 305;
        const sig = computeRequestSignature(room.secret, "POST", "/api/jobs", tsFuture, room.roomId);

        const res = await fetch(`${url}/api/jobs`, {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-sharedots-room": room.roomId,
            "x-sharedots-ts": String(tsFuture),
            "x-sharedots-sig": sig,
          },
          body: JSON.stringify({}),
        });
        expect(res.status).toBe(401);
      } finally {
        await server.close();
      }
    });

    it("rejects requests with tampered signatures", async () => {
      const dir = makeTempDir();
      const server = new CoordinatorServer({ dataDir: dir, logger: silentLogger });
      const { url } = await server.listen(0, "127.0.0.1");

      try {
        const room = server.rooms.createRoom("auth-room-tamper");
        const ts = Math.floor(Date.now() / 1000);
        const validSig = computeRequestSignature(room.secret, "POST", "/api/jobs", ts, room.roomId);
        const tamperedSig = validSig.endsWith("ff")
          ? validSig.slice(0, -2) + "00"
          : validSig.slice(0, -2) + "ff";

        const res = await fetch(`${url}/api/jobs`, {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-sharedots-room": room.roomId,
            "x-sharedots-ts": String(ts),
            "x-sharedots-sig": tamperedSig,
          },
          body: JSON.stringify({}),
        });
        expect(res.status).toBe(401);
      } finally {
        await server.close();
      }
    });

    it("rejects requests with mismatched HTTP method or pathname", async () => {
      const dir = makeTempDir();
      const server = new CoordinatorServer({ dataDir: dir, logger: silentLogger });
      const { url } = await server.listen(0, "127.0.0.1");

      try {
        const room = server.rooms.createRoom("auth-room-mismatch");
        const ts = Math.floor(Date.now() / 1000);
        // Signed for GET /api/jobs, but sent as POST /api/jobs
        const sigGet = computeRequestSignature(room.secret, "GET", "/api/jobs", ts, room.roomId);

        const res = await fetch(`${url}/api/jobs`, {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-sharedots-room": room.roomId,
            "x-sharedots-ts": String(ts),
            "x-sharedots-sig": sigGet,
          },
          body: JSON.stringify({}),
        });
        expect(res.status).toBe(401);

        // Signed for /api/artifacts/init, but sent to /api/jobs
        const sigArtifacts = computeRequestSignature(room.secret, "POST", "/api/artifacts/init", ts, room.roomId);
        const resPathMismatch = await fetch(`${url}/api/jobs`, {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-sharedots-room": room.roomId,
            "x-sharedots-ts": String(ts),
            "x-sharedots-sig": sigArtifacts,
          },
          body: JSON.stringify({}),
        });
        expect(resPathMismatch.status).toBe(401);
      } finally {
        await server.close();
      }
    });

    it("rejects WebSocket upgrades with invalid HMAC signature", async () => {
      const dir = makeTempDir();
      const server = new CoordinatorServer({ dataDir: dir, logger: silentLogger });
      const { url } = await server.listen(0, "127.0.0.1");

      try {
        const room = server.rooms.createRoom("auth-room-ws");
        const wsUrl = url.replace("http://", "ws://") + "/ws";
        const ts = Math.floor(Date.now() / 1000);
        const badSig = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";

        const failed = await new Promise<boolean>((resolve) => {
          const ws = new WebSocket(wsUrl, {
            headers: {
              "x-sharedots-room": room.roomId,
              "x-sharedots-ts": String(ts),
              "x-sharedots-sig": badSig,
            },
          });
          ws.once("open", () => {
            ws.close();
            resolve(false);
          });
          ws.once("error", () => resolve(true));
        });
        expect(failed).toBe(true);
      } finally {
        await server.close();
      }
    });
  });

  // =========================================================================
  // Test Group 2: Corrupted Artifacts & HTTP Range Resilience
  // =========================================================================
  describe("Corrupted Artifacts & HTTP Range Resilience", () => {
    it("rejects single-shot upload with mismatched x-sha256 header (400 ARTIFACT_CORRUPT)", async () => {
      const dir = makeTempDir();
      const server = new CoordinatorServer({ dataDir: dir, logger: silentLogger });
      const { url } = await server.listen(0, "127.0.0.1");

      try {
        const room = server.rooms.createRoom("artifact-corrupt-1");
        const ts = Math.floor(Date.now() / 1000);
        const p = "/api/artifacts/upload";
        const sig = computeRequestSignature(room.secret, "POST", p, ts, room.roomId);
        const payload = Buffer.from("genuine data payload");
        const bogusSha = "0".repeat(64);

        const res = await fetch(`${url}/api/artifacts/upload?filename=test.bin`, {
          method: "POST",
          headers: {
            "x-sharedots-room": room.roomId,
            "x-sharedots-ts": String(ts),
            "x-sharedots-sig": sig,
            "x-sha256": bogusSha,
          },
          body: payload,
        });
        expect(res.status).toBe(400);
        const data = (await res.json()) as { code: string; error: string };
        expect(data.code).toBe("ARTIFACT_CORRUPT");
        expect(data.error).toContain("SHA-256 mismatch");
      } finally {
        await server.close();
      }
    });

    it("rejects chunked upload with mismatched x-chunk-sha256 (400 ARTIFACT_CORRUPT)", async () => {
      const dir = makeTempDir();
      const server = new CoordinatorServer({ dataDir: dir, logger: silentLogger });
      const { url } = await server.listen(0, "127.0.0.1");

      try {
        const room = server.rooms.createRoom("artifact-corrupt-2");
        const auth = (method: string, path: string) => {
          const ts = Math.floor(Date.now() / 1000);
          return {
            "x-sharedots-room": room.roomId,
            "x-sharedots-ts": String(ts),
            "x-sharedots-sig": computeRequestSignature(room.secret, method, path, ts, room.roomId),
          };
        };

        const initRes = await fetch(`${url}/api/artifacts/init`, {
          method: "POST",
          headers: { "content-type": "application/json", ...auth("POST", "/api/artifacts/init") },
          body: JSON.stringify({ filename: "chunked.bin", sizeBytes: 100, sha256: "a".repeat(64) }),
        });
        expect(initRes.status).toBe(201);
        const { artifactId } = (await initRes.json()) as { artifactId: string };

        const chunkPath = `/api/artifacts/${artifactId}/chunks/0`;
        const chunkData = Buffer.from("chunk-zero-bytes");
        const bogusChunkSha = "f".repeat(64);

        const putRes = await fetch(`${url}${chunkPath}`, {
          method: "PUT",
          headers: { ...auth("PUT", chunkPath), "x-chunk-sha256": bogusChunkSha },
          body: chunkData,
        });
        expect(putRes.status).toBe(400);
        const data = (await putRes.json()) as { code: string; error: string };
        expect(data.code).toBe("ARTIFACT_CORRUPT");
        expect(data.error).toContain("chunk 0 SHA-256 mismatch");
      } finally {
        await server.close();
      }
    });

    it("rejects finalize when chunks are missing and cleans up staging directory", async () => {
      const dir = makeTempDir();
      const server = new CoordinatorServer({ dataDir: dir, logger: silentLogger });
      const { url } = await server.listen(0, "127.0.0.1");

      try {
        const room = server.rooms.createRoom("artifact-missing-chunks");
        const auth = (method: string, path: string) => {
          const ts = Math.floor(Date.now() / 1000);
          return {
            "x-sharedots-room": room.roomId,
            "x-sharedots-ts": String(ts),
            "x-sharedots-sig": computeRequestSignature(room.secret, method, path, ts, room.roomId),
          };
        };

        const initRes = await fetch(`${url}/api/artifacts/init`, {
          method: "POST",
          headers: { "content-type": "application/json", ...auth("POST", "/api/artifacts/init") },
          body: JSON.stringify({ filename: "three-parts.bin", sizeBytes: 30, sha256: "b".repeat(64) }),
        });
        const { artifactId } = (await initRes.json()) as { artifactId: string };

        // Upload chunk 0
        const chunk0Path = `/api/artifacts/${artifactId}/chunks/0`;
        await fetch(`${url}${chunk0Path}`, {
          method: "PUT",
          headers: auth("PUT", chunk0Path),
          body: Buffer.from("0123456789"),
        });

        // Skip chunk 1! Upload chunk 2
        const chunk2Path = `/api/artifacts/${artifactId}/chunks/2`;
        await fetch(`${url}${chunk2Path}`, {
          method: "PUT",
          headers: auth("PUT", chunk2Path),
          body: Buffer.from("abcdefghij"),
        });

        // Finalize expecting 3 chunks
        const finPath = `/api/artifacts/${artifactId}/finalize`;
        const finRes = await fetch(`${url}${finPath}`, {
          method: "POST",
          headers: { "content-type": "application/json", ...auth("POST", finPath) },
          body: JSON.stringify({ totalChunks: 3, sha256: "b".repeat(64) }),
        });
        expect(finRes.status).toBeGreaterThanOrEqual(400);

        // Staging directory for this artifact must be deleted
        const stagingChunkDir = join(dir, "staging", artifactId);
        expect(existsSync(stagingChunkDir)).toBe(false);
      } finally {
        await server.close();
      }
    });

    it("rejects finalize when assembled content hash does not match expected SHA-256 (400 ARTIFACT_CORRUPT)", async () => {
      const dir = makeTempDir();
      const server = new CoordinatorServer({ dataDir: dir, logger: silentLogger });
      const { url } = await server.listen(0, "127.0.0.1");

      try {
        const room = server.rooms.createRoom("artifact-assembled-mismatch");
        const auth = (method: string, path: string) => {
          const ts = Math.floor(Date.now() / 1000);
          return {
            "x-sharedots-room": room.roomId,
            "x-sharedots-ts": String(ts),
            "x-sharedots-sig": computeRequestSignature(room.secret, method, path, ts, room.roomId),
          };
        };

        const initRes = await fetch(`${url}/api/artifacts/init`, {
          method: "POST",
          headers: { "content-type": "application/json", ...auth("POST", "/api/artifacts/init") },
          body: JSON.stringify({ filename: "part.bin", sizeBytes: 5, sha256: "c".repeat(64) }),
        });
        const { artifactId } = (await initRes.json()) as { artifactId: string };

        const chunkPath = `/api/artifacts/${artifactId}/chunks/0`;
        await fetch(`${url}${chunkPath}`, {
          method: "PUT",
          headers: auth("PUT", chunkPath),
          body: Buffer.from("hello"),
        });

        const finPath = `/api/artifacts/${artifactId}/finalize`;
        const finRes = await fetch(`${url}${finPath}`, {
          method: "POST",
          headers: { "content-type": "application/json", ...auth("POST", finPath) },
          body: JSON.stringify({ totalChunks: 1, sha256: "d".repeat(64) }),
        });
        expect(finRes.status).toBe(400);
        const data = (await finRes.json()) as { code: string; error: string };
        expect(data.code).toBe("ARTIFACT_CORRUPT");
        expect(data.error).toContain("final SHA-256 mismatch");

        // Staging cleaned up
        expect(existsSync(join(dir, "staging", artifactId))).toBe(false);
      } finally {
        await server.close();
      }
    });

    it("handles out-of-range and invalid HTTP Range download requests with 416 Range Not Satisfiable", async () => {
      const dir = makeTempDir();
      const server = new CoordinatorServer({ dataDir: dir, logger: silentLogger });
      const { url } = await server.listen(0, "127.0.0.1");

      try {
        const room = server.rooms.createRoom("artifact-range-test");
        const payload = Buffer.alloc(100, "X");
        const sha = createHash("sha256").update(payload).digest("hex");

        const auth = (method: string, path: string) => {
          const ts = Math.floor(Date.now() / 1000);
          return {
            "x-sharedots-room": room.roomId,
            "x-sharedots-ts": String(ts),
            "x-sharedots-sig": computeRequestSignature(room.secret, method, path, ts, room.roomId),
          };
        };

        const upRes = await fetch(`${url}/api/artifacts/upload?filename=100bytes.bin`, {
          method: "POST",
          headers: { ...auth("POST", "/api/artifacts/upload"), "x-sha256": sha },
          body: payload,
        });
        expect(upRes.status).toBe(201);
        const { artifactId } = (await upRes.json()) as { artifactId: string };

        const dlPath = `/api/artifacts/${artifactId}`;

        // 1. Inverted range (start > end): bytes=500-100
        const resInverted = await fetch(`${url}${dlPath}`, {
          headers: { ...auth("GET", dlPath), range: "bytes=500-100" },
        });
        expect(resInverted.status).toBe(416);
        expect(resInverted.headers.get("content-range")).toBe("bytes */100");

        // 2. Beyond size: bytes=99999-99999
        const resOutOfBound = await fetch(`${url}${dlPath}`, {
          headers: { ...auth("GET", dlPath), range: "bytes=99999-99999" },
        });
        expect(resOutOfBound.status).toBe(416);
        expect(resOutOfBound.headers.get("content-range")).toBe("bytes */100");

        // 3. Malformed range: bytes=invalid
        const resMalformed = await fetch(`${url}${dlPath}`, {
          headers: { ...auth("GET", dlPath), range: "bytes=invalid" },
        });
        expect(resMalformed.status).toBe(416);
      } finally {
        await server.close();
      }
    });

    it("handles abrupt client disconnect during artifact download without crashing coordinator", async () => {
      const dir = makeTempDir();
      const server = new CoordinatorServer({ dataDir: dir, logger: silentLogger });
      const { url, port } = await server.listen(0, "127.0.0.1");

      try {
        const room = server.rooms.createRoom("artifact-disconnect-test");
        const largePayload = Buffer.alloc(1024 * 1024, "Z"); // 1MB
        const sha = createHash("sha256").update(largePayload).digest("hex");

        const auth = (method: string, path: string) => {
          const ts = Math.floor(Date.now() / 1000);
          return {
            "x-sharedots-room": room.roomId,
            "x-sharedots-ts": String(ts),
            "x-sharedots-sig": computeRequestSignature(room.secret, method, path, ts, room.roomId),
          };
        };

        const upRes = await fetch(`${url}/api/artifacts/upload?filename=1mb.bin`, {
          method: "POST",
          headers: { ...auth("POST", "/api/artifacts/upload"), "x-sha256": sha },
          body: largePayload,
        });
        const { artifactId } = (await upRes.json()) as { artifactId: string };
        const dlPath = `/api/artifacts/${artifactId}`;

        // Connect via http.get and abruptly destroy socket after first chunk
        await new Promise<void>((resolve) => {
          const req = http.get(
            {
              hostname: "127.0.0.1",
              port,
              path: dlPath,
              headers: auth("GET", dlPath),
            },
            (res) => {
              res.on("data", () => {
                req.destroy();
                resolve();
              });
            },
          );
          req.on("error", () => resolve());
        });

        await new Promise((r) => setTimeout(r, 60));

        // Coordinator remains healthy and responsive
        const health = await fetch(`${url}/api/health`);
        expect(health.status).toBe(200);
      } finally {
        await server.close();
      }
    });
  });

  // =========================================================================
  // Test Group 3: Heartbeat Loss Watchdog & Node Eviction
  // =========================================================================
  describe("Heartbeat Loss Watchdog & Node Eviction", () => {
    it("evicts worker whose socket remains open but heartbeat stops, releasing reservations and reverting tasks", async () => {
      const dir = makeTempDir();
      const server = new CoordinatorServer({
        dataDir: dir,
        logger: silentLogger,
        heartbeatTimeoutMs: 350,
      });
      const { url } = await server.listen(0, "127.0.0.1");

      server.workers.stopWatchdog();

      try {
        const room = server.rooms.createRoom("watchdog-room");
        const worker = await createMockWorker(url, room.roomId, room.secret, "silent-worker-1");

        // Submit job with 1 task
        const job = server.jobs.submitJob(room.roomId, {
          specVersion: 1,
          name: "watchdog-job",
          runtime: "python",
          execution: { strategy: "task-parallel", workers: "auto" },
          resources: { cpu: 1, memory: "256MB", gpu: "none" },
          entrypoint: "main.py",
          tasks: [{ index: 0, entrypoint: "main.py", args: [], env: {}, inputs: [] }],
        });

        await new Promise((r) => setTimeout(r, 100));
        expect(worker.assigned).toHaveLength(1);
        expect(server.scheduler.listReservations("silent-worker-1")).toHaveLength(1);

        // Start watchdog and do NOT send heartbeats
        server.workers.startWatchdog(60);

        // Wait for watchdog to trigger eviction (> 350ms)
        await new Promise((r) => setTimeout(r, 550));
        server.workers.checkHeartbeats();

        const w = server.workers.get("silent-worker-1");
        expect(w).not.toBeNull();
        expect(w!.status).toBe("offline");

        // Reservations released
        expect(server.scheduler.listReservations("silent-worker-1")).toHaveLength(0);

        // Task reverted to pending
        const jobDetail = server.jobs.getJobDetail(job.jobId);
        expect(jobDetail).not.toBeNull();
        expect(jobDetail!.tasks[0]!.status).toBe("pending");
        expect(jobDetail!.tasks[0]!.workerId).toBeNull();

        await worker.close();
      } finally {
        await server.close();
      }
    });

    it("mass evicts multiple unresponsive workers concurrently while retaining active worker", async () => {
      const dir = makeTempDir();
      const server = new CoordinatorServer({
        dataDir: dir,
        logger: silentLogger,
        heartbeatTimeoutMs: 350,
      });
      const { url } = await server.listen(0, "127.0.0.1");
      server.workers.stopWatchdog();

      try {
        const room = server.rooms.createRoom("mass-evict-room");
        const workers = await Promise.all(
          Array.from({ length: 5 }, (_, i) =>
            createMockWorker(url, room.roomId, room.secret, `mass-worker-${i}`),
          ),
        );

        expect(server.workers.listOnline(room.roomId)).toHaveLength(5);

        // Now start watchdog
        server.workers.startWatchdog(60);

        // Send heartbeats every 60ms ONLY for mass-worker-4
        const hbInterval = setInterval(() => {
          workers[4]!.sendEnvelope("worker.heartbeat", {
            workerId: "mass-worker-4",
            roomId: room.roomId,
            status: "online",
            cpuUtilization: 10,
            memoryAvailable: 4 * 1024 ** 3,
            memoryUtilization: 20,
            gpuUtilizations: [],
            activeTaskIds: [],
          });
        }, 60);

        // Wait 550ms for watchdog to evict workers 0..3
        await new Promise((r) => setTimeout(r, 550));
        clearInterval(hbInterval);
        server.workers.checkHeartbeats();

        const online = server.workers.listOnline(room.roomId);
        expect(online).toHaveLength(1);
        expect(online[0]!.workerId).toBe("mass-worker-4");

        for (let i = 0; i < 4; i++) {
          const evicted = server.workers.get(`mass-worker-${i}`);
          expect(evicted!.status).toBe("offline");
        }

        for (const w of workers) {
          await w.close();
        }
      } finally {
        await server.close();
      }
    });
  });

  // =========================================================================
  // Test Group 4: Concurrency & Race Conditions
  // =========================================================================
  describe("Coordinator Concurrency & Race Conditions", () => {
    it("handles 50 concurrent job submissions without SQLite lock contention", async () => {
      const dir = makeTempDir();
      const server = new CoordinatorServer({ dataDir: dir, logger: silentLogger });
      const { url } = await server.listen(0, "127.0.0.1");

      try {
        const room = server.rooms.createRoom("concurrency-jobs-room");
        const ts = Math.floor(Date.now() / 1000);
        const sig = computeRequestSignature(room.secret, "POST", "/api/jobs", ts, room.roomId);
        const authHeaders = {
          "x-sharedots-room": room.roomId,
          "x-sharedots-ts": String(ts),
          "x-sharedots-sig": sig,
          "content-type": "application/json",
        };

        const submissions = Array.from({ length: 50 }, (_, i) =>
          fetch(`${url}/api/jobs`, {
            method: "POST",
            headers: authHeaders,
            body: JSON.stringify({
              specVersion: 1,
              name: `concurrent-job-${i}`,
              runtime: "python",
              execution: { strategy: "task-parallel", workers: "auto" },
              resources: { cpu: 1, memory: "128MB", gpu: "none" },
              entrypoint: "run.py",
              tasks: [{ index: 0, entrypoint: "run.py", args: [String(i)], env: {}, inputs: [] }],
            }),
          }),
        );

        const responses = await Promise.all(submissions);
        for (const r of responses) {
          expect(r.status).toBe(201);
        }

        const dataList = await Promise.all(responses.map((r) => r.json() as Promise<{ jobId: string }>));
        const jobIds = new Set(dataList.map((d) => d.jobId));
        expect(jobIds.size).toBe(50);

        const storedJobs = server.jobs.listJobs(room.roomId);
        expect(storedJobs).toHaveLength(50);
      } finally {
        await server.close();
      }
    });

    it("handles 20 concurrent mock workers registering simultaneously", async () => {
      const dir = makeTempDir();
      const server = new CoordinatorServer({ dataDir: dir, logger: silentLogger });
      const { url } = await server.listen(0, "127.0.0.1");

      try {
        const room = server.rooms.createRoom("concurrency-workers-room");
        const workers = await Promise.all(
          Array.from({ length: 20 }, (_, i) =>
            createMockWorker(url, room.roomId, room.secret, `concurrent-worker-${i}`, 2),
          ),
        );

        await new Promise((r) => setTimeout(r, 150));
        const online = server.workers.listOnline(room.roomId);
        expect(online).toHaveLength(20);

        for (const w of workers) {
          await w.close();
        }
      } finally {
        await server.close();
      }
    });

    it("handles simultaneous task completions without double finalization", async () => {
      const dir = makeTempDir();
      const server = new CoordinatorServer({ dataDir: dir, logger: silentLogger });
      const { url } = await server.listen(0, "127.0.0.1");

      try {
        const room = server.rooms.createRoom("concurrency-completion-room");
        const worker = await createMockWorker(url, room.roomId, room.secret, "speedy-worker", 8);

        // Submit job with 4 tasks
        const job = server.jobs.submitJob(room.roomId, {
          specVersion: 1,
          name: "quad-task-job",
          runtime: "python",
          execution: { strategy: "task-parallel", workers: "auto" },
          resources: { cpu: 1, memory: "128MB", gpu: "none" },
          entrypoint: "task.py",
          tasks: [
            { index: 0, entrypoint: "task.py", args: ["0"], env: {}, inputs: [] },
            { index: 1, entrypoint: "task.py", args: ["1"], env: {}, inputs: [] },
            { index: 2, entrypoint: "task.py", args: ["2"], env: {}, inputs: [] },
            { index: 3, entrypoint: "task.py", args: ["3"], env: {}, inputs: [] },
          ],
        });

        await new Promise((r) => setTimeout(r, 120));
        expect(worker.assigned).toHaveLength(4);

        // Send 4 completions simultaneously via Promise.all
        await Promise.all(
          worker.assigned.map((a) =>
            Promise.resolve(
              worker.sendEnvelope("task.completed", {
                jobId: job.jobId,
                taskId: a.taskId,
                workerId: "speedy-worker",
                attempt: 1,
                durationMs: 120,
                downloadMs: 10,
                computeMs: 100,
                uploadMs: 10,
                exitCode: 0,
              }),
            ),
          ),
        );

        await new Promise((r) => setTimeout(r, 150));

        const detail = server.jobs.getJobDetail(job.jobId);
        expect(detail).not.toBeNull();
        expect(detail!.status).toBe("completed");
        expect(detail!.tasks.every((t) => t.status === "completed")).toBe(true);

        await worker.close();
      } finally {
        await server.close();
      }
    });

    it("prevents overcommit race condition when multiple tasks compete for limited slots", async () => {
      const dir = makeTempDir();
      const server = new CoordinatorServer({ dataDir: dir, logger: silentLogger });
      const { url } = await server.listen(0, "127.0.0.1");

      try {
        const room = server.rooms.createRoom("overcommit-room");
        // Worker only has 2 cores
        const worker = await createMockWorker(url, room.roomId, room.secret, "two-core-worker", 2);

        // Submit job with 4 tasks, EACH requiring 2 cores
        const job = server.jobs.submitJob(room.roomId, {
          specVersion: 1,
          name: "heavy-job",
          runtime: "python",
          execution: { strategy: "task-parallel", workers: "auto" },
          resources: { cpu: 2, memory: "512MB", gpu: "none" },
          entrypoint: "heavy.py",
          tasks: [
            { index: 0, entrypoint: "heavy.py", args: [], env: {}, inputs: [] },
            { index: 1, entrypoint: "heavy.py", args: [], env: {}, inputs: [] },
            { index: 2, entrypoint: "heavy.py", args: [], env: {}, inputs: [] },
            { index: 3, entrypoint: "heavy.py", args: [], env: {}, inputs: [] },
          ],
        });

        await new Promise((r) => setTimeout(r, 120));

        // Exactly 1 task can fit on the 2-core worker!
        expect(worker.assigned).toHaveLength(1);
        expect(server.scheduler.listReservations("two-core-worker")).toHaveLength(1);

        const detail = server.jobs.getJobDetail(job.jobId)!;
        const pendingCount = detail.tasks.filter((t) => t.status === "pending").length;
        const assignedCount = detail.tasks.filter((t) => t.status === "assigned").length;
        expect(assignedCount).toBe(1);
        expect(pendingCount).toBe(3);

        await worker.close();
      } finally {
        await server.close();
      }
    });
  });

  // =========================================================================
  // Test Group 5: Worker Disconnect & Zero-Worker Recovery
  // =========================================================================
  describe("Worker Disconnect & Zero-Worker Recovery", () => {
    it("re-queues running tasks when all workers abruptly disconnect and executes when new worker joins", async () => {
      const dir = makeTempDir();
      const server = new CoordinatorServer({ dataDir: dir, logger: silentLogger });
      const { url } = await server.listen(0, "127.0.0.1");

      try {
        const room = server.rooms.createRoom("recovery-room");
        const w1 = await createMockWorker(url, room.roomId, room.secret, "worker-original", 4);

        const job = server.jobs.submitJob(room.roomId, {
          specVersion: 1,
          name: "disconnect-recover-job",
          runtime: "python",
          execution: { strategy: "task-parallel", workers: "auto" },
          resources: { cpu: 1, memory: "256MB", gpu: "none" },
          entrypoint: "task.py",
          tasks: [
            { index: 0, entrypoint: "task.py", args: ["0"], env: {}, inputs: [] },
            { index: 1, entrypoint: "task.py", args: ["1"], env: {}, inputs: [] },
          ],
        });

        await new Promise((r) => setTimeout(r, 100));
        expect(w1.assigned).toHaveLength(2);

        // Abruptly terminate worker 1 (simulating node crash)
        w1.ws.terminate();
        await new Promise((r) => setTimeout(r, 150));

        // Zero workers online; reservations freed; tasks reverted to pending
        expect(server.workers.listOnline(room.roomId)).toHaveLength(0);
        expect(server.scheduler.listReservations("worker-original")).toHaveLength(0);

        const interimDetail = server.jobs.getJobDetail(job.jobId)!;
        expect(interimDetail.tasks.every((t) => t.status === "pending")).toBe(true);

        // Now a new worker joins the room!
        const w2 = await createMockWorker(url, room.roomId, room.secret, "worker-replacement", 4);
        await new Promise((r) => setTimeout(r, 150));

        // Coordinator automatically assigns orphaned pending tasks to w2
        expect(w2.assigned).toHaveLength(2);
        expect(server.scheduler.listReservations("worker-replacement")).toHaveLength(2);

        // w2 completes both tasks
        for (const a of w2.assigned) {
          w2.sendEnvelope("task.completed", {
            jobId: job.jobId,
            taskId: a.taskId,
            workerId: "worker-replacement",
            attempt: a.attempt,
            durationMs: 50,
            exitCode: 0,
          });
        }

        await new Promise((r) => setTimeout(r, 150));
        const finalDetail = server.jobs.getJobDetail(job.jobId)!;
        expect(finalDetail.status).toBe("completed");

        await w2.close();
      } finally {
        await server.close();
      }
    });
  });

  // =========================================================================
  // Test Group 6: Task Failure & Retry Policies
  // =========================================================================
  describe("Task Failure & Retry Policies", () => {
    it("reschedules task when failure is retryable until maxAttempts is exhausted", async () => {
      const dir = makeTempDir();
      const server = new CoordinatorServer({ dataDir: dir, logger: silentLogger });
      const { url } = await server.listen(0, "127.0.0.1");

      try {
        const room = server.rooms.createRoom("retry-policy-room");
        const worker = await createMockWorker(url, room.roomId, room.secret, "retry-worker", 4);

        const job = server.jobs.submitJob(room.roomId, {
          specVersion: 1,
          name: "retry-job",
          runtime: "python",
          execution: { strategy: "task-parallel", workers: "auto" },
          resources: { cpu: 1, memory: "128MB", gpu: "none" },
          entrypoint: "fail.py",
          retry: { maxAttempts: 3 },
          tasks: [{ index: 0, entrypoint: "fail.py", args: [], env: {}, inputs: [] }],
        });

        await new Promise((r) => setTimeout(r, 80));
        expect(worker.assigned).toHaveLength(1);
        expect(worker.assigned[0]!.attempt).toBe(1);

        // Failure 1 (retryable: true)
        worker.sendEnvelope("task.failed", {
          jobId: job.jobId,
          taskId: worker.assigned[0]!.taskId,
          workerId: "retry-worker",
          attempt: 1,
          code: "EXECUTION_FAILED",
          message: "Transient failure 1",
          retryable: true,
        });

        await new Promise((r) => setTimeout(r, 100));
        // Task should have been rescheduled -> attempt 2
        expect(worker.assigned).toHaveLength(2);
        expect(worker.assigned[1]!.attempt).toBe(2);

        // Failure 2 (retryable: true)
        worker.sendEnvelope("task.failed", {
          jobId: job.jobId,
          taskId: worker.assigned[1]!.taskId,
          workerId: "retry-worker",
          attempt: 2,
          code: "EXECUTION_FAILED",
          message: "Transient failure 2",
          retryable: true,
        });

        await new Promise((r) => setTimeout(r, 100));
        // Task should have been rescheduled -> attempt 3
        expect(worker.assigned).toHaveLength(3);
        expect(worker.assigned[2]!.attempt).toBe(3);

        // Failure 3 (maxAttempts 3 exhausted)
        worker.sendEnvelope("task.failed", {
          jobId: job.jobId,
          taskId: worker.assigned[2]!.taskId,
          workerId: "retry-worker",
          attempt: 3,
          code: "EXECUTION_FAILED",
          message: "Final failure",
          retryable: true,
        });

        await new Promise((r) => setTimeout(r, 100));
        const detail = server.jobs.getJobDetail(job.jobId)!;
        expect(detail.status).toBe("failed");
        expect(detail.tasks[0]!.status).toBe("failed");
        expect(detail.tasks[0]!.attempt).toBe(3);

        await worker.close();
      } finally {
        await server.close();
      }
    });

    it("immediately aborts job and cancels sibling running tasks on non-retryable failure", async () => {
      const dir = makeTempDir();
      const server = new CoordinatorServer({ dataDir: dir, logger: silentLogger });
      const { url } = await server.listen(0, "127.0.0.1");

      try {
        const room = server.rooms.createRoom("abort-cancel-room");
        const w1 = await createMockWorker(url, room.roomId, room.secret, "worker-one", 1);
        const w2 = await createMockWorker(url, room.roomId, room.secret, "worker-two", 1);

        const job = server.jobs.submitJob(room.roomId, {
          specVersion: 1,
          name: "abort-job",
          runtime: "python",
          execution: { strategy: "task-parallel", workers: "auto" },
          resources: { cpu: 1, memory: "128MB", gpu: "none" },
          entrypoint: "abort.py",
          retry: { maxAttempts: 5 },
          tasks: [
            { index: 0, entrypoint: "abort.py", args: ["0"], env: {}, inputs: [] },
            { index: 1, entrypoint: "abort.py", args: ["1"], env: {}, inputs: [] },
          ],
        });

        await new Promise((r) => setTimeout(r, 100));
        expect(w1.assigned).toHaveLength(1);
        expect(w2.assigned).toHaveLength(1);

        // Worker 1 sends non-retryable task failure
        w1.sendEnvelope("task.failed", {
          jobId: job.jobId,
          taskId: w1.assigned[0]!.taskId,
          workerId: "worker-one",
          attempt: 1,
          code: "INTERNAL_ERROR",
          message: "Fatal non-retryable panic",
          retryable: false,
        });

        await new Promise((r) => setTimeout(r, 150));

        // Worker 2 should receive job.cancel
        expect(w2.cancelled.length).toBeGreaterThanOrEqual(1);
        expect(w2.cancelled[0]!.jobId).toBe(job.jobId);

        // Job status transitions to failed immediately
        const detail = server.jobs.getJobDetail(job.jobId)!;
        expect(detail.status).toBe("failed");
        expect(detail.errorCode).toBe("INTERNAL_ERROR");

        await w1.close();
        await w2.close();
      } finally {
        await server.close();
      }
    });
  });
});
