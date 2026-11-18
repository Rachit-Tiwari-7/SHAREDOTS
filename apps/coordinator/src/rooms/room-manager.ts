import { randomBytes, randomUUID } from "node:crypto";
import { verifyRequestSignature } from "@sharedots/protocol";
import type { CoordinatorDatabase, RoomRecord } from "../storage/sqlite.js";

export interface PublicRoomInfo {
  roomId: string;
  name: string;
  createdAt: number;
}

export class RoomManager {
  constructor(private readonly db: CoordinatorDatabase) {}

  createRoom(name?: string): RoomRecord {
    const roomId = `room-${randomUUID().slice(0, 8)}`;
    const secret = randomBytes(32).toString("hex");
    const room: RoomRecord = {
      roomId,
      name: name?.trim() || roomId,
      secret,
      createdAt: Date.now(),
    };
    this.db.insertRoom(room);
    this.db.audit(roomId, "coordinator", "room.create", { name: room.name });
    return room;
  }

  getRoom(roomId: string): RoomRecord | null {
    return this.db.getRoom(roomId);
  }

  listRooms(): PublicRoomInfo[] {
    return this.db.listRooms().map(({ roomId, name, createdAt }) => ({
      roomId,
      name,
      createdAt,
    }));
  }

  authenticateRequest(
    roomId: string | undefined,
    method: string,
    path: string,
    tsHeader: string | undefined,
    sigHeader: string | undefined,
  ): { ok: true; room: RoomRecord } | { ok: false; reason: string } {
    if (!roomId || !tsHeader || !sigHeader) {
      return { ok: false, reason: "Missing authentication headers (x-sharedots-room/ts/sig)" };
    }
    const room = this.db.getRoom(roomId);
    if (!room) {
      return { ok: false, reason: `Room '${roomId}' not found` };
    }
    const valid = verifyRequestSignature(room.secret, method, path, tsHeader, roomId, sigHeader);
    if (!valid) {
      return { ok: false, reason: "Invalid or expired HMAC-SHA256 signature" };
    }
    return { ok: true, room };
  }
}
