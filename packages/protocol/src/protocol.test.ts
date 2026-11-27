import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  computeRequestSignature,
  decodeEnvelope,
  encodeEnvelope,
  signTaskManifest,
  verifyRequestSignature,
  verifyTaskManifestSignature,
} from "./codec.js";
import { decodeInviteCode, encodeInviteCode } from "./invite.js";
import { createEnvelope, validateEnvelope } from "./messages.js";
import { COORDINATOR_ROUTES } from "./routes.js";
import {
  JobSpecSchema,
  MAX_CONTROL_FRAME_BYTES,
  SystemTelemetrySchema,
  WorkerHeartbeatPayloadSchema,
  parseMemoryBytes,
} from "./schemas.js";
import { SharedotsProtocolError, type TaskManifest } from "./types.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const fixturesDir = resolve(__dirname, "../fixtures");

describe("@sharedots/protocol", () => {
  it("parses human-readable and numeric memory specifications", () => {
    expect(parseMemoryBytes("4GB")).toBe(4 * 1024 ** 3);
    expect(parseMemoryBytes("512MB")).toBe(512 * 1024 ** 2);
    expect(parseMemoryBytes("1.5 GB")).toBe(Math.floor(1.5 * 1024 ** 3));
    expect(parseMemoryBytes(1048576)).toBe(1048576);
    expect(() => parseMemoryBytes("invalid")).toThrow();
  });

  it("validates versioned JobSpec and enforces defaults", () => {
    const parsed = JobSpecSchema.parse({
      specVersion: 1,
      name: "matrix-computation",
      runtime: "python",
      execution: { strategy: "task-parallel", workers: "auto" },
      resources: { cpu: 4, memory: "4GB", gpu: "optional" },
    });
    expect(parsed.timeoutSec).toBe(600);
    expect(parsed.retry.maxAttempts).toBe(3);
    expect(parsed.priority).toBe(50);
  });

  it("round-trips MessagePack envelopes with useRecords: false and strips undefined extensions", () => {
    const env = createEnvelope("error", "coordinator", {
      code: "INVALID_MESSAGE",
      message: "test",
      refId: undefined,
    });
    const bytes = encodeEnvelope(env);
    // Must not contain msgpackr undefined fixext1 (0xd4 0x00 0x00)
    expect(Buffer.from(bytes).includes(Buffer.from([0xd4, 0x00, 0x00]))).toBe(false);
    const decoded = decodeEnvelope(bytes);
    expect(decoded.type).toBe("error");
    expect((decoded.payload as Record<string, unknown>).code).toBe("INVALID_MESSAGE");
  });

  it("round-trips MessagePack envelopes with useRecords: false", () => {
    const env = createEnvelope("worker.heartbeat", "w-1", {
      workerId: "w-1",
      roomId: "room-1",
      status: "online",
      cpuUtilization: 15.5,
      memoryAvailable: 8_000_000_000,
      memoryUtilization: 33.2,
      gpuUtilizations: [],
      activeTaskIds: [],
    });
    const bytes = encodeEnvelope(env);
    const decoded = decodeEnvelope(bytes);
    expect(decoded).toEqual(env);
  });

  it("enforces 256 KB max control-plane frame size on encode and decode", () => {
    const hugeLine = "x".repeat(MAX_CONTROL_FRAME_BYTES + 1024);
    const env = createEnvelope("job.log", "w-1", {
      jobId: "j-1",
      taskId: "t-1",
      workerId: "w-1",
      stream: "stdout",
      line: hugeLine,
      ts: Date.now(),
    });
    expect(() => encodeEnvelope(env)).toThrowError(SharedotsProtocolError);
    try {
      encodeEnvelope(env);
    } catch (err) {
      expect((err as SharedotsProtocolError).code).toBe("FRAME_TOO_LARGE");
    }

    const oversizedBuffer = new Uint8Array(MAX_CONTROL_FRAME_BYTES + 1);
    expect(() => decodeEnvelope(oversizedBuffer)).toThrowError(SharedotsProtocolError);
  });

  it("rejects unsupported protocol versions explicitly", () => {
    const bad = {
      v: 99,
      id: "id-1",
      ts: Date.now(),
      from: "worker-1",
      type: "ack",
      payload: { refId: "a", ok: true },
    };
    try {
      validateEnvelope(bad);
      expect.unreachable("should have thrown");
    } catch (err) {
      expect(err).toBeInstanceOf(SharedotsProtocolError);
      expect((err as SharedotsProtocolError).code).toBe("UNSUPPORTED_PROTOCOL_VERSION");
    }
  });

  it("signs and verifies HMAC-SHA256 requests and task manifests", () => {
    const secret = "super-secret-room-key-0123456789";
    const nowSec = Math.floor(Date.now() / 1000);
    const sig = computeRequestSignature(secret, "POST", "/api/jobs", nowSec, "room-1");
    expect(verifyRequestSignature(secret, "POST", "/api/jobs", nowSec, "room-1", sig)).toBe(true);
    expect(verifyRequestSignature(secret, "GET", "/api/jobs", nowSec, "room-1", sig)).toBe(false);
    expect(verifyRequestSignature(secret, "POST", "/api/jobs", nowSec - 999, "room-1", sig)).toBe(
      false,
    );

    const manifest: TaskManifest = {
      jobId: "j-1",
      taskId: "t-1",
      roomId: "room-1",
      attempt: 1,
      runtime: "python",
      entrypoint: "main.py",
      args: ["--n", "4"],
      env: { FOO: "bar" },
      inputs: [],
      outputFilename: "out.npy",
      timeoutSec: 120,
      resources: { cpu: 2, memoryBytes: 1024 * 1024 * 512, gpu: "none" },
    };
    const mSig = signTaskManifest(secret, manifest);
    expect(verifyTaskManifestSignature(secret, manifest, mSig)).toBe(true);
    expect(
      verifyTaskManifestSignature(secret, { ...manifest, entrypoint: "evil.py" }, mSig),
    ).toBe(false);
  });

  it("round-trips all generated golden MessagePack fixtures", () => {
    const names = [
      "envelope-register",
      "envelope-heartbeat",
      "envelope-task-assign",
      "envelope-task-completed",
      "envelope-ack",
      "envelope-error",
    ];
    for (const name of names) {
      const msgpackPath = resolve(fixturesDir, `${name}.msgpack`);
      const jsonPath = resolve(fixturesDir, `${name}.json`);
      if (!existsSync(msgpackPath)) {
        continue;
      }
      const bytes = readFileSync(msgpackPath);
      const expected = JSON.parse(readFileSync(jsonPath, "utf8"));
      const decoded = decodeEnvelope(bytes);
      expect(decoded).toEqual(expected);
    }
  });

  describe("Unified Invite Code", () => {
    it("encodes and decodes invite code correctly", () => {
      const code = encodeInviteCode("http://100.84.12.9:4000", "room_test123", "sec_token456");
      expect(code.startsWith("sd_join_")).toBe(true);

      const decoded = decodeInviteCode(code);
      expect(decoded).toEqual({
        coordinatorUrl: "http://100.84.12.9:4000",
        roomId: "room_test123",
        token: "sec_token456",
      });
    });

    it("handles trailing slashes, surrounding whitespace and URL embedding", () => {
      const code = encodeInviteCode("http://localhost:4000///", " room_abc ", " sec_xyz ");
      expect(code.startsWith("sd_join_")).toBe(true);

      // Embedded in URL
      const embedded = `https://dashboard.sharedots.net/#/join?code=${code}`;
      const decoded = decodeInviteCode(`  ${embedded}  \n`);
      expect(decoded).toEqual({
        coordinatorUrl: "http://localhost:4000",
        roomId: "room_abc",
        token: "sec_xyz",
      });

      // Legacy standard base64 sd_join_ payload (with +, /, =)
      const legacyBase64 = Buffer.from(
        JSON.stringify({ c: "https://coord.example.com", r: "room+legacy/1", t: "sec_123==" }),
      ).toString("base64");
      expect(decodeInviteCode(`sd_join_${legacyBase64}`)).toEqual({
        coordinatorUrl: "https://coord.example.com",
        roomId: "room+legacy/1",
        token: "sec_123==",
      });

      // Dashboard query URL without sd_join_ token
      const queryUrl =
        "https://sharedots.vercel.app/dashboard?room=room_u1&token=sec_u2&coordinator=https%3A%2F%2Fcoord.example.com%2F";
      expect(decodeInviteCode(queryUrl)).toEqual({
        coordinatorUrl: "https://coord.example.com",
        roomId: "room_u1",
        token: "sec_u2",
      });
    });

    it("returns null on malformed or invalid invite codes", () => {
      expect(decodeInviteCode("")).toBeNull();
      expect(decodeInviteCode("invalid_code")).toBeNull();
      expect(decodeInviteCode("sd_join_!@#$%")).toBeNull();
      // Valid base64 but invalid JSON structure
      const invalidJsonB64 = Buffer.from(JSON.stringify({ c: "http://localhost:4000" })).toString("base64url");
      expect(decodeInviteCode(`sd_join_${invalidJsonB64}`)).toBeNull();
    });
  });

  it("validates SystemTelemetrySchema and coordinator route constants", () => {
    expect(COORDINATOR_ROUTES.DAEMON_LOGS).toBe("/api/daemon-logs");
    const telemetry = SystemTelemetrySchema.parse({
      uptimeSec: 1234,
      loadAvg: [0.5, 0.4, 0.3],
      processes: [{ pid: 42, name: "python3", cpuPct: 24.5, memoryMb: 512, role: "python-runtime" }],
      services: [{ name: "sharedots-node-worker", status: "running", detail: "PID 42" }],
      gpuAdapters: [{ name: "RTX 4060", kind: "dedicated", utilizationPct: 40, vramUsedMb: 1024, vramTotalMb: 8192 }],
      network: { connectionType: "wifi", signalPct: 88, rxKbps: 1200, txKbps: 800 },
      disk: { activePct: 12, readKbps: 450, writeKbps: 120 },
      taskManager: { cpuClockMhz: 3400, processCount: 180, threadCount: 2400 },
    });
    const hb = WorkerHeartbeatPayloadSchema.parse({
      workerId: "w-telemetry",
      roomId: "room-1",
      status: "online",
      cpuUtilization: 18,
      memoryAvailable: 8_000_000_000,
      memoryUtilization: 50,
      systemTelemetry: telemetry,
    });
    expect(hb.systemTelemetry?.processes?.[0]?.name).toBe("python3");
  });
});
