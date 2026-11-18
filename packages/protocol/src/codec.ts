import { createHmac, timingSafeEqual } from "node:crypto";
import { Packr } from "msgpackr";
import { MAX_CONTROL_FRAME_BYTES } from "./schemas.js";
import { validateEnvelope } from "./messages.js";
import { SharedotsProtocolError, type MessageEnvelope, type TaskManifest } from "./types.js";

const packr = new Packr({
  useRecords: false,
  structuredClone: false,
  mapsAsObjects: true,
  int64AsType: "number",
});

function stripUndefined(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(stripUndefined);
  }
  if (value !== null && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out;
  }
  return value;
}

export function encodeEnvelope(envelope: MessageEnvelope): Uint8Array {
  const validated = validateEnvelope(envelope);
  const encoded = packr.pack(stripUndefined(validated));
  if (encoded.byteLength > MAX_CONTROL_FRAME_BYTES) {
    throw new SharedotsProtocolError(
      "FRAME_TOO_LARGE",
      `Encoded control frame (${encoded.byteLength} bytes) exceeds 256 KB limit (${MAX_CONTROL_FRAME_BYTES} bytes)`,
      { sizeBytes: encoded.byteLength, maxBytes: MAX_CONTROL_FRAME_BYTES },
    );
  }
  return encoded;
}

export function decodeEnvelope(data: Uint8Array | Buffer): MessageEnvelope {
  if (data.byteLength > MAX_CONTROL_FRAME_BYTES) {
    throw new SharedotsProtocolError(
      "FRAME_TOO_LARGE",
      `Incoming control frame (${data.byteLength} bytes) exceeds 256 KB limit (${MAX_CONTROL_FRAME_BYTES} bytes)`,
      { sizeBytes: data.byteLength, maxBytes: MAX_CONTROL_FRAME_BYTES },
    );
  }
  let decoded: unknown;
  try {
    decoded = packr.unpack(data);
  } catch (err) {
    throw new SharedotsProtocolError(
      "INVALID_MESSAGE",
      `Failed to decode MessagePack frame: ${err instanceof Error ? err.message : String(err)}`,
    );
  }
  return validateEnvelope(decoded);
}

/**
 * Deterministic canonical JSON serialization with lexicographically sorted object keys
 * so TypeScript and Rust produce identical HMAC-SHA256 digests.
 */
export function canonicalJson(value: unknown): string {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalJson(item)).join(",")}]`;
  }
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj)
    .filter((k) => obj[k] !== undefined)
    .sort();
  const entries = keys.map((k) => `${JSON.stringify(k)}:${canonicalJson(obj[k])}`);
  return `{${entries.join(",")}}`;
}

export function computeRequestSignature(
  roomSecret: string,
  method: string,
  path: string,
  timestampSec: number | string,
  roomId: string,
): string {
  const canonical = `${method.toUpperCase()}\n${path}\n${String(timestampSec)}\n${roomId}`;
  return createHmac("sha256", roomSecret).update(canonical, "utf8").digest("hex");
}

export function verifyRequestSignature(
  roomSecret: string,
  method: string,
  path: string,
  timestampSec: number | string,
  roomId: string,
  signatureHex: string,
  maxSkewSec = 300,
): boolean {
  const ts = Number(timestampSec);
  if (!Number.isFinite(ts)) return false;
  const nowSec = Math.floor(Date.now() / 1000);
  if (Math.abs(nowSec - ts) > maxSkewSec) {
    return false;
  }
  const expected = computeRequestSignature(roomSecret, method, path, ts, roomId);
  return safeHexEqual(expected, signatureHex);
}

export function canonicalManifestString(manifest: TaskManifest): string {
  const sortedInputs = [...manifest.inputs]
    .sort((a, b) => `${a.artifactId}:${a.filename}`.localeCompare(`${b.artifactId}:${b.filename}`))
    .map((i) => `${i.artifactId}:${i.filename}:${i.sha256.toLowerCase()}:${i.sizeBytes}`)
    .join(",");
  const sortedEnv = Object.keys(manifest.env)
    .sort()
    .map((k) => `${k}=${manifest.env[k] ?? ""}`)
    .join(",");
  return [
    "sharedots-task-manifest-v1",
    `jobId=${manifest.jobId}`,
    `taskId=${manifest.taskId}`,
    `roomId=${manifest.roomId}`,
    `attempt=${manifest.attempt}`,
    `runtime=${manifest.runtime}`,
    `entrypoint=${manifest.entrypoint}`,
    `args=${manifest.args.join("\u001f")}`,
    `env=${sortedEnv}`,
    `inputs=${sortedInputs}`,
    `outputFilename=${manifest.outputFilename}`,
    `timeoutSec=${manifest.timeoutSec}`,
  ].join("\n");
}

export function signTaskManifest(roomSecret: string, manifest: TaskManifest): string {
  const canonical = canonicalManifestString(manifest);
  return createHmac("sha256", roomSecret).update(canonical, "utf8").digest("hex");
}

export function verifyTaskManifestSignature(
  roomSecret: string,
  manifest: TaskManifest,
  signatureHex: string,
): boolean {
  const expected = signTaskManifest(roomSecret, manifest);
  return safeHexEqual(expected, signatureHex);
}

export function safeHexEqual(a: string, b: string): boolean {
  if (typeof a !== "string" || typeof b !== "string") return false;
  const normA = a.toLowerCase();
  const normB = b.toLowerCase();
  if (normA.length !== normB.length || normA.length % 2 !== 0) return false;
  try {
    const bufA = Buffer.from(normA, "hex");
    const bufB = Buffer.from(normB, "hex");
    if (bufA.length !== bufB.length) return false;
    return timingSafeEqual(bufA, bufB);
  } catch {
    return false;
  }
}
