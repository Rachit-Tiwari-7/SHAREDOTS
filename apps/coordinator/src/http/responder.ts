import type { IncomingMessage, ServerResponse } from "node:http";
import { SharedotsProtocolError } from "@sharedots/protocol";
import type { Logger } from "pino";
import type { RoomManager } from "../rooms/room-manager.js";

export function applyCorsHeaders(res: ServerResponse): void {
  res.setHeader("access-control-allow-origin", "*");
  res.setHeader("access-control-allow-methods", "GET,HEAD,POST,PUT,DELETE,OPTIONS");
  res.setHeader(
    "access-control-allow-headers",
    "content-type,authorization,x-sharedots-api-key,x-sharedots-room,x-sharedots-ts,x-sharedots-sig,x-chunk-sha256,x-sha256,range",
  );
}

export function sendJson(res: ServerResponse, status: number, body: unknown): void {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "content-length": Buffer.byteLength(payload),
  });
  res.end(payload);
}

export async function readRawBody(req: IncomingMessage): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
}

export async function readJsonBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  const raw = await readRawBody(req);
  if (raw.byteLength === 0) return {};
  return JSON.parse(raw.toString("utf8")) as Record<string, unknown>;
}

export function requireRoomAuth(
  rooms: RoomManager,
  req: IncomingMessage,
  method: string,
  pathname: string,
) {
  const roomId = req.headers["x-sharedots-room"] as string | undefined;
  const ts = req.headers["x-sharedots-ts"] as string | undefined;
  const sig = req.headers["x-sharedots-sig"] as string | undefined;
  return rooms.authenticateRequest(roomId, method, pathname, ts, sig);
}

export function handleRouteError(
  err: unknown,
  res: ServerResponse,
  logger: Logger,
  method: string,
  pathname: string,
): void {
  if (err instanceof SharedotsProtocolError) {
    const status =
      err.code === "NOT_IMPLEMENTED" ? 501 : err.code === "ROOM_NOT_FOUND" ? 404 : 400;
    sendJson(res, status, {
      code: err.code,
      error: err.message,
      details: err.details,
    });
    return;
  }

  const message = err instanceof Error ? err.message : String(err);
  const status = message.includes("ARTIFACT_CORRUPT") ? 400 : 500;
  logger.error({ method, pathname, err: message }, "HTTP handler error");
  sendJson(res, status, {
    code: message.includes("ARTIFACT_CORRUPT") ? "ARTIFACT_CORRUPT" : "INTERNAL_ERROR",
    error: message,
  });
}
