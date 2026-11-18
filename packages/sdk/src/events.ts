import { EventEmitter } from "node:events";

export interface JobProgressEvent {
  jobId: string;
  taskId?: string;
  workerId?: string;
  percent: number;
  completedTasks?: number;
  totalTasks?: number;
  message?: string;
}

export interface JobLogEvent {
  jobId: string;
  taskId: string;
  workerId: string;
  stream: "stdout" | "stderr" | "system";
  line: string;
  ts: number;
}

export interface JobEventMap {
  progress: [JobProgressEvent];
  log: [JobLogEvent];
  completed: [Record<string, unknown>];
  failed: [Error];
}

export class TypedEventEmitter<TMap extends { [K in keyof TMap]: unknown[] }> {
  private readonly emitter = new EventEmitter();

  on<K extends keyof TMap & string>(event: K, listener: (...args: TMap[K]) => void): this {
    this.emitter.on(event, listener as (...args: unknown[]) => void);
    return this;
  }

  once<K extends keyof TMap & string>(event: K, listener: (...args: TMap[K]) => void): this {
    this.emitter.once(event, listener as (...args: unknown[]) => void);
    return this;
  }

  off<K extends keyof TMap & string>(event: K, listener: (...args: TMap[K]) => void): this {
    this.emitter.off(event, listener as (...args: unknown[]) => void);
    return this;
  }

  protected emit<K extends keyof TMap & string>(event: K, ...args: TMap[K]): boolean {
    return this.emitter.emit(event, ...args);
  }
}
