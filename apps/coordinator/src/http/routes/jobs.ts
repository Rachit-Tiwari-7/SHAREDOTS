import type { IncomingMessage, ServerResponse } from "node:http";
import { COORDINATOR_ROUTES } from "@sharedots/protocol";
import type { JobManager } from "../../jobs/job-manager.js";
import type { DaemonLogStore } from "../../logs/daemon-log-store.js";
import type { RoomManager } from "../../rooms/room-manager.js";
import { readJsonBody, requireRoomAuth, sendJson } from "../responder.js";

export interface JobRouteContext {
  rooms: RoomManager;
  jobs: JobManager;
  daemonLogs: DaemonLogStore;
}

export async function handleJobRoutes(
  ctx: JobRouteContext,
  req: IncomingMessage,
  res: ServerResponse,
  method: string,
  pathname: string,
  url: URL,
): Promise<boolean> {
  if (method === "POST" && pathname === COORDINATOR_ROUTES.JOBS) {
    const auth = requireRoomAuth(ctx.rooms, req, method, pathname);
    if (!auth.ok) {
      sendJson(res, 401, { code: "AUTH_FAILED", error: auth.reason });
      return true;
    }
    const body = await readJsonBody(req);
    const spec = body.spec ?? body;
    const detail = ctx.jobs.submitJob(auth.room.roomId, spec);
    sendJson(res, 201, detail);
    return true;
  }

  if (method === "GET" && pathname === COORDINATOR_ROUTES.JOBS) {
    const roomId = url.searchParams.get("roomId") ?? undefined;
    sendJson(res, 200, { jobs: ctx.jobs.listJobs(roomId) });
    return true;
  }

  const jobCancelMatch = /^\/api\/jobs\/([^/]+)\/cancel$/.exec(pathname);
  if (method === "POST" && jobCancelMatch) {
    const auth = requireRoomAuth(ctx.rooms, req, method, pathname);
    if (!auth.ok) {
      sendJson(res, 401, { code: "AUTH_FAILED", error: auth.reason });
      return true;
    }
    const jobId = decodeURIComponent(jobCancelMatch[1]!);
    const body = await readJsonBody(req).catch((): Record<string, unknown> => ({}));
    const detail = ctx.jobs.cancelJob(
      jobId,
      typeof body.reason === "string" ? body.reason : "Cancelled by client",
    );
    if (!detail) {
      sendJson(res, 404, { code: "JOB_NOT_FOUND", error: "Job not found" });
      return true;
    }
    sendJson(res, 200, detail);
    return true;
  }

  if (method === "POST" && pathname === COORDINATOR_ROUTES.DAEMON_LOGS) {
    const auth = requireRoomAuth(ctx.rooms, req, method, pathname);
    if (!auth.ok) {
      sendJson(res, 401, { code: "AUTH_FAILED", error: auth.reason });
      return true;
    }
    const body = await readJsonBody(req);
    const entries = Array.isArray(body.logs) ? body.logs : [];
    ctx.daemonLogs.append(auth.room.roomId, entries);
    sendJson(res, 200, { ok: true, count: entries.length });
    return true;
  }

  if (method === "GET" && pathname === COORDINATOR_ROUTES.LOGS) {
    const rawLimit = Number(url.searchParams.get("limit") ?? 500);
    const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 2000) : 500;
    const jobIdFilter = url.searchParams.get("jobId") ?? undefined;
    const logs = jobIdFilter
      ? ctx.jobs.getJobLogs(jobIdFilter, limit)
      : ctx.jobs.getRecentLogs(limit);
    const daemonLogs = jobIdFilter ? [] : ctx.daemonLogs.list(limit);
    sendJson(res, 200, { logs, daemonLogs });
    return true;
  }

  const jobLogsMatch = /^\/api\/jobs\/([^/]+)\/logs$/.exec(pathname);
  if (method === "GET" && jobLogsMatch) {
    const jobId = decodeURIComponent(jobLogsMatch[1]!);
    const limit = Number(url.searchParams.get("limit") ?? 500);
    sendJson(res, 200, { logs: ctx.jobs.getJobLogs(jobId, limit) });
    return true;
  }

  const jobMatch = /^\/api\/jobs\/([^/]+)$/.exec(pathname);
  if (method === "GET" && jobMatch) {
    const jobId = decodeURIComponent(jobMatch[1]!);
    const detail = ctx.jobs.getJobDetail(jobId);
    if (!detail) {
      sendJson(res, 404, { code: "JOB_NOT_FOUND", error: "Job not found" });
      return true;
    }
    sendJson(res, 200, detail);
    return true;
  }

  return false;
}
