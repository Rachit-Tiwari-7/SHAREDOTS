import type { JobSpecInput } from "@sharedots/protocol";
import { PRESET_SCRIPTS } from "@sharedots/presets";
import type { Room } from "sharedots";
import type { ActiveJobState, ClusterWorker, WorkerClusterStatus } from "../context/ClusterContext.js";

function areWorkersEqual(a: ClusterWorker, b: ClusterWorker): boolean {
  return (
    a.workerId === b.workerId &&
    a.status === b.status &&
    a.activeTaskId === b.activeTaskId &&
    a.cpuUtilization === b.cpuUtilization &&
    a.memoryUtilization === b.memoryUtilization &&
    a.offlineCountdown === b.offlineCountdown &&
    a.cpuCores === b.cpuCores &&
    a.memoryTotalBytes === b.memoryTotalBytes &&
    a.memoryAvailableBytes === b.memoryAvailableBytes &&
    a.ip === b.ip &&
    a.hostname === b.hostname &&
    a.os === b.os &&
    a.arch === b.arch &&
    a.latencyMs === b.latencyMs &&
    a.isDirect === b.isDirect &&
    a.relay === b.relay &&
    a.runtimes.join(",") === b.runtimes.join(",") &&
    a.gpus.length === b.gpus.length
  );
}

/** Maps raw coordinator /api/workers DTOs into TUI ClusterWorker state with grace countdown. */
export function mergeClusterWorkers(
  prev: ClusterWorker[],
  remoteWorkers: Array<Record<string, unknown>>,
  onWorkerExpired?: (worker: ClusterWorker) => void,
): ClusterWorker[] {
  const nextList: ClusterWorker[] = [];
  const seen = new Set<string>();

  for (const rw of remoteWorkers) {
    const wId = String(rw.workerId || "");
    seen.add(wId);
    const caps = (rw.capabilities as Record<string, unknown>) || {};
    const cpu = (caps.cpu as Record<string, unknown>) || {};
    const mem = (caps.memory as Record<string, unknown>) || {};
    const gpus = (caps.gpus as Array<Record<string, unknown>>) || [];
    const runtimes = (caps.supportedRuntimes as string[]) || [];
    const statusRaw = String(rw.status || "online").toLowerCase();
    const activeTaskIds = Array.isArray(rw.activeTaskIds)
      ? (rw.activeTaskIds as string[])
      : rw.activeTaskId
        ? [String(rw.activeTaskId)]
        : [];

    let clusterStatus: WorkerClusterStatus = "IDLE";
    if (statusRaw === "offline") {
      clusterStatus = "OFFLINE";
    } else if (statusRaw === "busy" || activeTaskIds.length > 0 || rw.activeJobId) {
      clusterStatus = "BUSY";
    }

    const existing = prev.find((w) => w.workerId === wId);
    const ip = String(rw.ip || rw.address || existing?.ip || "127.0.0.1");

    nextList.push({
      workerId: wId,
      hostname: String(caps.hostname || existing?.hostname || `worker-${wId.slice(0, 8)}`),
      ip,
      os: String(caps.operatingSystem || "Linux"),
      arch: String(caps.architecture || "x86_64"),
      latencyMs: existing?.latencyMs || Math.floor(Math.random() * 20 + 8),
      isDirect: existing?.isDirect ?? true,
      relay: existing?.relay,
      cpuCores: Number(cpu.cores || 4),
      cpuUtilization: Number(cpu.utilization || 0),
      memoryTotalBytes: Number(mem.total || 8 * 1024 * 1024 * 1024),
      memoryAvailableBytes: Number(mem.available || 4 * 1024 * 1024 * 1024),
      memoryUtilization: Number(mem.utilization || 0),
      gpus: gpus.map((g) => ({
        model: String(g.model || "GPU"),
        memoryTotal: Number(g.memoryTotal || 0),
        memoryAvailable: Number(g.memoryAvailable || 0),
      })),
      runtimes,
      status: clusterStatus,
      activeTaskId: activeTaskIds[0] ? String(activeTaskIds[0]) : undefined,
      lastHeartbeat: existing ? existing.lastHeartbeat : Date.now(),
      offlineCountdown: undefined,
    });
  }

  for (const old of prev) {
    if (!seen.has(old.workerId)) {
      const count = (old.offlineCountdown ?? 15) - 2;
      if (count > 0) {
        nextList.push({
          ...old,
          status: "OFFLINE",
          offlineCountdown: count,
        });
      } else {
        onWorkerExpired?.(old);
      }
    }
  }

  nextList.sort((a, b) => a.workerId.localeCompare(b.workerId));
  if (prev.length === nextList.length && prev.every((w, i) => areWorkersEqual(w, nextList[i]!))) {
    return prev;
  }
  return nextList;
}

function areJobsEqual(a: ActiveJobState, b: ActiveJobState): boolean {
  if (
    a.jobId !== b.jobId ||
    a.name !== b.name ||
    a.status !== b.status ||
    a.progressPercent !== b.progressPercent ||
    a.resultArtifactId !== b.resultArtifactId ||
    a.tasks.length !== b.tasks.length
  ) {
    return false;
  }
  return a.tasks.every((t, i) => {
    const bt = b.tasks[i]!;
    return t.taskId === bt.taskId && t.status === bt.status && t.percent === bt.percent;
  });
}

/** Merges coordinator /api/jobs snapshot into TUI ActiveJobState list. */
export function mergeClusterJobs(
  prev: ActiveJobState[],
  remoteJobs: Array<Record<string, unknown>>,
): ActiveJobState[] {
  if (remoteJobs.length === 0) return prev;
  const merged: ActiveJobState[] = [...prev];

  for (const rj of remoteJobs) {
    const jId = String(rj.jobId || "");
    const spec = (rj.spec as Record<string, unknown>) || {};
    const name = String(spec.name || rj.name || `Job ${jId.slice(0, 8)}`);
    const status = String(rj.status || "queued") as "queued" | "running" | "completed" | "failed";
    const rTasks = (rj.tasks as Array<Record<string, unknown>>) || [];
    const completedTasks = rTasks.filter((t) => t.status === "completed").length;
    const progressPercent =
      rTasks.length > 0
        ? Math.round((completedTasks / rTasks.length) * 100)
        : status === "completed"
          ? 100
          : 0;

    const existingIdx = merged.findIndex((j) => j.jobId === jId);
    const jobObj: ActiveJobState = {
      jobId: jId,
      name,
      status,
      progressPercent,
      tasks: rTasks.map((t) => ({
        taskId: String(t.taskId || ""),
        jobId: jId,
        workerId: String(t.workerId || ""),
        workerHost: String(t.workerId || "worker"),
        workerIp: "mesh",
        percent: t.status === "completed" ? 100 : t.status === "running" ? 50 : 0,
        status: (t.status as "pending" | "running" | "completed" | "failed") || "pending",
      })),
      durationMs:
        rj.finishedAt && rj.startedAt ? Number(rj.finishedAt) - Number(rj.startedAt) : undefined,
      resultArtifactId: rj.resultArtifactId ? String(rj.resultArtifactId) : undefined,
    };

    if (existingIdx >= 0) {
      merged[existingIdx] = { ...merged[existingIdx]!, ...jobObj };
    } else {
      merged.unshift(jobObj);
    }
  }

  if (prev.length === merged.length && prev.every((j, i) => areJobsEqual(j, merged[i]!))) {
    return prev;
  }
  return merged;
}

/** Uploads canonical preset Python entrypoints as shared artifacts when referenced by a JobSpec. */
export async function attachPresetScriptArtifacts(
  room: Room,
  spec: JobSpecInput,
  onWarn?: (msg: string) => void,
): Promise<JobSpecInput> {
  const resolvedSpec = JSON.parse(JSON.stringify(spec)) as JobSpecInput;
  const tasksList = resolvedSpec.tasks || [];
  const entrypoints = new Set(tasksList.map((t) => t.entrypoint).filter(Boolean));

  for (const entry of entrypoints) {
    const scriptBody = PRESET_SCRIPTS[entry as keyof typeof PRESET_SCRIPTS];
    if (!scriptBody) continue;
    try {
      const uploadedArt = await room.uploadArtifact(Buffer.from(scriptBody, "utf8"), entry, {
        shared: true,
      });
      for (const t of tasksList) {
        if (t.entrypoint === entry) {
          t.inputs = t.inputs || [];
          if (!t.inputs.some((inp) => inp.filename === entry)) {
            t.inputs.push(uploadedArt);
          }
        }
      }
    } catch (e) {
      onWarn?.(`Failed to bundle ${entry}: ${e instanceof Error ? e.message : String(e)}`);
    }
  }

  return resolvedSpec;
}
