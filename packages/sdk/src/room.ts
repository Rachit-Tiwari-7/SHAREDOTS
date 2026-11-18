import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import {
  computeRequestSignature,
  decodeEnvelope,
  type ArtifactRef,
  type JobSpecInput,
} from "@sharedots/protocol";
import WebSocket from "ws";
import type { JobLogEvent } from "./events.js";
import { JobHandle, type JobStatusSnapshot } from "./job.js";
import type { WorkerInfo } from "./worker.js";

const CHUNK_SIZE = 2 * 1024 * 1024;

export interface SubmitJobInput extends Omit<JobSpecInput, "specVersion"> {
  specVersion?: 1;
}

export class Room {
  private ws: WebSocket | null = null;
  private readonly activeJobs = new Map<string, JobHandle>();

  constructor(
    readonly coordinatorUrl: string,
    readonly roomId: string,
    private readonly token: string,
  ) {}

  private authHeaders(method: string, path: string): Record<string, string> {
    const ts = Math.floor(Date.now() / 1000);
    const sig = computeRequestSignature(this.token, method, path, ts, this.roomId);
    return {
      "x-sharedots-room": this.roomId,
      "x-sharedots-ts": String(ts),
      "x-sharedots-sig": sig,
    };
  }

  /**
   * Open an optional live event WebSocket connection for real-time progress and logs.
   */
  async subscribe(): Promise<void> {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) return;
    const wsUrl = this.coordinatorUrl.replace(/^http/, "ws").replace(/\/$/, "") + "/ws";
    const headers = {
      ...this.authHeaders("GET", "/ws"),
      "x-sharedots-role": "client",
    };

    const ws = new WebSocket(wsUrl, { headers });
    await new Promise<void>((resolveOpen, rejectOpen) => {
      ws.once("open", () => resolveOpen());
      ws.once("error", rejectOpen);
    });

    ws.on("message", (data: Buffer) => {
      try {
        const env = decodeEnvelope(data);
        if (env.type === "job.log") {
          const p = env.payload as unknown as JobLogEvent;
          this.activeJobs.get(p.jobId)?._dispatchLog(p);
        } else if (env.type === "task.progress") {
          const p = env.payload as {
            jobId: string;
            taskId: string;
            workerId: string;
            percent: number;
            message?: string;
          };
          this.activeJobs.get(p.jobId)?._dispatchProgress(p);
        }
      } catch {
        // Ignore non-envelope frames
      }
    });

    this.ws = ws;
  }

  disconnect(): void {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }

  async listWorkers(): Promise<WorkerInfo[]> {
    const res = await fetch(
      `${this.coordinatorUrl}/api/workers?roomId=${encodeURIComponent(this.roomId)}`,
    );
    if (!res.ok) throw new Error(`Failed to list workers: HTTP ${res.status}`);
    const data = (await res.json()) as { workers: WorkerInfo[] };
    return data.workers;
  }

  async waitForWorkers(minCount: number, timeoutMs = 30_000): Promise<WorkerInfo[]> {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      const workers = await this.listWorkers();
      const online = workers.filter((w) => w.status !== "offline");
      if (online.length >= minCount) {
        return online;
      }
      await new Promise((r) => setTimeout(r, 250));
    }
    throw new Error(`Timed out waiting for ${minCount} online workers in room ${this.roomId}`);
  }

  async uploadArtifact(
    source: Buffer | string,
    filename?: string,
    options?: { jobId?: string; shared?: boolean },
  ): Promise<ArtifactRef> {
    let data: Buffer;
    let resolvedName: string;
    if (typeof source === "string") {
      const abs = resolve(source);
      data = readFileSync(abs);
      resolvedName = filename ?? basename(abs);
    } else {
      data = source;
      resolvedName = filename ?? "artifact.bin";
    }

    const sha256 = createHash("sha256").update(data).digest("hex");

    // Use chunked upload protocol for payloads > 2 MiB, or single-shot for smaller artifacts
    if (data.byteLength > CHUNK_SIZE) {
      const initPath = "/api/artifacts/init";
      const initRes = await fetch(`${this.coordinatorUrl}${initPath}`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          ...this.authHeaders("POST", initPath),
        },
        body: JSON.stringify({
          jobId: options?.jobId ?? null,
          filename: resolvedName,
          sizeBytes: data.byteLength,
          sha256,
        }),
      });
      if (!initRes.ok) {
        throw new Error(`Artifact init failed (${initRes.status}): ${await initRes.text()}`);
      }
      const { artifactId } = (await initRes.json()) as { artifactId: string };

      const totalChunks = Math.ceil(data.byteLength / CHUNK_SIZE);
      for (let i = 0; i < totalChunks; i++) {
        const chunk = data.subarray(i * CHUNK_SIZE, Math.min((i + 1) * CHUNK_SIZE, data.byteLength));
        const chunkSha = createHash("sha256").update(chunk).digest("hex");
        const chunkPath = `/api/artifacts/${artifactId}/chunks/${i}`;
        const putRes = await fetch(`${this.coordinatorUrl}${chunkPath}`, {
          method: "PUT",
          headers: {
            "content-type": "application/octet-stream",
            "x-chunk-sha256": chunkSha,
            ...this.authHeaders("PUT", chunkPath),
          },
          body: chunk,
        });
        if (!putRes.ok) {
          throw new Error(`Artifact chunk ${i} upload failed (${putRes.status}): ${await putRes.text()}`);
        }
      }

      const finPath = `/api/artifacts/${artifactId}/finalize`;
      const finRes = await fetch(`${this.coordinatorUrl}${finPath}`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          ...this.authHeaders("POST", finPath),
        },
        body: JSON.stringify({ totalChunks, sha256 }),
      });
      if (!finRes.ok) {
        throw new Error(`Artifact finalize failed (${finRes.status}): ${await finRes.text()}`);
      }
      const ref = (await finRes.json()) as ArtifactRef;
      return { ...ref, shared: options?.shared ?? false };
    }

    const uploadPath = "/api/artifacts/upload";
    const qs = new URLSearchParams({ filename: resolvedName });
    if (options?.jobId) qs.set("jobId", options.jobId);
    if (options?.shared) qs.set("shared", "true");

    const res = await fetch(`${this.coordinatorUrl}${uploadPath}?${qs.toString()}`, {
      method: "POST",
      headers: {
        "content-type": "application/octet-stream",
        "x-sha256": sha256,
        ...this.authHeaders("POST", uploadPath),
      },
      body: data,
    });
    if (!res.ok) {
      throw new Error(`Artifact upload failed (${res.status}): ${await res.text()}`);
    }
    return (await res.json()) as ArtifactRef;
  }

  async downloadArtifact(artifactId: string): Promise<Buffer> {
    const dlPath = `/api/artifacts/${encodeURIComponent(artifactId)}`;
    const res = await fetch(`${this.coordinatorUrl}${dlPath}`, {
      headers: this.authHeaders("GET", dlPath),
    });
    if (!res.ok) {
      throw new Error(`Artifact download failed (${res.status}): ${await res.text()}`);
    }
    const buf = Buffer.from(await res.arrayBuffer());
    const expectedSha = res.headers.get("x-artifact-sha256");
    if (expectedSha) {
      const actualSha = createHash("sha256").update(buf).digest("hex");
      if (actualSha !== expectedSha.toLowerCase()) {
        throw new Error(`ARTIFACT_CORRUPT: downloaded artifact ${artifactId} failed SHA-256 verification`);
      }
    }
    return buf;
  }

  async submit(spec: SubmitJobInput): Promise<JobHandle> {
    const sharedArtifacts: ArtifactRef[] = [...(spec.sharedArtifacts ?? [])];

    // If `input` points to a local directory or file, upload its files automatically as sharedArtifacts
    if (spec.input && existsSync(resolve(spec.input))) {
      const absInput = resolve(spec.input);
      const st = statSync(absInput);
      const existingNames = new Set(sharedArtifacts.map((a) => a.filename));
      if (st.isDirectory()) {
        for (const entry of readdirSync(absInput)) {
          const full = join(absInput, entry);
          if (statSync(full).isFile() && !existingNames.has(entry)) {
            sharedArtifacts.push(await this.uploadArtifact(full, entry, { shared: true }));
          }
        }
      } else if (st.isFile() && !existingNames.has(basename(absInput))) {
        sharedArtifacts.push(await this.uploadArtifact(absInput, basename(absInput), { shared: true }));
      }
    }

    const payload = {
      specVersion: 1 as const,
      ...spec,
      sharedArtifacts,
    };

    const jobPath = "/api/jobs";
    const res = await fetch(`${this.coordinatorUrl}${jobPath}`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...this.authHeaders("POST", jobPath),
      },
      body: JSON.stringify({ spec: payload }),
    });

    if (!res.ok) {
      const errBody = (await res.json().catch(() => ({ error: res.statusText }))) as {
        code?: string;
        error?: string;
      };
      const err = new Error(
        `Job submission failed (${res.status}) [${errBody.code ?? "ERROR"}]: ${errBody.error ?? res.statusText}`,
      );
      (err as Error & { code?: string }).code = errBody.code;
      throw err;
    }

    const detail = (await res.json()) as JobStatusSnapshot;
    const handle = new JobHandle(detail, {
      getJob: (id) => this.getJob(id),
      getJobLogs: (id) => this.getJobLogs(id),
      cancelJob: (id, reason) => this.cancelJob(id, reason),
      downloadArtifact: (id) => this.downloadArtifact(id),
    });
    this.activeJobs.set(detail.jobId, handle);
    return handle;
  }

  async getJob(jobId: string): Promise<JobStatusSnapshot> {
    const res = await fetch(`${this.coordinatorUrl}/api/jobs/${encodeURIComponent(jobId)}`);
    if (!res.ok) throw new Error(`Failed to fetch job ${jobId}: HTTP ${res.status}`);
    return (await res.json()) as JobStatusSnapshot;
  }

  async listJobs(): Promise<JobStatusSnapshot[]> {
    const res = await fetch(
      `${this.coordinatorUrl}/api/jobs?roomId=${encodeURIComponent(this.roomId)}`,
    );
    if (!res.ok) throw new Error(`Failed to list jobs: HTTP ${res.status}`);
    const data = (await res.json()) as { jobs: JobStatusSnapshot[] };
    return data.jobs;
  }

  async getJobLogs(jobId: string): Promise<JobLogEvent[]> {
    const res = await fetch(`${this.coordinatorUrl}/api/jobs/${encodeURIComponent(jobId)}/logs`);
    if (!res.ok) throw new Error(`Failed to fetch logs for job ${jobId}: HTTP ${res.status}`);
    const data = (await res.json()) as { logs: JobLogEvent[] };
    return data.logs;
  }

  async cancelJob(jobId: string, reason?: string): Promise<JobStatusSnapshot> {
    const cancelPath = `/api/jobs/${encodeURIComponent(jobId)}/cancel`;
    const res = await fetch(`${this.coordinatorUrl}${cancelPath}`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...this.authHeaders("POST", cancelPath),
      },
      body: JSON.stringify({ reason }),
    });
    if (!res.ok) throw new Error(`Failed to cancel job ${jobId}: HTTP ${res.status}`);
    return (await res.json()) as JobStatusSnapshot;
  }
}
