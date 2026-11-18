import { createHash, randomUUID } from "node:crypto";
import {
  createReadStream,
  createWriteStream,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import type { IncomingMessage, ServerResponse } from "node:http";
import { join, resolve } from "node:path";
import type { ArtifactRef } from "@sharedots/protocol";
import type { CoordinatorDatabase } from "../storage/sqlite.js";

export interface ArtifactMeta {
  artifactId: string;
  roomId: string;
  jobId: string | null;
  filename: string;
  sha256: string;
  sizeBytes: number;
  storagePath: string;
  createdAt: number;
}

interface PendingUpload {
  artifactId: string;
  roomId: string;
  jobId: string | null;
  filename: string;
  expectedSha256: string;
  expectedSizeBytes: number;
  chunksDir: string;
}

export class ArtifactStore {
  private readonly blobsDir: string;
  private readonly stagingDir: string;
  private readonly pending = new Map<string, PendingUpload>();

  constructor(
    private readonly db: CoordinatorDatabase,
    baseDir: string,
  ) {
    this.blobsDir = resolve(baseDir, "blobs");
    this.stagingDir = resolve(baseDir, "staging");
    mkdirSync(this.blobsDir, { recursive: true });
    mkdirSync(this.stagingDir, { recursive: true });
  }

  /**
   * Store a complete buffer directly in content-addressed storage.
   */
  put(params: {
    roomId: string;
    jobId?: string | null;
    filename: string;
    data: Buffer;
    expectedSha256?: string;
    shared?: boolean;
  }): ArtifactRef {
    const sha256 = createHash("sha256").update(params.data).digest("hex");
    if (params.expectedSha256 && params.expectedSha256.toLowerCase() !== sha256) {
      throw new Error(
        `ARTIFACT_CORRUPT: SHA-256 mismatch (expected ${params.expectedSha256}, got ${sha256})`,
      );
    }
    const storagePath = join(this.blobsDir, sha256);
    if (!existsSync(storagePath)) {
      writeFileSync(storagePath, params.data);
    }
    const artifactId = `art-${randomUUID().slice(0, 12)}`;
    this.db.insertArtifact({
      artifactId,
      roomId: params.roomId,
      jobId: params.jobId ?? null,
      filename: params.filename,
      sha256,
      sizeBytes: params.data.byteLength,
      storagePath,
      createdAt: Date.now(),
    });
    return {
      artifactId,
      filename: params.filename,
      sha256,
      sizeBytes: params.data.byteLength,
      shared: params.shared ?? false,
    };
  }

  initChunkedUpload(params: {
    roomId: string;
    jobId?: string | null;
    filename: string;
    sizeBytes: number;
    sha256: string;
  }): { artifactId: string } {
    const artifactId = `art-${randomUUID().slice(0, 12)}`;
    const chunksDir = join(this.stagingDir, artifactId);
    mkdirSync(chunksDir, { recursive: true });
    this.pending.set(artifactId, {
      artifactId,
      roomId: params.roomId,
      jobId: params.jobId ?? null,
      filename: params.filename,
      expectedSha256: params.sha256.toLowerCase(),
      expectedSizeBytes: params.sizeBytes,
      chunksDir,
    });
    return { artifactId };
  }

  putChunk(artifactId: string, chunkIndex: number, data: Buffer, expectedChunkSha256?: string): void {
    const upload = this.pending.get(artifactId);
    if (!upload) {
      throw new Error(`Upload session not found for artifact '${artifactId}'`);
    }
    if (expectedChunkSha256) {
      const actual = createHash("sha256").update(data).digest("hex");
      if (actual !== expectedChunkSha256.toLowerCase()) {
        throw new Error(
          `ARTIFACT_CORRUPT: chunk ${chunkIndex} SHA-256 mismatch (expected ${expectedChunkSha256}, got ${actual})`,
        );
      }
    }
    const chunkPath = join(upload.chunksDir, `${String(chunkIndex).padStart(8, "0")}.chunk`);
    writeFileSync(chunkPath, data);
  }

  async finalizeChunkedUpload(
    artifactId: string,
    totalChunks: number,
    expectedSha256?: string,
  ): Promise<ArtifactRef> {
    const upload = this.pending.get(artifactId);
    if (!upload) {
      throw new Error(`Upload session not found for artifact '${artifactId}'`);
    }

    const targetSha = (expectedSha256 ?? upload.expectedSha256).toLowerCase();
    const assembledTemp = join(this.stagingDir, `${artifactId}.assembled`);
    const hash = createHash("sha256");
    let totalBytes = 0;

    try {
      const out = createWriteStream(assembledTemp);
      for (let i = 0; i < totalChunks; i++) {
        const chunkPath = join(upload.chunksDir, `${String(i).padStart(8, "0")}.chunk`);
        if (!existsSync(chunkPath)) {
          out.destroy();
          throw new Error(`Missing chunk ${i} of ${totalChunks} for artifact '${artifactId}'`);
        }
        const chunkBuf = readFileSync(chunkPath);
        hash.update(chunkBuf);
        totalBytes += chunkBuf.byteLength;
        out.write(chunkBuf);
      }
      await new Promise<void>((resolveWrite, rejectWrite) => {
        out.end(() => resolveWrite());
        out.on("error", rejectWrite);
      });

      const actualSha = hash.digest("hex");
      if (targetSha && actualSha !== targetSha) {
        throw new Error(
          `ARTIFACT_CORRUPT: final SHA-256 mismatch for '${artifactId}' (expected ${targetSha}, got ${actualSha})`,
        );
      }

      const finalPath = join(this.blobsDir, actualSha);
      if (!existsSync(finalPath)) {
        writeFileSync(finalPath, readFileSync(assembledTemp));
      }

      this.db.insertArtifact({
        artifactId,
        roomId: upload.roomId,
        jobId: upload.jobId,
        filename: upload.filename,
        sha256: actualSha,
        sizeBytes: totalBytes,
        storagePath: finalPath,
        createdAt: Date.now(),
      });

      return {
        artifactId,
        filename: upload.filename,
        sha256: actualSha,
        sizeBytes: totalBytes,
        shared: false,
      };
    } finally {
      this.pending.delete(artifactId);
      rmSync(upload.chunksDir, { recursive: true, force: true });
      rmSync(assembledTemp, { force: true });
    }
  }

  stat(artifactId: string): ArtifactMeta | null {
    return this.db.getArtifact(artifactId);
  }

  getBuffer(artifactId: string): Buffer | null {
    const meta = this.db.getArtifact(artifactId);
    if (!meta || !existsSync(meta.storagePath)) return null;
    return readFileSync(meta.storagePath);
  }

  /**
   * Serve artifact over HTTP with full RFC 7233 Range request support for chunked resume.
   */
  serveHttpDownload(artifactId: string, req: IncomingMessage, res: ServerResponse): void {
    const meta = this.db.getArtifact(artifactId);
    if (!meta || !existsSync(meta.storagePath)) {
      res.writeHead(404, { "content-type": "application/json" });
      res.end(JSON.stringify({ error: "Artifact not found" }));
      return;
    }

    const size = statSync(meta.storagePath).size;
    const rangeHeader = req.headers.range;

    if (rangeHeader && size > 0) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader.trim());
      if (!match) {
        res.writeHead(416, { "content-range": `bytes */${size}` });
        res.end();
        return;
      }
      const start = match[1] ? Number.parseInt(match[1], 10) : 0;
      const end = match[2] ? Math.min(Number.parseInt(match[2], 10), size - 1) : size - 1;
      if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= size) {
        res.writeHead(416, { "content-range": `bytes */${size}` });
        res.end();
        return;
      }

      const chunkLen = end - start + 1;
      res.writeHead(206, {
        "content-type": "application/octet-stream",
        "content-length": chunkLen,
        "content-range": `bytes ${start}-${end}/${size}`,
        "accept-ranges": "bytes",
        "x-artifact-sha256": meta.sha256,
        "x-artifact-filename": meta.filename,
      });
      createReadStream(meta.storagePath, { start, end }).pipe(res);
      return;
    }

    res.writeHead(200, {
      "content-type": "application/octet-stream",
      "content-length": size,
      "accept-ranges": "bytes",
      "x-artifact-sha256": meta.sha256,
      "x-artifact-filename": meta.filename,
    });
    createReadStream(meta.storagePath).pipe(res);
  }

  delete(artifactId: string): boolean {
    const meta = this.db.getArtifact(artifactId);
    if (!meta) return false;
    this.db.deleteArtifact(artifactId);
    return true;
  }

  cleanupJobArtifacts(jobId: string, preserveIds: Set<string> = new Set()): number {
    const arts = this.db.listArtifactsForJob(jobId);
    let deleted = 0;
    for (const art of arts) {
      if (preserveIds.has(art.artifactId)) continue;
      this.db.deleteArtifact(art.artifactId);
      deleted++;
    }
    // Garbage-collect unreferenced blobs safely if no DB records point to them
    const referencedShas = new Set<string>();
    const allRows = this.db.db.prepare(`SELECT DISTINCT sha256 FROM artifacts`).all() as Array<{
      sha256: string;
    }>;
    for (const r of allRows) {
      referencedShas.add(r.sha256);
    }
    for (const file of readdirSync(this.blobsDir)) {
      if (!referencedShas.has(file)) {
        rmSync(join(this.blobsDir, file), { force: true });
      }
    }
    return deleted;
  }

  /**
   * Evict artifacts older than `ttlMs` and garbage-collect unreferenced blobs.
   */
  evictExpired(ttlMs: number, now = Date.now()): number {
    if (ttlMs <= 0) return 0;
    const cutoff = now - ttlMs;
    const expired = this.db.db
      .prepare(`SELECT artifact_id FROM artifacts WHERE created_at < ?`)
      .all(cutoff) as Array<{ artifact_id: string }>;
    if (expired.length === 0) return 0;

    for (const row of expired) {
      this.db.deleteArtifact(row.artifact_id);
    }

    const referencedShas = new Set<string>();
    const allRows = this.db.db.prepare(`SELECT DISTINCT sha256 FROM artifacts`).all() as Array<{
      sha256: string;
    }>;
    for (const r of allRows) {
      referencedShas.add(r.sha256);
    }
    for (const file of readdirSync(this.blobsDir)) {
      if (!referencedShas.has(file)) {
        rmSync(join(this.blobsDir, file), { force: true });
      }
    }
    return expired.length;
  }
}
