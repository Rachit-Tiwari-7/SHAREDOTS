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

function formatRenderSleepNotice(url: string): string {
  if (url.includes("onrender.com")) {
    return (
      `\n💡 [Render Free Tier Notice] Notice: The coordinator at ${url} appears to be sleeping (Render Free Tier spins down after 15 min of inactivity).\n` +
      `   Please wait ~30-50 seconds for the container to wake up and spin up, then retry!`
    );
  }
  return "";
}

export class Sharedots {
  readonly coordinatorUrl: string;
  private token?: string;

  constructor(options: SharedotsClientOptions) {
    this.coordinatorUrl = options.coordinator.replace(/\/$/, "");
    this.token = options.token;
  }

  async health(): Promise<{ status: string; protocolVersion: number; tls: boolean; ts: number }> {
    try {
      const res = await fetch(`${this.coordinatorUrl}/api/health`);
      if (!res.ok) throw new Error(`Coordinator health check failed: HTTP ${res.status}`);
      return (await res.json()) as { status: string; protocolVersion: number; tls: boolean; ts: number };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      const notice = formatRenderSleepNotice(this.coordinatorUrl);
      throw new Error(`Failed to reach coordinator at ${this.coordinatorUrl}: ${msg}${notice}`);
    }
  }

  async overview(): Promise<Record<string, unknown>> {
    try {
      const res = await fetch(`${this.coordinatorUrl}/api/overview`);
      if (!res.ok) throw new Error(`Coordinator overview failed: HTTP ${res.status}`);
      return (await res.json()) as Record<string, unknown>;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      const notice = formatRenderSleepNotice(this.coordinatorUrl);
      throw new Error(`Coordinator overview request failed: ${msg}${notice}`);
    }
  }

  async createRoom(name?: string): Promise<CreatedRoom> {
    let res: Response;
    try {
      res = await fetch(`${this.coordinatorUrl}/api/rooms`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name }),
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      const notice = formatRenderSleepNotice(this.coordinatorUrl);
      throw new Error(`Failed to reach coordinator to create room: ${msg}${notice}`);
    }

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
    let res: Response;
    try {
      res = await fetch(`${this.coordinatorUrl}/api/rooms/${encodeURIComponent(roomId)}`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      const notice = formatRenderSleepNotice(this.coordinatorUrl);
      throw new Error(`Failed to reach coordinator for room '${roomId}': ${msg}${notice}`);
    }

    if (!res.ok) {
      throw new Error(`Cannot connect to room '${roomId}': HTTP ${res.status}`);
    }
    return room;
  }
}
