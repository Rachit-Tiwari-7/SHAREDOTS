import { randomUUID } from "node:crypto";
import {
  MessageEnvelopeSchema,
  PAYLOAD_SCHEMAS,
  PROTOCOL_VERSION,
  SUPPORTED_PROTOCOL_VERSIONS,
} from "./schemas.js";
import { SharedotsProtocolError, type MessageEnvelope, type MessageType } from "./types.js";
import type { z } from "zod";

export type PayloadFor<T extends MessageType> = z.infer<(typeof PAYLOAD_SCHEMAS)[T]>;

export function createEnvelope<T extends MessageType>(
  type: T,
  from: string,
  payload: PayloadFor<T>,
  options?: { id?: string; ts?: number; v?: number },
): MessageEnvelope {
  const schema = PAYLOAD_SCHEMAS[type];
  const parsedPayload = schema.parse(payload);
  return {
    v: options?.v ?? PROTOCOL_VERSION,
    id: options?.id ?? randomUUID(),
    ts: options?.ts ?? Date.now(),
    from,
    type,
    payload: parsedPayload as Record<string, unknown>,
  };
}

export function validateEnvelope(raw: unknown): MessageEnvelope {
  const result = MessageEnvelopeSchema.safeParse(raw);
  if (!result.success) {
    throw new SharedotsProtocolError("INVALID_MESSAGE", "Invalid message envelope", {
      issues: result.error.issues,
    });
  }
  const envelope = result.data;
  if (!(SUPPORTED_PROTOCOL_VERSIONS as readonly number[]).includes(envelope.v)) {
    throw new SharedotsProtocolError(
      "UNSUPPORTED_PROTOCOL_VERSION",
      `Protocol version ${envelope.v} is unsupported; supported: ${SUPPORTED_PROTOCOL_VERSIONS.join(", ")}`,
      {
        receivedVersion: envelope.v,
        supportedVersions: [...SUPPORTED_PROTOCOL_VERSIONS],
      },
    );
  }
  const payloadSchema = PAYLOAD_SCHEMAS[envelope.type];
  const payloadResult = payloadSchema.safeParse(envelope.payload);
  if (!payloadResult.success) {
    throw new SharedotsProtocolError(
      "INVALID_MESSAGE",
      `Invalid payload for message type "${envelope.type}"`,
      { issues: payloadResult.error.issues },
    );
  }
  return {
    ...envelope,
    payload: payloadResult.data as Record<string, unknown>,
  };
}

export function parsePayload<T extends MessageType>(
  type: T,
  payload: Record<string, unknown>,
): PayloadFor<T> {
  const schema = PAYLOAD_SCHEMAS[type];
  return schema.parse(payload) as PayloadFor<T>;
}
