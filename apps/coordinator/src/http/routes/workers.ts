import type { ServerResponse } from "node:http";
import { COORDINATOR_ROUTES } from "@sharedots/protocol";
import type { ResourceScheduler } from "../../scheduler/scheduler.js";
import type { WorkerRegistry } from "../../workers/worker-registry.js";
import { sendJson } from "../responder.js";

export interface WorkerRouteContext {
  workers: WorkerRegistry;
  scheduler: ResourceScheduler;
}

export function handleWorkerRoutes(
  ctx: WorkerRouteContext,
  res: ServerResponse,
  method: string,
  pathname: string,
  url: URL,
): boolean {
  if (method === "GET" && pathname === COORDINATOR_ROUTES.WORKERS) {
    const roomId = url.searchParams.get("roomId") ?? undefined;
    const list = ctx.workers.list(roomId).map((w) => ({
      ...w,
      capacity: ctx.scheduler.computeCapacity(w),
    }));
    sendJson(res, 200, { workers: list });
    return true;
  }

  const workerMatch = /^\/api\/workers\/([^/]+)$/.exec(pathname);
  if (workerMatch) {
    const workerId = decodeURIComponent(workerMatch[1]!);
    if (method === "GET") {
      const worker = ctx.workers.get(workerId);
      if (!worker) {
        sendJson(res, 404, { error: "Worker not found" });
        return true;
      }
      sendJson(res, 200, {
        ...worker,
        capacity: ctx.scheduler.computeCapacity(worker),
      });
      return true;
    }
    if (method === "DELETE") {
      const removed = ctx.workers.removeWorker(workerId);
      sendJson(res, removed ? 200 : 404, { ok: removed });
      return true;
    }
  }

  return false;
}
