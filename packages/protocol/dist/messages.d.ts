import { PAYLOAD_SCHEMAS } from "./schemas.js";
import { type MessageEnvelope, type MessageType } from "./types.js";
import type { z } from "zod";
export type PayloadFor<T extends MessageType> = z.infer<(typeof PAYLOAD_SCHEMAS)[T]>;
export declare function createEnvelope<T extends MessageType>(type: T, from: string, payload: PayloadFor<T>, options?: {
    id?: string;
    ts?: number;
    v?: number;
}): MessageEnvelope;
export declare function validateEnvelope(raw: unknown): MessageEnvelope;
export declare function parsePayload<T extends MessageType>(type: T, payload: Record<string, unknown>): PayloadFor<T>;
//# sourceMappingURL=messages.d.ts.map