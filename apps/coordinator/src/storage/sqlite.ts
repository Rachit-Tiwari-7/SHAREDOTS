import Database from "better-sqlite3";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";

export interface RoomRecord {
  roomId: string;
  name: string;
  secret: string;
  createdAt: number;
}

export interface WorkerRow {
  workerId: string;
  roomId: string;
  hostname: string;
  status: string;
  capabilitiesJson: string;
  lastHeartbeatAt: number;
  registeredAt: number;
  completedTasks: number;
  failedTasks: number;
}

export interface JobRow {
  jobId: string;
  roomId: string;
  name: string;
  runtime: string;
  strategy: string;
  status: string;
  specJson: string;
  resultJson: string | null;
  errorCode: string | null;
  errorMessage: string | null;
  createdAt: number;
  startedAt: number | null;
  completedAt: number | null;
}

export interface TaskRow {
  taskId: string;
  jobId: string;
  roomId: string;
  taskIndex: number;
  status: string;
  workerId: string | null;
  attempt: number;
  maxAttempts: number;
  specJson: string;
  outputJson: string | null;
  durationMs: number | null;
  downloadMs: number | null;
  computeMs: number | null;
  uploadMs: number | null;
  errorCode: string | null;
  errorMessage: string | null;
  createdAt: number;
  startedAt: number | null;
  completedAt: number | null;
}

export interface JobLogRow {
  id: number;
  jobId: string;
  taskId: string;
  workerId: string;
  stream: string;
  line: string;
  ts: number;
}

export interface ArtifactRow {
  artifactId: string;
  roomId: string;
  jobId: string | null;
  filename: string;
  sha256: string;
  sizeBytes: number;
  storagePath: string;
  createdAt: number;
}

export class CoordinatorDatabase {
  readonly db: Database.Database;

  constructor(dbPath: string) {
    if (dbPath !== ":memory:") {
      mkdirSync(dirname(dbPath), { recursive: true });
    }
    this.db = new Database(dbPath);
    this.db.pragma("journal_mode = WAL");
    this.db.pragma("foreign_keys = ON");
    this.migrate();
  }

  private migrate(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS rooms (
        room_id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        secret TEXT NOT NULL,
        created_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS workers (
        worker_id TEXT PRIMARY KEY,
        room_id TEXT NOT NULL,
        hostname TEXT NOT NULL,
        status TEXT NOT NULL,
        capabilities_json TEXT NOT NULL,
        last_heartbeat_at INTEGER NOT NULL,
        registered_at INTEGER NOT NULL,
        completed_tasks INTEGER NOT NULL DEFAULT 0,
        failed_tasks INTEGER NOT NULL DEFAULT 0,
        FOREIGN KEY (room_id) REFERENCES rooms(room_id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS jobs (
        job_id TEXT PRIMARY KEY,
        room_id TEXT NOT NULL,
        name TEXT NOT NULL,
        runtime TEXT NOT NULL,
        strategy TEXT NOT NULL,
        status TEXT NOT NULL,
        spec_json TEXT NOT NULL,
        result_json TEXT,
        error_code TEXT,
        error_message TEXT,
        created_at INTEGER NOT NULL,
        started_at INTEGER,
        completed_at INTEGER,
        FOREIGN KEY (room_id) REFERENCES rooms(room_id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS tasks (
        task_id TEXT PRIMARY KEY,
        job_id TEXT NOT NULL,
        room_id TEXT NOT NULL,
        task_index INTEGER NOT NULL,
        status TEXT NOT NULL,
        worker_id TEXT,
        attempt INTEGER NOT NULL DEFAULT 0,
        max_attempts INTEGER NOT NULL DEFAULT 3,
        spec_json TEXT NOT NULL,
        output_json TEXT,
        duration_ms INTEGER,
        download_ms INTEGER,
        compute_ms INTEGER,
        upload_ms INTEGER,
        error_code TEXT,
        error_message TEXT,
        created_at INTEGER NOT NULL,
        started_at INTEGER,
        completed_at INTEGER,
        FOREIGN KEY (job_id) REFERENCES jobs(job_id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS job_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        job_id TEXT NOT NULL,
        task_id TEXT NOT NULL,
        worker_id TEXT NOT NULL,
        stream TEXT NOT NULL,
        line TEXT NOT NULL,
        ts INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS artifacts (
        artifact_id TEXT PRIMARY KEY,
        room_id TEXT NOT NULL,
        job_id TEXT,
        filename TEXT NOT NULL,
        sha256 TEXT NOT NULL,
        size_bytes INTEGER NOT NULL,
        storage_path TEXT NOT NULL,
        created_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS audit_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        room_id TEXT,
        actor TEXT NOT NULL,
        action TEXT NOT NULL,
        details_json TEXT,
        ts INTEGER NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_workers_room ON workers(room_id);
      CREATE INDEX IF NOT EXISTS idx_jobs_room ON jobs(room_id);
      CREATE INDEX IF NOT EXISTS idx_tasks_job ON tasks(job_id);
      CREATE INDEX IF NOT EXISTS idx_logs_job ON job_logs(job_id);
      CREATE INDEX IF NOT EXISTS idx_artifacts_job ON artifacts(job_id);
    `);
  }

  insertRoom(room: RoomRecord): void {
    this.db
      .prepare(`INSERT INTO rooms (room_id, name, secret, created_at) VALUES (?, ?, ?, ?)`)
      .run(room.roomId, room.name, room.secret, room.createdAt);
  }

  getRoom(roomId: string): RoomRecord | null {
    const row = this.db
      .prepare(`SELECT room_id, name, secret, created_at FROM rooms WHERE room_id = ?`)
      .get(roomId) as { room_id: string; name: string; secret: string; created_at: number } | undefined;
    if (!row) return null;
    return {
      roomId: row.room_id,
      name: row.name,
      secret: row.secret,
      createdAt: row.created_at,
    };
  }

  listRooms(): RoomRecord[] {
    const rows = this.db
      .prepare(`SELECT room_id, name, secret, created_at FROM rooms ORDER BY created_at DESC`)
      .all() as Array<{ room_id: string; name: string; secret: string; created_at: number }>;
    return rows.map((r) => ({
      roomId: r.room_id,
      name: r.name,
      secret: r.secret,
      createdAt: r.created_at,
    }));
  }

  upsertWorker(worker: Omit<WorkerRow, "completedTasks" | "failedTasks">): void {
    this.db
      .prepare(
        `INSERT INTO workers (worker_id, room_id, hostname, status, capabilities_json, last_heartbeat_at, registered_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(worker_id) DO UPDATE SET
           room_id = excluded.room_id,
           hostname = excluded.hostname,
           status = excluded.status,
           capabilities_json = excluded.capabilities_json,
           last_heartbeat_at = excluded.last_heartbeat_at`,
      )
      .run(
        worker.workerId,
        worker.roomId,
        worker.hostname,
        worker.status,
        worker.capabilitiesJson,
        worker.lastHeartbeatAt,
        worker.registeredAt,
      );
  }

  updateWorkerHeartbeat(
    workerId: string,
    status: string,
    capabilitiesJson: string,
    lastHeartbeatAt: number,
  ): void {
    this.db
      .prepare(
        `UPDATE workers SET status = ?, capabilities_json = ?, last_heartbeat_at = ? WHERE worker_id = ?`,
      )
      .run(status, capabilitiesJson, lastHeartbeatAt, workerId);
  }

  updateWorkerStatus(workerId: string, status: string): void {
    this.db.prepare(`UPDATE workers SET status = ? WHERE worker_id = ?`).run(status, workerId);
  }

  incrementWorkerStats(workerId: string, completedDelta: number, failedDelta: number): void {
    this.db
      .prepare(
        `UPDATE workers SET completed_tasks = completed_tasks + ?, failed_tasks = failed_tasks + ? WHERE worker_id = ?`,
      )
      .run(completedDelta, failedDelta, workerId);
  }

  deleteWorker(workerId: string): void {
    this.db.prepare(`DELETE FROM workers WHERE worker_id = ?`).run(workerId);
  }

  listWorkers(roomId?: string): WorkerRow[] {
    const stmt = roomId
      ? this.db.prepare(`SELECT * FROM workers WHERE room_id = ? ORDER BY worker_id ASC`)
      : this.db.prepare(`SELECT * FROM workers ORDER BY worker_id ASC`);
    const rows = (roomId ? stmt.all(roomId) : stmt.all()) as Array<Record<string, unknown>>;
    return rows.map((r) => ({
      workerId: String(r.worker_id),
      roomId: String(r.room_id),
      hostname: String(r.hostname),
      status: String(r.status),
      capabilitiesJson: String(r.capabilities_json),
      lastHeartbeatAt: Number(r.last_heartbeat_at),
      registeredAt: Number(r.registered_at),
      completedTasks: Number(r.completed_tasks),
      failedTasks: Number(r.failed_tasks),
    }));
  }

  insertJob(job: JobRow): void {
    this.db
      .prepare(
        `INSERT INTO jobs (job_id, room_id, name, runtime, strategy, status, spec_json, result_json, error_code, error_message, created_at, started_at, completed_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        job.jobId,
        job.roomId,
        job.name,
        job.runtime,
        job.strategy,
        job.status,
        job.specJson,
        job.resultJson,
        job.errorCode,
        job.errorMessage,
        job.createdAt,
        job.startedAt,
        job.completedAt,
      );
  }

  updateJob(
    jobId: string,
    patch: Partial<
      Pick<JobRow, "status" | "resultJson" | "errorCode" | "errorMessage" | "startedAt" | "completedAt">
    >,
  ): void {
    const current = this.getJob(jobId);
    if (!current) return;
    this.db
      .prepare(
        `UPDATE jobs SET status = ?, result_json = ?, error_code = ?, error_message = ?, started_at = ?, completed_at = ? WHERE job_id = ?`,
      )
      .run(
        patch.status ?? current.status,
        patch.resultJson !== undefined ? patch.resultJson : current.resultJson,
        patch.errorCode !== undefined ? patch.errorCode : current.errorCode,
        patch.errorMessage !== undefined ? patch.errorMessage : current.errorMessage,
        patch.startedAt !== undefined ? patch.startedAt : current.startedAt,
        patch.completedAt !== undefined ? patch.completedAt : current.completedAt,
        jobId,
      );
  }

  getJob(jobId: string): JobRow | null {
    const r = this.db.prepare(`SELECT * FROM jobs WHERE job_id = ?`).get(jobId) as
      | Record<string, unknown>
      | undefined;
    return r ? mapJobRow(r) : null;
  }

  listJobs(roomId?: string): JobRow[] {
    const stmt = roomId
      ? this.db.prepare(`SELECT * FROM jobs WHERE room_id = ? ORDER BY created_at DESC`)
      : this.db.prepare(`SELECT * FROM jobs ORDER BY created_at DESC`);
    const rows = (roomId ? stmt.all(roomId) : stmt.all()) as Array<Record<string, unknown>>;
    return rows.map(mapJobRow);
  }

  insertTask(task: TaskRow): void {
    this.db
      .prepare(
        `INSERT INTO tasks (
          task_id, job_id, room_id, task_index, status, worker_id, attempt, max_attempts,
          spec_json, output_json, duration_ms, download_ms, compute_ms, upload_ms,
          error_code, error_message, created_at, started_at, completed_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        task.taskId,
        task.jobId,
        task.roomId,
        task.taskIndex,
        task.status,
        task.workerId,
        task.attempt,
        task.maxAttempts,
        task.specJson,
        task.outputJson,
        task.durationMs,
        task.downloadMs,
        task.computeMs,
        task.uploadMs,
        task.errorCode,
        task.errorMessage,
        task.createdAt,
        task.startedAt,
        task.completedAt,
      );
  }

  updateTask(taskId: string, patch: Partial<TaskRow>): void {
    const current = this.getTask(taskId);
    if (!current) return;
    this.db
      .prepare(
        `UPDATE tasks SET
          status = ?, worker_id = ?, attempt = ?, output_json = ?,
          duration_ms = ?, download_ms = ?, compute_ms = ?, upload_ms = ?,
          error_code = ?, error_message = ?, started_at = ?, completed_at = ?
         WHERE task_id = ?`,
      )
      .run(
        patch.status ?? current.status,
        patch.workerId !== undefined ? patch.workerId : current.workerId,
        patch.attempt !== undefined ? patch.attempt : current.attempt,
        patch.outputJson !== undefined ? patch.outputJson : current.outputJson,
        patch.durationMs !== undefined ? patch.durationMs : current.durationMs,
        patch.downloadMs !== undefined ? patch.downloadMs : current.downloadMs,
        patch.computeMs !== undefined ? patch.computeMs : current.computeMs,
        patch.uploadMs !== undefined ? patch.uploadMs : current.uploadMs,
        patch.errorCode !== undefined ? patch.errorCode : current.errorCode,
        patch.errorMessage !== undefined ? patch.errorMessage : current.errorMessage,
        patch.startedAt !== undefined ? patch.startedAt : current.startedAt,
        patch.completedAt !== undefined ? patch.completedAt : current.completedAt,
        taskId,
      );
  }

  getTask(taskId: string): TaskRow | null {
    const r = this.db.prepare(`SELECT * FROM tasks WHERE task_id = ?`).get(taskId) as
      | Record<string, unknown>
      | undefined;
    return r ? mapTaskRow(r) : null;
  }

  listTasksForJob(jobId: string): TaskRow[] {
    const rows = this.db
      .prepare(`SELECT * FROM tasks WHERE job_id = ? ORDER BY task_index ASC`)
      .all(jobId) as Array<Record<string, unknown>>;
    return rows.map(mapTaskRow);
  }

  insertJobLog(log: Omit<JobLogRow, "id">): void {
    this.db
      .prepare(
        `INSERT INTO job_logs (job_id, task_id, worker_id, stream, line, ts) VALUES (?, ?, ?, ?, ?, ?)`,
      )
      .run(log.jobId, log.taskId, log.workerId, log.stream, log.line, log.ts);
  }

  listJobLogs(jobId: string, limit = 500): JobLogRow[] {
    const rows = this.db
      .prepare(`SELECT * FROM job_logs WHERE job_id = ? ORDER BY id ASC LIMIT ?`)
      .all(jobId, limit) as Array<Record<string, unknown>>;
    return rows.map(mapJobLogRow);
  }

  /** Return the most recent log rows across all jobs in chronological order. */
  listRecentLogs(limit = 500): JobLogRow[] {
    const rows = this.db
      .prepare(
        `SELECT * FROM (SELECT * FROM job_logs ORDER BY id DESC LIMIT ?) ORDER BY id ASC`,
      )
      .all(limit) as Array<Record<string, unknown>>;
    return rows.map(mapJobLogRow);
  }

  insertArtifact(art: ArtifactRow): void {
    this.db
      .prepare(
        `INSERT OR REPLACE INTO artifacts (artifact_id, room_id, job_id, filename, sha256, size_bytes, storage_path, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        art.artifactId,
        art.roomId,
        art.jobId,
        art.filename,
        art.sha256,
        art.sizeBytes,
        art.storagePath,
        art.createdAt,
      );
  }

  getArtifact(artifactId: string): ArtifactRow | null {
    const r = this.db.prepare(`SELECT * FROM artifacts WHERE artifact_id = ?`).get(artifactId) as
      | Record<string, unknown>
      | undefined;
    if (!r) return null;
    return {
      artifactId: String(r.artifact_id),
      roomId: String(r.room_id),
      jobId: r.job_id ? String(r.job_id) : null,
      filename: String(r.filename),
      sha256: String(r.sha256),
      sizeBytes: Number(r.size_bytes),
      storagePath: String(r.storage_path),
      createdAt: Number(r.created_at),
    };
  }

  listArtifactsForJob(jobId: string): ArtifactRow[] {
    const rows = this.db
      .prepare(`SELECT * FROM artifacts WHERE job_id = ?`)
      .all(jobId) as Array<Record<string, unknown>>;
    return rows.map((r) => ({
      artifactId: String(r.artifact_id),
      roomId: String(r.room_id),
      jobId: r.job_id ? String(r.job_id) : null,
      filename: String(r.filename),
      sha256: String(r.sha256),
      sizeBytes: Number(r.size_bytes),
      storagePath: String(r.storage_path),
      createdAt: Number(r.created_at),
    }));
  }

  deleteArtifact(artifactId: string): void {
    this.db.prepare(`DELETE FROM artifacts WHERE artifact_id = ?`).run(artifactId);
  }

  audit(roomId: string | null, actor: string, action: string, details?: Record<string, unknown>): void {
    this.db
      .prepare(
        `INSERT INTO audit_logs (room_id, actor, action, details_json, ts) VALUES (?, ?, ?, ?, ?)`,
      )
      .run(roomId, actor, action, details ? JSON.stringify(details) : null, Date.now());
  }

  close(): void {
    this.db.close();
  }
}

function mapJobRow(r: Record<string, unknown>): JobRow {
  return {
    jobId: String(r.job_id),
    roomId: String(r.room_id),
    name: String(r.name),
    runtime: String(r.runtime),
    strategy: String(r.strategy),
    status: String(r.status),
    specJson: String(r.spec_json),
    resultJson: r.result_json ? String(r.result_json) : null,
    errorCode: r.error_code ? String(r.error_code) : null,
    errorMessage: r.error_message ? String(r.error_message) : null,
    createdAt: Number(r.created_at),
    startedAt: r.started_at !== null && r.started_at !== undefined ? Number(r.started_at) : null,
    completedAt:
      r.completed_at !== null && r.completed_at !== undefined ? Number(r.completed_at) : null,
  };
}

function mapTaskRow(r: Record<string, unknown>): TaskRow {
  return {
    taskId: String(r.task_id),
    jobId: String(r.job_id),
    roomId: String(r.room_id),
    taskIndex: Number(r.task_index),
    status: String(r.status),
    workerId: r.worker_id ? String(r.worker_id) : null,
    attempt: Number(r.attempt),
    maxAttempts: Number(r.max_attempts),
    specJson: String(r.spec_json),
    outputJson: r.output_json ? String(r.output_json) : null,
    durationMs: r.duration_ms !== null && r.duration_ms !== undefined ? Number(r.duration_ms) : null,
    downloadMs: r.download_ms !== null && r.download_ms !== undefined ? Number(r.download_ms) : null,
    computeMs: r.compute_ms !== null && r.compute_ms !== undefined ? Number(r.compute_ms) : null,
    uploadMs: r.upload_ms !== null && r.upload_ms !== undefined ? Number(r.upload_ms) : null,
    errorCode: r.error_code ? String(r.error_code) : null,
    errorMessage: r.error_message ? String(r.error_message) : null,
    createdAt: Number(r.created_at),
    startedAt: r.started_at !== null && r.started_at !== undefined ? Number(r.started_at) : null,
    completedAt:
      r.completed_at !== null && r.completed_at !== undefined ? Number(r.completed_at) : null,
  };
}

function mapJobLogRow(r: Record<string, unknown>): JobLogRow {
  return {
    id: Number(r.id),
    jobId: String(r.job_id),
    taskId: String(r.task_id),
    workerId: String(r.worker_id),
    stream: String(r.stream),
    line: String(r.line),
    ts: Number(r.ts),
  };
}
