import { type MessageEnvelope, type TaskManifest } from "./types.js";
export declare function encodeEnvelope(envelope: MessageEnvelope): Uint8Array;
export declare function decodeEnvelope(data: Uint8Array | Buffer): MessageEnvelope;
/**
 * Deterministic canonical JSON serialization with lexicographically sorted object keys
 * so TypeScript and Rust produce identical HMAC-SHA256 digests.
 */
export declare function canonicalJson(value: unknown): string;
export declare function computeRequestSignature(roomSecret: string, method: string, path: string, timestampSec: number | string, roomId: string): string;
export declare function verifyRequestSignature(roomSecret: string, method: string, path: string, timestampSec: number | string, roomId: string, signatureHex: string, maxSkewSec?: number): boolean;
export declare function canonicalManifestString(manifest: TaskManifest): string;
export declare function signTaskManifest(roomSecret: string, manifest: TaskManifest): string;
export declare function verifyTaskManifestSignature(roomSecret: string, manifest: TaskManifest, signatureHex: string): boolean;
export declare function safeHexEqual(a: string, b: string): boolean;
//# sourceMappingURL=codec.d.ts.map