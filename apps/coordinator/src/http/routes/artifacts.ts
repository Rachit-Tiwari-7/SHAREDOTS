import type { IncomingMessage, ServerResponse } from "node:http";
import { COORDINATOR_ROUTES } from "@sharedots/protocol";
import type { ArtifactStore } from "../../artifacts/artifact-store.js";
import type { RoomManager } from "../../rooms/room-manager.js";
import { readJsonBody, readRawBody, requireRoomAuth, sendJson } from "../responder.js";

export interface ArtifactRouteContext {
  rooms: RoomManager;
  artifacts: ArtifactStore;
}

export async function handleArtifactRoutes(
  ctx: ArtifactRouteContext,
  req: IncomingMessage,
  res: ServerResponse,
  method: string,
  pathname: string,
  url: URL,
): Promise<boolean> {
  if (!pathname.startsWith("/api/artifacts")) {
    return false;
  }

  const auth = requireRoomAuth(ctx.rooms, req, method, pathname);
  if (!auth.ok) {
    sendJson(res, 401, { code: "AUTH_FAILED", error: auth.reason });
    return true;
  }

  if (method === "POST" && pathname === COORDINATOR_ROUTES.ARTIFACTS_INIT) {
    const body = await readJsonBody(req);
    const resInit = ctx.artifacts.initChunkedUpload({
      roomId: auth.room.roomId,
      jobId: typeof body.jobId === "string" ? body.jobId : null,
      filename: String(body.filename ?? "artifact.bin"),
      sizeBytes: Number(body.sizeBytes ?? 0),
      sha256: String(body.sha256 ?? ""),
    });
    sendJson(res, 201, resInit);
    return true;
  }

  const chunkMatch = /^\/api\/artifacts\/([^/]+)\/chunks\/(\d+)$/.exec(pathname);
  if (method === "PUT" && chunkMatch) {
    const artifactId = decodeURIComponent(chunkMatch[1]!);
    const chunkIndex = Number.parseInt(chunkMatch[2]!, 10);
    const data = await readRawBody(req);
    const chunkSha = req.headers["x-chunk-sha256"] as string | undefined;
    ctx.artifacts.putChunk(artifactId, chunkIndex, data, chunkSha);
    sendJson(res, 200, { ok: true, chunkIndex, sizeBytes: data.byteLength });
    return true;
  }

  const finMatch = /^\/api\/artifacts\/([^/]+)\/finalize$/.exec(pathname);
  if (method === "POST" && finMatch) {
    const artifactId = decodeURIComponent(finMatch[1]!);
    const body = await readJsonBody(req);
    const ref = await ctx.artifacts.finalizeChunkedUpload(
      artifactId,
      Number(body.totalChunks ?? 1),
      typeof body.sha256 === "string" ? body.sha256 : undefined,
    );
    sendJson(res, 200, ref);
    return true;
  }

  if (method === "POST" && pathname === COORDINATOR_ROUTES.ARTIFACTS_UPLOAD) {
    const filename = url.searchParams.get("filename") ?? "artifact.bin";
    const jobId = url.searchParams.get("jobId") ?? null;
    const shared = url.searchParams.get("shared") === "true";
    const expectedSha = req.headers["x-sha256"] as string | undefined;
    const data = await readRawBody(req);
    const ref = ctx.artifacts.put({
      roomId: auth.room.roomId,
      jobId,
      filename,
      data,
      expectedSha256: expectedSha,
      shared,
    });
    sendJson(res, 201, ref);
    return true;
  }

  const artifactStatMatch = /^\/api\/artifacts\/([^/]+)\/stat$/.exec(pathname);
  if (method === "GET" && artifactStatMatch) {
    const artifactId = decodeURIComponent(artifactStatMatch[1]!);
    const meta = ctx.artifacts.stat(artifactId);
    if (!meta) {
      sendJson(res, 404, { error: "Artifact not found" });
      return true;
    }
    sendJson(res, 200, meta);
    return true;
  }

  const artifactMatch = /^\/api\/artifacts\/([^/]+)$/.exec(pathname);
  if (artifactMatch) {
    const artifactId = decodeURIComponent(artifactMatch[1]!);
    if (method === "GET") {
      ctx.artifacts.serveHttpDownload(artifactId, req, res);
      return true;
    }
    if (method === "DELETE") {
      const deleted = ctx.artifacts.delete(artifactId);
      sendJson(res, deleted ? 200 : 404, { ok: deleted });
      return true;
    }
  }

  return false;
}
