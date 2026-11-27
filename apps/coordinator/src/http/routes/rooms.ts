import type { IncomingMessage, ServerResponse } from "node:http";
import { COORDINATOR_ROUTES } from "@sharedots/protocol";
import type { RoomManager } from "../../rooms/room-manager.js";
import type { ResourceScheduler } from "../../scheduler/scheduler.js";
import type { WorkerRegistry } from "../../workers/worker-registry.js";
import { readJsonBody, sendJson } from "../responder.js";

export interface RoomRouteContext {
  rooms: RoomManager;
  workers: WorkerRegistry;
  scheduler: ResourceScheduler;
}

export async function handleRoomRoutes(
  ctx: RoomRouteContext,
  req: IncomingMessage,
  res: ServerResponse,
  method: string,
  pathname: string,
): Promise<boolean> {
  if (method === "POST" && pathname === COORDINATOR_ROUTES.ROOMS) {
    const body = await readJsonBody(req);
    const room = ctx.rooms.createRoom(typeof body.name === "string" ? body.name : undefined);
    sendJson(res, 201, room);
    return true;
  }

  if (method === "GET" && pathname === COORDINATOR_ROUTES.ROOMS) {
    const rooms = ctx.rooms.listRooms().map((r) => {
      const roomWorkers = ctx.workers.list(r.roomId);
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
    sendJson(res, 200, { rooms });
    return true;
  }

  const roomMatch = /^\/api\/rooms\/([^/]+)$/.exec(pathname);
  if (method === "GET" && roomMatch) {
    const roomId = decodeURIComponent(roomMatch[1]!);
    const room = ctx.rooms.getRoom(roomId);
    if (!room) {
      sendJson(res, 404, { error: "Room not found" });
      return true;
    }
    const roomWorkers = ctx.workers.list(roomId).map((w) => ({
      ...w,
      capacity: ctx.scheduler.computeCapacity(w),
    }));
    sendJson(res, 200, {
      roomId: room.roomId,
      name: room.name,
      createdAt: room.createdAt,
      workers: roomWorkers,
    });
    return true;
  }

  return false;
}
