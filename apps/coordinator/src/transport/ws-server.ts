import type { IncomingMessage, Server as HttpServer } from "node:http";
import type { Server as HttpsServer } from "node:https";
import type { Duplex } from "node:stream";
import { WebSocketServer, type WebSocket } from "ws";
import {
  MAX_CONTROL_FRAME_BYTES,
  SharedotsProtocolError,
  createEnvelope,
  decodeEnvelope,
  encodeEnvelope,
  parsePayload,
  type MessageEnvelope,
} from "@sharedots/protocol";
import type { Logger } from "pino";
import type { JobManager, JobEvent } from "../jobs/job-manager.js";
import type { RoomManager } from "../rooms/room-manager.js";
import type { WorkerRegistry } from "../workers/worker-registry.js";

interface ConnectedSocket {
  ws: WebSocket;
  roomId: string;
  role: "worker" | "client";
  workerId?: string;
  remoteAddress?: string;
}

export class CoordinatorWsServer {
  private readonly wss: WebSocketServer;
  private readonly workerSockets = new Map<string, WebSocket>();
  private readonly clientSockets = new Map<string, Set<WebSocket>>();
  private closing = false;

  constructor(
    server: HttpServer | HttpsServer,
    private readonly rooms: RoomManager,
    private readonly workers: WorkerRegistry,
    private readonly jobs: JobManager,
    private readonly logger: Logger,
  ) {
    this.wss = new WebSocketServer({
      noServer: true,
      maxPayload: MAX_CONTROL_FRAME_BYTES,
    });

    server.on("upgrade", (req: IncomingMessage, socket: Duplex, head: Buffer) => {
      this.handleUpgrade(req, socket, head);
    });

    this.jobs.setSendToWorker((workerId, env) => this.sendToWorker(workerId, env));

    this.jobs.on("event", (event: JobEvent) => {
      this.broadcastJobEvent(event);
    });
  }

  private handleUpgrade(req: IncomingMessage, socket: Duplex, head: Buffer): void {
    const url = new URL(req.url ?? "/", "http://localhost");
    if (url.pathname !== "/ws") {
      socket.write("HTTP/1.1 404 Not Found\r\n\r\n");
      socket.destroy();
      return;
    }

    const roomId =
      (req.headers["x-sharedots-room"] as string | undefined) ??
      url.searchParams.get("roomId") ??
      undefined;
    const tsHeader =
      (req.headers["x-sharedots-ts"] as string | undefined) ??
      url.searchParams.get("ts") ??
      undefined;
    const sigHeader =
      (req.headers["x-sharedots-sig"] as string | undefined) ??
      url.searchParams.get("sig") ??
      undefined;
    const role =
      (req.headers["x-sharedots-role"] as string | undefined) ??
      url.searchParams.get("role") ??
      "worker";

    const auth = this.rooms.authenticateRequest(roomId, "GET", "/ws", tsHeader, sigHeader);
    if (!auth.ok) {
      this.logger.warn({ roomId, reason: auth.reason }, "Rejected unauthenticated WebSocket upgrade");
      socket.write("HTTP/1.1 401 Unauthorized\r\n\r\n");
      socket.destroy();
      return;
    }

    const rawIp =
      (req.headers["x-forwarded-for"] as string | undefined)?.split(",")[0]?.trim() ||
      req.socket.remoteAddress;
    const remoteAddress = rawIp?.startsWith("::ffff:") ? rawIp.slice(7) : rawIp;

    this.wss.handleUpgrade(req, socket, head, (ws) => {
      const conn: ConnectedSocket = {
        ws,
        roomId: auth.room.roomId,
        role: role === "client" ? "client" : "worker",
        remoteAddress,
      };
      if (conn.role === "client") {
        let set = this.clientSockets.get(conn.roomId);
        if (!set) {
          set = new Set();
          this.clientSockets.set(conn.roomId, set);
        }
        set.add(ws);
      }
      this.attachHandlers(conn);
    });
  }

  private attachHandlers(conn: ConnectedSocket): void {
    const { ws } = conn;

    ws.on("message", (data: Buffer | ArrayBuffer | Buffer[], isBinary: boolean) => {
      if (!isBinary) {
        this.sendError(ws, "INVALID_MESSAGE", "Control plane requires binary MessagePack frames");
        return;
      }
      const buf = Array.isArray(data)
        ? Buffer.concat(data)
        : Buffer.isBuffer(data)
          ? data
          : Buffer.from(data);

      let env: MessageEnvelope;
      try {
        env = decodeEnvelope(buf);
      } catch (err) {
        const code = err instanceof SharedotsProtocolError ? err.code : "INVALID_MESSAGE";
        const msg = err instanceof Error ? err.message : String(err);
        this.sendError(ws, code, msg);
        if (code === "UNSUPPORTED_PROTOCOL_VERSION" || code === "FRAME_TOO_LARGE") {
          ws.close(1002, code);
        }
        return;
      }

      this.handleMessage(conn, env);
    });

    ws.on("close", () => {
      if (this.closing) return;
      if (conn.role === "client") {
        this.clientSockets.get(conn.roomId)?.delete(ws);
      }
      if (conn.workerId) {
        const current = this.workerSockets.get(conn.workerId);
        if (current === ws) {
          this.workerSockets.delete(conn.workerId);
          this.logger.warn({ workerId: conn.workerId }, "Worker WebSocket disconnected");
          this.workers.markOffline(conn.workerId, "websocket closed");
        }
      }
    });

    ws.on("error", (err) => {
      this.logger.warn({ workerId: conn.workerId, err: err.message }, "WebSocket error");
    });
  }

  private handleMessage(conn: ConnectedSocket, env: MessageEnvelope): void {
    try {
      switch (env.type) {
        case "worker.register": {
          const payload = parsePayload("worker.register", env.payload);
          if (payload.roomId !== conn.roomId) {
            this.sendError(conn.ws, "AUTH_FAILED", "Room ID mismatch during registration", env.id);
            return;
          }
          conn.workerId = payload.capabilities.workerId;
          this.workerSockets.set(conn.workerId, conn.ws);
          this.workers.register(conn.roomId, payload.capabilities, conn.remoteAddress);
          this.sendEnvelope(
            conn.ws,
            createEnvelope("ack", "coordinator", {
              refId: env.id,
              ok: true,
              message: "worker registered",
            }),
          );
          this.logger.info(
            {
              workerId: conn.workerId,
              roomId: conn.roomId,
              cores: payload.capabilities.cpu.cores,
              runtimes: payload.capabilities.supportedRuntimes,
            },
            "Worker registered",
          );
          this.jobs.schedulePendingTasks(conn.roomId);
          break;
        }

        case "worker.heartbeat": {
          const payload = parsePayload("worker.heartbeat", env.payload);
          if (payload.roomId !== conn.roomId) return;
          this.workers.heartbeat(payload);
          this.jobs.renewWorkerLeases(payload.workerId);
          break;
        }

        case "worker.status": {
          const payload = parsePayload("worker.status", env.payload);
          if (payload.status === "offline") {
            this.workers.markOffline(payload.workerId, payload.reason ?? "worker requested offline");
          }
          break;
        }

        case "task.started": {
          const payload = parsePayload("task.started", env.payload);
          this.jobs.handleTaskStarted(payload);
          break;
        }

        case "task.progress": {
          const payload = parsePayload("task.progress", env.payload);
          this.jobs.renewTaskLease(payload.taskId, true);
          this.jobs.handleTaskProgress(payload);
          break;
        }

        case "task.completed": {
          const payload = parsePayload("task.completed", env.payload);
          this.jobs.handleTaskCompleted(payload);
          break;
        }

        case "task.failed": {
          const payload = parsePayload("task.failed", env.payload);
          this.jobs.handleTaskFailed(payload);
          break;
        }

        case "task.pull": {
          const payload = parsePayload("task.pull", env.payload);
          if (payload.roomId !== conn.roomId) {
            this.sendError(conn.ws, "AUTH_FAILED", "Room ID mismatch during task.pull", env.id);
            return;
          }
          const count = this.jobs.pullTasks(payload.workerId, payload.roomId, {
            maxTasks: payload.maxTasks,
            batchSize: payload.batchSize,
          });
          this.sendEnvelope(
            conn.ws,
            createEnvelope("ack", "coordinator", {
              refId: env.id,
              ok: true,
              message: `claimed ${count} tasks`,
            }),
          );
          break;
        }

        case "task.yield": {
          const payload = parsePayload("task.yield", env.payload);
          if (payload.roomId !== conn.roomId) {
            this.sendError(conn.ws, "AUTH_FAILED", "Room ID mismatch during task.yield", env.id);
            return;
          }
          const ok = this.jobs.yieldTask(payload.workerId, payload.roomId, payload.taskId, payload.reason);
          this.sendEnvelope(
            conn.ws,
            createEnvelope("ack", "coordinator", {
              refId: env.id,
              ok,
              message: ok ? "task yielded" : "task lease not found",
            }),
          );
          break;
        }

        case "job.log": {
          const payload = parsePayload("job.log", env.payload);
          this.jobs.handleJobLog(payload);
          break;
        }

        case "job.submit": {
          const payload = parsePayload("job.submit", env.payload);
          const detail = this.jobs.submitJob(conn.roomId, payload.spec);
          this.sendEnvelope(
            conn.ws,
            createEnvelope("job.accepted", "coordinator", {
              jobId: detail.jobId,
              roomId: detail.roomId,
              taskCount: detail.tasks.length,
              status: detail.status,
            }),
          );
          break;
        }

        case "job.cancel": {
          const payload = parsePayload("job.cancel", env.payload);
          this.jobs.cancelJob(payload.jobId, payload.reason);
          this.sendEnvelope(
            conn.ws,
            createEnvelope("ack", "coordinator", {
              refId: env.id,
              ok: true,
              message: "cancelled",
            }),
          );
          break;
        }

        default:
          this.sendError(conn.ws, "INVALID_MESSAGE", `Unhandled message type '${env.type}'`, env.id);
      }
    } catch (err) {
      const code = err instanceof SharedotsProtocolError ? err.code : "INTERNAL_ERROR";
      const msg = err instanceof Error ? err.message : String(err);
      this.sendError(conn.ws, code, msg, env.id);
    }
  }

  sendToWorker(workerId: string, env: MessageEnvelope): boolean {
    const ws = this.workerSockets.get(workerId);
    if (!ws || ws.readyState !== ws.OPEN) {
      return false;
    }
    try {
      const bytes = encodeEnvelope(env);
      ws.send(bytes);
      return true;
    } catch (err) {
      this.logger.error({ workerId, err }, "Failed to send envelope to worker");
      return false;
    }
  }

  private sendEnvelope(ws: WebSocket, env: MessageEnvelope): void {
    if (ws.readyState !== ws.OPEN) return;
    try {
      ws.send(encodeEnvelope(env));
    } catch {
      // Ignore closed socket
    }
  }

  private sendError(ws: WebSocket, code: string, message: string, refId?: string): void {
    const validCode = code as Parameters<typeof createEnvelope<"error">>[2]["code"];
    this.sendEnvelope(
      ws,
      createEnvelope("error", "coordinator", {
        code: validCode,
        message,
        refId,
      }),
    );
  }

  private broadcastJobEvent(event: JobEvent): void {
    const sockets = this.clientSockets.get(event.roomId);
    if (!sockets || sockets.size === 0) return;

    let env: MessageEnvelope | null = null;
    if (event.type === "job.log") {
      env = createEnvelope("job.log", "coordinator", event.data as never);
    } else if (event.type === "job.completed") {
      env = createEnvelope("job.completed", "coordinator", {
        jobId: event.jobId,
        roomId: event.roomId,
        durationMs: Number(event.data.durationMs ?? 0),
        resultArtifactId: (event.data.resultArtifactId as string | null) ?? undefined,
        outputs: (event.data.outputs as never) ?? [],
        summary: event.data,
      });
    } else if (event.type === "job.failed") {
      env = createEnvelope("job.failed", "coordinator", {
        jobId: event.jobId,
        roomId: event.roomId,
        code: (event.data.code as never) ?? "INTERNAL_ERROR",
        message: String(event.data.message ?? "Job failed"),
      });
    } else if (event.type === "job.progress") {
      env = createEnvelope("task.progress", "coordinator", {
        jobId: event.jobId,
        taskId: String(event.data.taskId ?? event.jobId),
        workerId: String(event.data.workerId ?? "coordinator"),
        percent: Number(event.data.percent ?? 0),
        message: event.data.message ? String(event.data.message) : undefined,
      });
    }

    if (!env) return;
    const encoded = encodeEnvelope(env);
    for (const ws of sockets) {
      if (ws.readyState === ws.OPEN) {
        ws.send(encoded);
      }
    }
  }

  close(): void {
    this.closing = true;
    for (const ws of this.workerSockets.values()) {
      ws.terminate();
    }
    this.workerSockets.clear();
    for (const set of this.clientSockets.values()) {
      for (const ws of set) {
        ws.terminate();
      }
    }
    this.clientSockets.clear();
    this.wss.close();
  }
}
