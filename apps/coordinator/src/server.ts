import { existsSync, readdirSync, readFileSync } from "node:fs";
import http, { type IncomingMessage, type ServerResponse } from "node:http";
import https from "node:https";
import { join, resolve } from "node:path";
import { SharedotsProtocolError } from "@sharedots/protocol";
import pino, { type Logger } from "pino";
import { ArtifactStore } from "./artifacts/artifact-store.js";
import { JobManager } from "./jobs/job-manager.js";
import { RoomManager } from "./rooms/room-manager.js";
import { ResourceScheduler } from "./scheduler/scheduler.js";
import { CoordinatorDatabase } from "./storage/sqlite.js";
import { CoordinatorWsServer } from "./transport/ws-server.js";
import { WorkerRegistry } from "./workers/worker-registry.js";

export interface CoordinatorOptions {
  host?: string;
  port?: number;
  dataDir?: string;
  dbPath?: string;
  benchResultsDir?: string;
  heartbeatTimeoutMs?: number;
  leaseTimeoutMs?: number;
  leaseWatchdogIntervalMs?: number;
  artifactTtlMs?: number;
  apiKey?: string;
  tlsCertPath?: string;
  tlsKeyPath?: string;
  logger?: Logger;
}

export class CoordinatorServer {
  readonly db: CoordinatorDatabase;
  readonly rooms: RoomManager;
  readonly workers: WorkerRegistry;
  readonly scheduler: ResourceScheduler;
  readonly artifacts: ArtifactStore;
  readonly jobs: JobManager;
  readonly wsServer: CoordinatorWsServer;
  readonly httpServer: http.Server | https.Server;
  readonly logger: Logger;
  readonly isTls: boolean;
  private readonly benchResultsDir: string;
  private readonly apiKey?: string;
  private readonly daemonLogs: Array<{
    id: number;
    ts: number;
    roomId: string;
    workerId: string;
    source: "coordinator" | "daemon" | "task" | "system";
    level: string;
    line: string;
  }> = [];
  private nextDaemonLogId = 1;
  private artifactSweepTimer: NodeJS.Timeout | null = null;
  private leaseWatchdogTimer: NodeJS.Timeout | null = null;

  constructor(options: CoordinatorOptions = {}) {
    const dataDir = resolve(options.dataDir ?? ".sharedots/coordinator");
    const dbPath = options.dbPath ?? join(dataDir, "coordinator.db");
    this.benchResultsDir = resolve(options.benchResultsDir ?? "scripts/bench/results");
    this.apiKey = options.apiKey?.trim() || undefined;

    this.logger =
      options.logger ??
      pino({
        level: process.env.LOG_LEVEL ?? "info",
        base: { service: "sharedots-coordinator" },
      });

    this.db = new CoordinatorDatabase(dbPath);
    this.rooms = new RoomManager(this.db);
    this.workers = new WorkerRegistry(this.db, options.heartbeatTimeoutMs ?? 15_000);
    this.scheduler = new ResourceScheduler();
    this.artifacts = new ArtifactStore(this.db, join(dataDir, "artifacts"));
    this.jobs = new JobManager(
      this.db,
      this.rooms,
      this.workers,
      this.scheduler,
      this.artifacts,
    );

    this.workers.setWorkerLostHandler((worker, reason) => {
      this.logger.warn({ workerId: worker.workerId, reason }, "Worker marked offline; triggering recovery");
      this.jobs.handleWorkerLost(worker, reason);
    });
    this.workers.startWatchdog(1000);

    if (options.leaseTimeoutMs !== undefined) {
      this.jobs.workStealingQueue.setDefaultLeaseTimeoutMs(options.leaseTimeoutMs);
    }

    const leaseWatchdogMs = options.leaseWatchdogIntervalMs ?? 500;
    if (leaseWatchdogMs > 0) {
      this.leaseWatchdogTimer = setInterval(() => {
        const expiredCount = this.jobs.checkExpiredLeases();
        if (expiredCount > 0) {
          this.logger.warn({ expiredCount }, "Recovered and re-queued expired task leases");
        }
      }, leaseWatchdogMs);
      this.leaseWatchdogTimer.unref();
    }

    const artifactTtlMs = options.artifactTtlMs ?? 24 * 60 * 60 * 1000;
    if (artifactTtlMs > 0) {
      this.artifactSweepTimer = setInterval(() => {
        const evicted = this.artifacts.evictExpired(artifactTtlMs);
        if (evicted > 0) {
          this.logger.info({ evicted, artifactTtlMs }, "Evicted expired coordinator artifacts");
        }
      }, Math.min(60_000, Math.max(5_000, Math.floor(artifactTtlMs / 4))));
      this.artifactSweepTimer.unref();
    }

    const requestHandler = (req: IncomingMessage, res: ServerResponse) => {
      void this.handleHttp(req, res);
    };

    if (options.tlsCertPath && options.tlsKeyPath) {
      this.httpServer = https.createServer(
        {
          cert: readFileSync(options.tlsCertPath),
          key: readFileSync(options.tlsKeyPath),
        },
        requestHandler,
      );
      this.isTls = true;
    } else {
      this.httpServer = http.createServer(requestHandler);
      this.isTls = false;
    }

    this.wsServer = new CoordinatorWsServer(
      this.httpServer,
      this.rooms,
      this.workers,
      this.jobs,
      this.logger,
    );
  }

  async listen(port = 4000, host = "127.0.0.1"): Promise<{ port: number; url: string }> {
    await new Promise<void>((resolveListen, rejectListen) => {
      this.httpServer.once("error", rejectListen);
      this.httpServer.listen(port, host, () => resolveListen());
    });
    const addr = this.httpServer.address();
    const actualPort = typeof addr === "object" && addr ? addr.port : port;
    const scheme = this.isTls ? "https" : "http";
    const displayHost = host === "0.0.0.0" ? "localhost" : host;
    const url = `${scheme}://${displayHost}:${actualPort}`;
    if (!this.isTls) {
      this.logger.warn(
        { url },
        "Running Coordinator without TLS (http:// / ws://). Configure SHAREDOTS_TLS_CERT and SHAREDOTS_TLS_KEY for production deployments.",
      );
    }
    this.logger.info({ url, port: actualPort }, "Sharedots Coordinator listening");
    return { port: actualPort, url };
  }

  async close(): Promise<void> {
    if (this.leaseWatchdogTimer) {
      clearInterval(this.leaseWatchdogTimer);
      this.leaseWatchdogTimer = null;
    }
    if (this.artifactSweepTimer) {
      clearInterval(this.artifactSweepTimer);
      this.artifactSweepTimer = null;
    }
    this.workers.stopWatchdog();
    this.wsServer.close();
    await new Promise<void>((resolveClose) => {
      this.httpServer.close(() => resolveClose());
    });
    this.db.close();
  }

  private async handleHttp(req: IncomingMessage, res: ServerResponse): Promise<void> {
    // Permissive CORS for local Next.js dashboard & SDK usage
    res.setHeader("access-control-allow-origin", "*");
    res.setHeader("access-control-allow-methods", "GET,HEAD,POST,PUT,DELETE,OPTIONS");
    res.setHeader(
      "access-control-allow-headers",
      "content-type,authorization,x-sharedots-api-key,x-sharedots-room,x-sharedots-ts,x-sharedots-sig,x-chunk-sha256,x-sha256,range",
    );
    if (req.method === "OPTIONS") {
      res.writeHead(204);
      res.end();
      return;
    }

    const method = (req.method ?? "GET").toUpperCase();
    const url = new URL(req.url ?? "/", "http://localhost");
    const pathname = url.pathname;

    try {
      // Root info endpoint (GET or HEAD on /)
      if ((method === "GET" || method === "HEAD") && pathname === "/") {
        if (method === "HEAD") {
          res.writeHead(200, { "content-type": "application/json" });
          res.end();
          return;
        }
        return sendJson(res, 200, {
          name: "Sharedots Cluster Coordinator",
          version: "0.1.0",
          status: "online",
          docs: "https://github.com/Rachit-Tiwari-7/SHAREDOTS",
          endpoints: {
            health: "/api/health",
            overview: "/api/overview",
            rooms: "/api/rooms",
            jobs: "/api/jobs",
            logs: "/api/logs",
            benchmarks: "/api/benchmarks",
          },
          ts: Date.now(),
        });
      }

      // Health (always public, supports GET and HEAD for UptimeRobot / pingers)
      if ((method === "GET" || method === "HEAD") && pathname === "/api/health") {
        if (method === "HEAD") {
          res.writeHead(200, { "content-type": "application/json" });
          res.end();
          return;
        }
        return sendJson(res, 200, {
          status: "ok",
          protocolVersion: 1,
          tls: this.isTls,
          apiKeyProtected: Boolean(this.apiKey),
          ts: Date.now(),
        });
      }

      // Optional API key protection for read/management endpoints when SHAREDOTS_API_KEY is set
      if (this.apiKey && !pathname.startsWith("/api/artifacts") && !(method === "POST" && pathname === "/api/jobs") && !pathname.endsWith("/cancel")) {
        const headerKey =
          (req.headers["x-sharedots-api-key"] as string | undefined) ??
          (typeof req.headers.authorization === "string" &&
          req.headers.authorization.toLowerCase().startsWith("bearer ")
            ? req.headers.authorization.slice(7).trim()
            : undefined);
        if (headerKey !== this.apiKey) {
          return sendJson(res, 401, {
            code: "AUTH_FAILED",
            error: "Missing or invalid SHAREDOTS_API_KEY",
          });
        }
      }

      // Live cluster overview (used by Dashboard)
      if (method === "GET" && pathname === "/api/overview") {
        const rooms = this.rooms.listRooms();
        const workers = this.workers.list();
        const onlineWorkers = workers.filter((w) => w.status !== "offline");
        const jobs = this.jobs.listJobs();
        const totalCpuCores = onlineWorkers.reduce((s, w) => s + w.capabilities.cpu.cores, 0);
        const totalMemoryBytes = onlineWorkers.reduce((s, w) => s + w.capabilities.memory.total, 0);
        const availableMemoryBytes = onlineWorkers.reduce(
          (s, w) => s + w.capabilities.memory.available,
          0,
        );
        const totalGpus = onlineWorkers.reduce((s, w) => s + w.capabilities.gpus.length, 0);
        const reservations = this.scheduler.listReservations();

        return sendJson(res, 200, {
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
      }

      // Rooms
      if (method === "POST" && pathname === "/api/rooms") {
        const body = await readJsonBody(req);
        const room = this.rooms.createRoom(typeof body.name === "string" ? body.name : undefined);
        return sendJson(res, 201, room);
      }

      if (method === "GET" && pathname === "/api/rooms") {
        const rooms = this.rooms.listRooms().map((r) => {
          const roomWorkers = this.workers.list(r.roomId);
          const online = roomWorkers.filter((w) => w.status !== "offline");
          return {
            ...r,
            workerCount: roomWorkers.length,
            onlineWorkerCount: online.length,
            totalCpuCores: online.reduce((s, w) => s + w.capabilities.cpu.cores, 0),
            availableMemoryBytes: online.reduce((s, w) => s + w.capabilities.memory.available, 0),
            totalGpus: online.reduce((s, w) => s + w.capabilities.gpus.length, 0),
          };
        });
        return sendJson(res, 200, { rooms });
      }

      const roomMatch = /^\/api\/rooms\/([^/]+)$/.exec(pathname);
      if (method === "GET" && roomMatch) {
        const roomId = decodeURIComponent(roomMatch[1]!);
        const room = this.rooms.getRoom(roomId);
        if (!room) return sendJson(res, 404, { error: "Room not found" });
        const roomWorkers = this.workers.list(roomId).map((w) => ({
          ...w,
          capacity: this.scheduler.computeCapacity(w),
        }));
        return sendJson(res, 200, {
          roomId: room.roomId,
          name: room.name,
          createdAt: room.createdAt,
          workers: roomWorkers,
        });
      }

      // Workers
      if (method === "GET" && pathname === "/api/workers") {
        const roomId = url.searchParams.get("roomId") ?? undefined;
        const list = this.workers.list(roomId).map((w) => ({
          ...w,
          capacity: this.scheduler.computeCapacity(w),
        }));
        return sendJson(res, 200, { workers: list });
      }

      const workerMatch = /^\/api\/workers\/([^/]+)$/.exec(pathname);
      if (workerMatch) {
        const workerId = decodeURIComponent(workerMatch[1]!);
        if (method === "GET") {
          const worker = this.workers.get(workerId);
          if (!worker) return sendJson(res, 404, { error: "Worker not found" });
          return sendJson(res, 200, {
            ...worker,
            capacity: this.scheduler.computeCapacity(worker),
          });
        }
        if (method === "DELETE") {
          const removed = this.workers.removeWorker(workerId);
          return sendJson(res, removed ? 200 : 404, { ok: removed });
        }
      }

      // Jobs (Submission requires HMAC auth for room)
      if (method === "POST" && pathname === "/api/jobs") {
        const auth = this.requireRoomAuth(req, method, pathname);
        if (!auth.ok) return sendJson(res, 401, { code: "AUTH_FAILED", error: auth.reason });
        const body = await readJsonBody(req);
        const spec = body.spec ?? body;
        const detail = this.jobs.submitJob(auth.room.roomId, spec);
        return sendJson(res, 201, detail);
      }

      if (method === "GET" && pathname === "/api/jobs") {
        const roomId = url.searchParams.get("roomId") ?? undefined;
        return sendJson(res, 200, { jobs: this.jobs.listJobs(roomId) });
      }

      const jobCancelMatch = /^\/api\/jobs\/([^/]+)\/cancel$/.exec(pathname);
      if (method === "POST" && jobCancelMatch) {
        const auth = this.requireRoomAuth(req, method, pathname);
        if (!auth.ok) return sendJson(res, 401, { code: "AUTH_FAILED", error: auth.reason });
        const jobId = decodeURIComponent(jobCancelMatch[1]!);
        const body = await readJsonBody(req).catch((): Record<string, unknown> => ({}));
        const detail = this.jobs.cancelJob(
          jobId,
          typeof body.reason === "string" ? body.reason : "Cancelled by client",
        );
        if (!detail) return sendJson(res, 404, { code: "JOB_NOT_FOUND", error: "Job not found" });
        return sendJson(res, 200, detail);
      }

      if (method === "POST" && pathname === "/api/daemon-logs") {
        const auth = this.requireRoomAuth(req, method, pathname);
        if (!auth.ok) return sendJson(res, 401, { code: "AUTH_FAILED", error: auth.reason });
        const body = await readJsonBody(req);
        const entries = Array.isArray(body.logs) ? body.logs : [];
        for (const item of entries.slice(0, 100)) {
          if (!item || typeof item !== "object") continue;
          const rec = item as Record<string, unknown>;
          const line = typeof rec.line === "string" ? rec.line.trim() : "";
          if (!line) continue;
          const rawSource = typeof rec.source === "string" ? rec.source : "daemon";
          const source =
            rawSource === "coordinator" || rawSource === "task" || rawSource === "system"
              ? rawSource
              : "daemon";
          this.daemonLogs.push({
            id: this.nextDaemonLogId++,
            ts: typeof rec.ts === "number" && Number.isFinite(rec.ts) ? rec.ts : Date.now(),
            roomId: auth.room.roomId,
            workerId: typeof rec.workerId === "string" && rec.workerId ? rec.workerId : "daemon",
            source,
            level: typeof rec.level === "string" ? rec.level : "INFO",
            line: line.slice(0, 2000),
          });
        }
        if (this.daemonLogs.length > 500) {
          this.daemonLogs.splice(0, this.daemonLogs.length - 500);
        }
        return sendJson(res, 200, { ok: true, count: entries.length });
      }

      if (method === "GET" && pathname === "/api/logs") {
        const rawLimit = Number(url.searchParams.get("limit") ?? 500);
        const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 2000) : 500;
        const jobIdFilter = url.searchParams.get("jobId") ?? undefined;
        const logs = jobIdFilter
          ? this.jobs.getJobLogs(jobIdFilter, limit)
          : this.jobs.getRecentLogs(limit);
        const daemonLogs = jobIdFilter ? [] : this.daemonLogs.slice(-limit);
        return sendJson(res, 200, { logs, daemonLogs });
      }

      const jobLogsMatch = /^\/api\/jobs\/([^/]+)\/logs$/.exec(pathname);
      if (method === "GET" && jobLogsMatch) {
        const jobId = decodeURIComponent(jobLogsMatch[1]!);
        const limit = Number(url.searchParams.get("limit") ?? 500);
        return sendJson(res, 200, { logs: this.jobs.getJobLogs(jobId, limit) });
      }

      const jobMatch = /^\/api\/jobs\/([^/]+)$/.exec(pathname);
      if (method === "GET" && jobMatch) {
        const jobId = decodeURIComponent(jobMatch[1]!);
        const detail = this.jobs.getJobDetail(jobId);
        if (!detail) return sendJson(res, 404, { code: "JOB_NOT_FOUND", error: "Job not found" });
        return sendJson(res, 200, detail);
      }

      // Artifact endpoints (all authenticated via room HMAC-SHA256)
      if (method === "POST" && pathname === "/api/artifacts/init") {
        const auth = this.requireRoomAuth(req, method, pathname);
        if (!auth.ok) return sendJson(res, 401, { code: "AUTH_FAILED", error: auth.reason });
        const body = await readJsonBody(req);
        const resInit = this.artifacts.initChunkedUpload({
          roomId: auth.room.roomId,
          jobId: typeof body.jobId === "string" ? body.jobId : null,
          filename: String(body.filename ?? "artifact.bin"),
          sizeBytes: Number(body.sizeBytes ?? 0),
          sha256: String(body.sha256 ?? ""),
        });
        return sendJson(res, 201, resInit);
      }

      const chunkMatch = /^\/api\/artifacts\/([^/]+)\/chunks\/(\d+)$/.exec(pathname);
      if (method === "PUT" && chunkMatch) {
        const auth = this.requireRoomAuth(req, method, pathname);
        if (!auth.ok) return sendJson(res, 401, { code: "AUTH_FAILED", error: auth.reason });
        const artifactId = decodeURIComponent(chunkMatch[1]!);
        const chunkIndex = Number.parseInt(chunkMatch[2]!, 10);
        const data = await readRawBody(req);
        const chunkSha = req.headers["x-chunk-sha256"] as string | undefined;
        this.artifacts.putChunk(artifactId, chunkIndex, data, chunkSha);
        return sendJson(res, 200, { ok: true, chunkIndex, sizeBytes: data.byteLength });
      }

      const finMatch = /^\/api\/artifacts\/([^/]+)\/finalize$/.exec(pathname);
      if (method === "POST" && finMatch) {
        const auth = this.requireRoomAuth(req, method, pathname);
        if (!auth.ok) return sendJson(res, 401, { code: "AUTH_FAILED", error: auth.reason });
        const artifactId = decodeURIComponent(finMatch[1]!);
        const body = await readJsonBody(req);
        const ref = await this.artifacts.finalizeChunkedUpload(
          artifactId,
          Number(body.totalChunks ?? 1),
          typeof body.sha256 === "string" ? body.sha256 : undefined,
        );
        return sendJson(res, 200, ref);
      }

      if (method === "POST" && pathname === "/api/artifacts/upload") {
        const auth = this.requireRoomAuth(req, method, pathname);
        if (!auth.ok) return sendJson(res, 401, { code: "AUTH_FAILED", error: auth.reason });
        const filename = url.searchParams.get("filename") ?? "artifact.bin";
        const jobId = url.searchParams.get("jobId") ?? null;
        const shared = url.searchParams.get("shared") === "true";
        const expectedSha = req.headers["x-sha256"] as string | undefined;
        const data = await readRawBody(req);
        const ref = this.artifacts.put({
          roomId: auth.room.roomId,
          jobId,
          filename,
          data,
          expectedSha256: expectedSha,
          shared,
        });
        return sendJson(res, 201, ref);
      }

      const artifactStatMatch = /^\/api\/artifacts\/([^/]+)\/stat$/.exec(pathname);
      if (method === "GET" && artifactStatMatch) {
        const auth = this.requireRoomAuth(req, method, pathname);
        if (!auth.ok) return sendJson(res, 401, { code: "AUTH_FAILED", error: auth.reason });
        const artifactId = decodeURIComponent(artifactStatMatch[1]!);
        const meta = this.artifacts.stat(artifactId);
        if (!meta) return sendJson(res, 404, { error: "Artifact not found" });
        return sendJson(res, 200, meta);
      }

      const artifactMatch = /^\/api\/artifacts\/([^/]+)$/.exec(pathname);
      if (artifactMatch) {
        const artifactId = decodeURIComponent(artifactMatch[1]!);
        const auth = this.requireRoomAuth(req, method, pathname);
        if (!auth.ok) return sendJson(res, 401, { code: "AUTH_FAILED", error: auth.reason });
        if (method === "GET") {
          this.artifacts.serveHttpDownload(artifactId, req, res);
          return;
        }
        if (method === "DELETE") {
          const deleted = this.artifacts.delete(artifactId);
          return sendJson(res, deleted ? 200 : 404, { ok: deleted });
        }
      }

      // Benchmarks (reads real JSON benchmark reports from scripts/bench/results/*.json)
      if (method === "GET" && pathname === "/api/benchmarks") {
        const results: unknown[] = [];
        if (existsSync(this.benchResultsDir)) {
          const files = readdirSync(this.benchResultsDir)
            .filter((f) => f.endsWith(".json"))
            .sort()
            .reverse();
          for (const f of files) {
            try {
              const parsed = JSON.parse(readFileSync(join(this.benchResultsDir, f), "utf8"));
              results.push({ file: f, ...parsed });
            } catch {
              // Ignore malformed files
            }
          }
        }
        return sendJson(res, 200, { benchmarks: results });
      }

      sendJson(res, 404, { error: `Route not found: ${method} ${pathname}` });
    } catch (err) {
      if (err instanceof SharedotsProtocolError) {
        const status = err.code === "NOT_IMPLEMENTED" ? 501 : err.code === "ROOM_NOT_FOUND" ? 404 : 400;
        return sendJson(res, status, {
          code: err.code,
          error: err.message,
          details: err.details,
        });
      }
      const message = err instanceof Error ? err.message : String(err);
      const status = message.includes("ARTIFACT_CORRUPT") ? 400 : 500;
      this.logger.error({ method, pathname, err: message }, "HTTP handler error");
      sendJson(res, status, {
        code: message.includes("ARTIFACT_CORRUPT") ? "ARTIFACT_CORRUPT" : "INTERNAL_ERROR",
        error: message,
      });
    }
  }

  private requireRoomAuth(req: IncomingMessage, method: string, pathname: string) {
    const roomId = req.headers["x-sharedots-room"] as string | undefined;
    const ts = req.headers["x-sharedots-ts"] as string | undefined;
    const sig = req.headers["x-sharedots-sig"] as string | undefined;
    return this.rooms.authenticateRequest(roomId, method, pathname, ts, sig);
  }
}

function sendJson(res: ServerResponse, status: number, body: unknown): void {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "content-length": Buffer.byteLength(payload),
  });
  res.end(payload);
}

async function readRawBody(req: IncomingMessage): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
}

async function readJsonBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  const raw = await readRawBody(req);
  if (raw.byteLength === 0) return {};
  return JSON.parse(raw.toString("utf8")) as Record<string, unknown>;
}
