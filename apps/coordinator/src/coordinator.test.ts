import { createHash } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { computeRequestSignature, createEnvelope, decodeEnvelope, encodeEnvelope } from "@sharedots/protocol";
import pino from "pino";
import { afterEach, describe, expect, it } from "vitest";
import WebSocket from "ws";
import { concatNpyRows, encodeNpy, parseNpy } from "./jobs/npy.js";
import { CoordinatorServer } from "./server.js";

const silentLogger = pino({ level: "silent" });
const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), "sharedots-coord-test-"));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const d = tempDirs.pop()!;
    rmSync(d, { recursive: true, force: true });
  }
});

describe("CoordinatorServer integration", () => {
  it("concatenates .npy row blocks accurately in pure TypeScript", () => {
    const b1Data = Buffer.alloc(2 * 3 * 4);
    for (let i = 0; i < 6; i++) b1Data.writeFloatLE(i + 1, i * 4);
    const b2Data = Buffer.alloc(3 * 3 * 4);
    for (let i = 0; i < 9; i++) b2Data.writeFloatLE(i + 7, i * 4);

    const npy1 = encodeNpy("<f4", [2, 3], b1Data);
    const npy2 = encodeNpy("<f4", [3, 3], b2Data);
    const combined = concatNpyRows([npy1, npy2]);

    expect(combined.shape).toEqual([5, 3]);
    const reparsed = parseNpy(combined.buffer);
    expect(reparsed.shape).toEqual([5, 3]);
    expect(reparsed.descr).toBe("<f4");
    expect(reparsed.data.byteLength).toBe(5 * 3 * 4);
    expect(reparsed.data.readFloatLE(0)).toBe(1);
    expect(reparsed.data.readFloatLE(14 * 4)).toBe(15);
  });

  it("authenticates rooms with HMAC-SHA256, rejects unsupported runtimes, and serves chunked Range artifacts", async () => {
    const dir = makeTempDir();
    const server = new CoordinatorServer({
      dataDir: dir,
      logger: silentLogger,
      heartbeatTimeoutMs: 5000,
    });
    const { url } = await server.listen(0, "127.0.0.1");

    try {
      // 1. Create room
      const roomResp = await fetch(`${url}/api/rooms`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: "test-room" }),
      });
      expect(roomResp.status).toBe(201);
      const room = (await roomResp.json()) as { roomId: string; secret: string };
      expect(room.roomId).toMatch(/^room-/);
      expect(room.secret.length).toBe(64);

      const authHeaders = (method: string, path: string) => {
        const ts = Math.floor(Date.now() / 1000);
        const sig = computeRequestSignature(room.secret, method, path, ts, room.roomId);
        return {
          "x-sharedots-room": room.roomId,
          "x-sharedots-ts": String(ts),
          "x-sharedots-sig": sig,
        };
      };

      // 2. Reject unauthenticated job submission
      const unauth = await fetch(`${url}/api/jobs`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({}),
      });
      expect(unauth.status).toBe(401);

      // 3. Reject unsupported runtime (pytorch) with explicit NOT_IMPLEMENTED (501)
      const ptJob = await fetch(`${url}/api/jobs`, {
        method: "POST",
        headers: { "content-type": "application/json", ...authHeaders("POST", "/api/jobs") },
        body: JSON.stringify({
          specVersion: 1,
          name: "pytorch-test",
          runtime: "pytorch",
          execution: { strategy: "data-parallel", workers: "auto" },
          resources: { cpu: 1, memory: "256MB", gpu: "none" },
          entrypoint: "train.py",
        }),
      });
      expect(ptJob.status).toBe(501);
      const ptErr = (await ptJob.json()) as { code: string };
      expect(ptErr.code).toBe("NOT_IMPLEMENTED");

      // 4. Chunked artifact upload + SHA-256 verification + HTTP Range download
      const payload = Buffer.from("0123456789abcdefghijklmnopqrstuvwxyz");
      const fullSha = createHash("sha256").update(payload).digest("hex");

      const initRes = await fetch(`${url}/api/artifacts/init`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          ...authHeaders("POST", "/api/artifacts/init"),
        },
        body: JSON.stringify({
          filename: "test.bin",
          sizeBytes: payload.byteLength,
          sha256: fullSha,
        }),
      });
      expect(initRes.status).toBe(201);
      const { artifactId } = (await initRes.json()) as { artifactId: string };

      const chunk0 = payload.subarray(0, 16);
      const chunk1 = payload.subarray(16);
      for (const [idx, chunk] of [chunk0, chunk1].entries()) {
        const p = `/api/artifacts/${artifactId}/chunks/${idx}`;
        const cSha = createHash("sha256").update(chunk).digest("hex");
        const putRes = await fetch(`${url}${p}`, {
          method: "PUT",
          headers: { ...authHeaders("PUT", p), "x-chunk-sha256": cSha },
          body: chunk,
        });
        expect(putRes.status).toBe(200);
      }

      const finPath = `/api/artifacts/${artifactId}/finalize`;
      const finRes = await fetch(`${url}${finPath}`, {
        method: "POST",
        headers: { "content-type": "application/json", ...authHeaders("POST", finPath) },
        body: JSON.stringify({ totalChunks: 2, sha256: fullSha }),
      });
      expect(finRes.status).toBe(200);

      // Range request for bytes 10..19
      const dlPath = `/api/artifacts/${artifactId}`;
      const rangeRes = await fetch(`${url}${dlPath}`, {
        headers: { ...authHeaders("GET", dlPath), range: "bytes=10-19" },
      });
      expect(rangeRes.status).toBe(206);
      expect(rangeRes.headers.get("content-range")).toBe(`bytes 10-19/${payload.byteLength}`);
      const slice = Buffer.from(await rangeRes.arrayBuffer());
      expect(slice.toString("utf8")).toBe("abcdefghij");
    } finally {
      await server.close();
    }
  });

  it("handles worker registration, task assignment, and heartbeat-loss task reassignment", async () => {
    const dir = makeTempDir();
    const server = new CoordinatorServer({
      dataDir: dir,
      logger: silentLogger,
      heartbeatTimeoutMs: 1200,
    });
    const { url } = await server.listen(0, "127.0.0.1");

    try {
      const room = server.rooms.createRoom("recovery-room");
      const wsUrl = url.replace("http://", "ws://") + "/ws";

      const connectMockWorker = async (workerId: string) => {
        const ts = Math.floor(Date.now() / 1000);
        const sig = computeRequestSignature(room.secret, "GET", "/ws", ts, room.roomId);
        const ws = new WebSocket(wsUrl, {
          headers: {
            "x-sharedots-room": room.roomId,
            "x-sharedots-ts": String(ts),
            "x-sharedots-sig": sig,
          },
        });
        await new Promise<void>((res, rej) => {
          ws.once("open", () => res());
          ws.once("error", rej);
        });
        const assigned: string[] = [];
        ws.on("message", (data: Buffer) => {
          const env = decodeEnvelope(data);
          if (env.type === "task.assign") {
            const m = (env.payload as { manifest: { taskId: string } }).manifest;
            assigned.push(m.taskId);
          }
        });
        const reg = createEnvelope("worker.register", workerId, {
          roomId: room.roomId,
          daemonVersion: "0.1.0",
          capabilities: {
            workerId,
            hostname: workerId,
            operatingSystem: "linux",
            architecture: "x86_64",
            cpu: { model: "Mock CPU", cores: 4, utilization: 5 },
            memory: { total: 8 * 1024 ** 3, available: 6 * 1024 ** 3, utilization: 25 },
            gpus: [],
            supportedRuntimes: ["python"],
            status: "online",
            limits: { gpuEnabled: false },
          },
        });
        ws.send(encodeEnvelope(reg));
        await new Promise((r) => setTimeout(r, 80));
        return { ws, assigned };
      };

      const w1 = await connectMockWorker("worker-a");
      const w2 = await connectMockWorker("worker-b");

      const job = server.jobs.submitJob(room.roomId, {
        specVersion: 1,
        name: "recovery-test",
        runtime: "python",
        execution: { strategy: "task-parallel", workers: "auto" },
        resources: { cpu: 2, memory: "512MB", gpu: "none" },
        entrypoint: "main.py",
        tasks: [
          { index: 0, entrypoint: "main.py", args: [], env: {}, inputs: [], outputFilename: "o0.bin" },
        ],
      });

      await new Promise((r) => setTimeout(r, 100));
      // Deterministic tie-breaker assigns task 0 to worker-a first
      expect(w1.assigned).toHaveLength(1);
      expect(server.scheduler.listReservations("worker-a")).toHaveLength(1);

      // Kill worker-a abruptly -> reservation released and reassigned to worker-b!
      w1.ws.terminate();
      await new Promise((r) => setTimeout(r, 200));

      expect(server.scheduler.listReservations("worker-a")).toHaveLength(0);
      expect(w2.assigned).toHaveLength(1);
      expect(w2.assigned[0]).toBe(w1.assigned[0]);
      const updated = server.jobs.getJobDetail(job.jobId)!;
      expect(updated.tasks[0]!.workerId).toBe("worker-b");
      expect(updated.tasks[0]!.attempt).toBe(2);

      w2.ws.close();
    } finally {
      await server.close();
    }
  });

  it("enforces optional SHAREDOTS_API_KEY on read endpoints and evicts expired artifacts via TTL", async () => {
    const dir = makeTempDir();
    const server = new CoordinatorServer({
      dataDir: dir,
      logger: silentLogger,
      apiKey: "super-admin-key",
    });
    const { url } = await server.listen(0, "127.0.0.1");

    try {
      // /api/health remains public
      const health = await fetch(`${url}/api/health`);
      expect(health.status).toBe(200);

      // /api/overview requires API key when configured
      const unauthOverview = await fetch(`${url}/api/overview`);
      expect(unauthOverview.status).toBe(401);

      const authOverview = await fetch(`${url}/api/overview`, {
        headers: { "x-sharedots-api-key": "super-admin-key" },
      });
      expect(authOverview.status).toBe(200);

      // TTL eviction removes expired artifacts and unreferenced blobs
      const room = server.rooms.createRoom("ttl-room");
      const art = server.artifacts.put({
        roomId: room.roomId,
        filename: "ephemeral.bin",
        data: Buffer.from("temporary payload"),
      });
      expect(server.artifacts.stat(art.artifactId)).not.toBeNull();
      const evicted = server.artifacts.evictExpired(1000, Date.now() + 5000);
      expect(evicted).toBe(1);
      expect(server.artifacts.stat(art.artifactId)).toBeNull();
    } finally {
      await server.close();
    }
  });
});
