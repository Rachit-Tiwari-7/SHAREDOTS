import { existsSync, readdirSync, readFileSync } from "node:fs";
import type { IncomingMessage, ServerResponse } from "node:http";
import { join } from "node:path";
import { COORDINATOR_ROUTES } from "@sharedots/protocol";
import type { JobManager } from "../../jobs/job-manager.js";
import type { RoomManager } from "../../rooms/room-manager.js";
import type { ResourceScheduler } from "../../scheduler/scheduler.js";
import type { WorkerRegistry } from "../../workers/worker-registry.js";
import { sendJson } from "../responder.js";

export interface SystemRouteContext {
  isTls: boolean;
  apiKey?: string;
  benchResultsDir: string;
  rooms: RoomManager;
  workers: WorkerRegistry;
  scheduler: ResourceScheduler;
  jobs: JobManager;
}

export function handleSystemRoutes(
  ctx: SystemRouteContext,
  req: IncomingMessage,
  res: ServerResponse,
  method: string,
  pathname: string,
): boolean {
  if ((method === "GET" || method === "HEAD") && pathname === COORDINATOR_ROUTES.ROOT) {
    if (method === "HEAD") {
      res.writeHead(200, { "content-type": "application/json" });
      res.end();
      return true;
    }
    sendJson(res, 200, {
      name: "Sharedots Cluster Coordinator",
      version: "0.1.0",
      status: "online",
      docs: "https://github.com/Rachit-Tiwari-7/SHAREDOTS",
      endpoints: {
        health: COORDINATOR_ROUTES.HEALTH,
        overview: COORDINATOR_ROUTES.OVERVIEW,
        rooms: COORDINATOR_ROUTES.ROOMS,
        jobs: COORDINATOR_ROUTES.JOBS,
        logs: COORDINATOR_ROUTES.LOGS,
        benchmarks: COORDINATOR_ROUTES.BENCHMARKS,
      },
      ts: Date.now(),
    });
    return true;
  }

  if ((method === "GET" || method === "HEAD") && pathname === COORDINATOR_ROUTES.HEALTH) {
    if (method === "HEAD") {
      res.writeHead(200, { "content-type": "application/json" });
      res.end();
      return true;
    }
    sendJson(res, 200, {
      status: "ok",
      protocolVersion: 1,
      tls: ctx.isTls,
      apiKeyProtected: Boolean(ctx.apiKey),
      ts: Date.now(),
    });
    return true;
  }

  return false;
}

export function handleProtectedSystemRoutes(
  ctx: SystemRouteContext,
  res: ServerResponse,
  method: string,
  pathname: string,
): boolean {
  if (method === "GET" && pathname === COORDINATOR_ROUTES.OVERVIEW) {
    const rooms = ctx.rooms.listRooms();
    const workers = ctx.workers.list();
    const onlineWorkers = workers.filter((w) => w.status !== "offline");
    const jobs = ctx.jobs.listJobs();
    const totalCpuCores = onlineWorkers.reduce((s, w) => s + w.capabilities.cpu.cores, 0);
    const totalMemoryBytes = onlineWorkers.reduce((s, w) => s + w.capabilities.memory.total, 0);
    const availableMemoryBytes = onlineWorkers.reduce(
      (s, w) => s + w.capabilities.memory.available,
      0,
    );
    const totalGpus = onlineWorkers.reduce((s, w) => s + w.capabilities.gpus.length, 0);
    const reservations = ctx.scheduler.listReservations();

    sendJson(res, 200, {
      roomsCount: rooms.length,
      workersTotal: workers.length,
      workersOnline: onlineWorkers.length,
      totalCpuCores,
      totalMemoryBytes,
      availableMemoryBytes,
      totalGpus,
      reservedCpu: reservations.reduce((s, r) => s + r.cpu, 0),
      reservedMemoryBytes: reservations.reduce((s, r) => s + r.memoryBytes, 0),
      jobs: {
        total: jobs.length,
        active: jobs.filter((j) => j.status === "queued" || j.status === "running").length,
        completed: jobs.filter((j) => j.status === "completed").length,
        failed: jobs.filter((j) => j.status === "failed").length,
        cancelled: jobs.filter((j) => j.status === "cancelled").length,
      },
      ts: Date.now(),
    });
    return true;
  }

  if (method === "GET" && pathname === COORDINATOR_ROUTES.BENCHMARKS) {
    const results: unknown[] = [];
    if (existsSync(ctx.benchResultsDir)) {
      const files = readdirSync(ctx.benchResultsDir)
        .filter((f) => f.endsWith(".json"))
        .sort()
        .reverse();
      for (const f of files) {
        try {
          const parsed = JSON.parse(readFileSync(join(ctx.benchResultsDir, f), "utf8"));
          results.push({ file: f, ...parsed });
        } catch {
          // Ignore malformed files
        }
      }
    }
    sendJson(res, 200, { benchmarks: results });
    return true;
  }

  return false;
}
