import { readFileSync } from "node:fs";
import http, { type IncomingMessage, type ServerResponse } from "node:http";
import https from "node:https";
import { join, resolve } from "node:path";
import pino, { type Logger } from "pino";
import { ArtifactStore } from "./artifacts/artifact-store.js";
import { routeCoordinatorHttp } from "./http/router.js";
import { JobManager } from "./jobs/job-manager.js";
import { DaemonLogStore } from "./logs/daemon-log-store.js";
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
  private readonly daemonLogs = new DaemonLogStore();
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
      this.logger.warn(
        { workerId: worker.workerId, reason },
        "Worker marked offline; triggering recovery",
      );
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
      void routeCoordinatorHttp(
        {
          isTls: this.isTls,
          apiKey: this.apiKey,
          benchResultsDir: this.benchResultsDir,
          rooms: this.rooms,
          workers: this.workers,
          scheduler: this.scheduler,
          artifacts: this.artifacts,
          jobs: this.jobs,
          daemonLogs: this.daemonLogs,
          logger: this.logger,
        },
        req,
        res,
      );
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
}
