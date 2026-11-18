import { Room } from "./room.js";

export interface SharedotsClientOptions {
  coordinator: string;
  token?: string;
}

export interface CreatedRoom {
  roomId: string;
  name: string;
  secret: string;
  createdAt: number;
}

export class Sharedots {
  readonly coordinatorUrl: string;
  private token?: string;

  constructor(options: SharedotsClientOptions) {
    this.coordinatorUrl = options.coordinator.replace(/\/$/, "");
    this.token = options.token;
  }

  async health(): Promise<{ status: string; protocolVersion: number; tls: boolean; ts: number }> {
    const res = await fetch(`${this.coordinatorUrl}/api/health`);
    if (!res.ok) throw new Error(`Coordinator health check failed: HTTP ${res.status}`);
    return (await res.json()) as { status: string; protocolVersion: number; tls: boolean; ts: number };
  }

  async overview(): Promise<Record<string, unknown>> {
    const res = await fetch(`${this.coordinatorUrl}/api/overview`);
    if (!res.ok) throw new Error(`Coordinator overview failed: HTTP ${res.status}`);
    return (await res.json()) as Record<string, unknown>;
  }

  async createRoom(name?: string): Promise<CreatedRoom> {
    const res = await fetch(`${this.coordinatorUrl}/api/rooms`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name }),
    });
    if (!res.ok) {
      throw new Error(`Failed to create room (${res.status}): ${await res.text()}`);
    }
    const created = (await res.json()) as CreatedRoom;
    if (!this.token) {
      this.token = created.secret;
    }
    return created;
  }

  async connect(roomId: string, tokenOverride?: string): Promise<Room> {
    const token = tokenOverride ?? this.token;
    if (!token) {
      throw new Error("A room token (secret) is required to connect to a room");
    }
    const room = new Room(this.coordinatorUrl, roomId, token);
    // Verify room exists
    const res = await fetch(`${this.coordinatorUrl}/api/rooms/${encodeURIComponent(roomId)}`);
    if (!res.ok) {
      throw new Error(`Cannot connect to room '${roomId}': HTTP ${res.status}`);
    }
    return room;
  }
}
