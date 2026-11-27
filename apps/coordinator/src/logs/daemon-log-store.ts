export type DaemonLogSource = "coordinator" | "daemon" | "task" | "system";

export interface DaemonLogEntry {
  id: number;
  ts: number;
  roomId: string;
  workerId: string;
  source: DaemonLogSource;
  level: string;
  line: string;
}

/** Bounded in-memory ring buffer for recent daemon log batches posted over HTTP. */
export class DaemonLogStore {
  private readonly entries: DaemonLogEntry[] = [];
  private nextId = 1;
  private readonly maxEntries: number;

  constructor(maxEntries = 500) {
    this.maxEntries = maxEntries;
  }

  append(roomId: string, rawEntries: unknown[]): number {
    let accepted = 0;
    for (const item of rawEntries.slice(0, 100)) {
      if (!item || typeof item !== "object") continue;
      const rec = item as Record<string, unknown>;
      const line = typeof rec.line === "string" ? rec.line.trim() : "";
      if (!line) continue;
      const rawSource = typeof rec.source === "string" ? rec.source : "daemon";
      const source: DaemonLogSource =
        rawSource === "coordinator" || rawSource === "task" || rawSource === "system"
          ? rawSource
          : "daemon";
      this.entries.push({
        id: this.nextId++,
        ts: typeof rec.ts === "number" && Number.isFinite(rec.ts) ? rec.ts : Date.now(),
        roomId,
        workerId: typeof rec.workerId === "string" && rec.workerId ? rec.workerId : "daemon",
        source,
        level: typeof rec.level === "string" ? rec.level : "INFO",
        line: line.slice(0, 2000),
      });
      accepted += 1;
    }

    if (this.entries.length > this.maxEntries) {
      this.entries.splice(0, this.entries.length - this.maxEntries);
    }

    return accepted;
  }

  list(limit: number): DaemonLogEntry[] {
    return this.entries.slice(-limit);
  }
}
