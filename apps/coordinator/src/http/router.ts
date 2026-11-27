import type { IncomingMessage, ServerResponse } from "node:http";
import { COORDINATOR_ROUTES } from "@sharedots/protocol";
import type { Logger } from "pino";
import type { ArtifactStore } from "../artifacts/artifact-store.js";
import type { JobManager } from "../jobs/job-manager.js";
import type { DaemonLogStore } from "../logs/daemon-log-store.js";
import type { RoomManager } from "../rooms/room-manager.js";
import type { ResourceScheduler } from "../scheduler/scheduler.js";
import type { WorkerRegistry } from "../workers/worker-registry.js";
import { applyCorsHeaders, handleRouteError, sendJson } from "./responder.js";
import { handleArtifactRoutes } from "./routes/artifacts.js";
import { handleJobRoutes } from "./routes/jobs.js";
import { handleRoomRoutes } from "./routes/rooms.js";
import { handleProtectedSystemRoutes, handleSystemRoutes } from "./routes/system.js";
import { handleWorkerRoutes } from "./routes/workers.js";

export interface CoordinatorRouterDeps {
  isTls: boolean;
  apiKey?: string;
  benchResultsDir: string;
  rooms: RoomManager;
  workers: WorkerRegistry;
  scheduler: ResourceScheduler;
  artifacts: ArtifactStore;
  jobs: JobManager;
  daemonLogs: DaemonLogStore;
  logger: Logger;
}

export async function routeCoordinatorHttp(
  deps: CoordinatorRouterDeps,
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  applyCorsHeaders(res);
  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }

  const method = (req.method ?? "GET").toUpperCase();
  const url = new URL(req.url ?? "/", "http://localhost");
  const pathname = url.pathname;

  try {
    if (handleSystemRoutes(deps, req, res, method, pathname)) return;

    // Optional API key protection for read/management endpoints when SHAREDOTS_API_KEY is set
    if (
      deps.apiKey &&
      !pathname.startsWith("/api/artifacts") &&
      !(method === "POST" && pathname === COORDINATOR_ROUTES.JOBS) &&
      !pathname.endsWith("/cancel")
    ) {
      const headerKey =
        (req.headers["x-sharedots-api-key"] as string | undefined) ??
        (typeof req.headers.authorization === "string" &&
        req.headers.authorization.toLowerCase().startsWith("bearer ")
          ? req.headers.authorization.slice(7).trim()
          : undefined);
      if (headerKey !== deps.apiKey) {
        sendJson(res, 401, {
          code: "AUTH_FAILED",
          error: "Missing or invalid SHAREDOTS_API_KEY",
        });
        return;
      }
    }

    if (handleProtectedSystemRoutes(deps, res, method, pathname)) return;
    if (await handleRoomRoutes(deps, req, res, method, pathname)) return;
    if (handleWorkerRoutes(deps, res, method, pathname, url)) return;
    if (await handleJobRoutes(deps, req, res, method, pathname, url)) return;
    if (await handleArtifactRoutes(deps, req, res, method, pathname, url)) return;

    sendJson(res, 404, { error: `Route not found: ${method} ${pathname}` });
  } catch (err) {
    handleRouteError(err, res, deps.logger, method, pathname);
  }
}
