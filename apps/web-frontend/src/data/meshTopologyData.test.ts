import { describe, expect, it } from "vitest";
import type { LiveJob, LiveWorker } from "@/lib/types";
import { buildMeshTopologyData } from "./meshTopologyData";

describe("mesh topology", () => {
  it("keeps an empty live coordinator distinct from the example", () => {
    expect(buildMeshTopologyData([], [], [], "live")).toEqual({
      source: "live", pools: [], computers: [], workloads: [], tasks: [], totalCores: 0,
    });
  });

  it("traces example partitions back to their workload and their assigned computer", () => {
    const mesh = buildMeshTopologyData();
    expect(mesh.source).toBe("example");
    expect(mesh.pools.map((pool) => pool.computerIds.length)).toEqual([5, 2, 3]);
    expect(new Set(mesh.tasks.map((task) => task.id)).size).toBe(mesh.tasks.length);
    const assignments = new Map(mesh.computers.flatMap((computer) =>
      computer.taskIds.map((id) => [id, computer.id] as const)));
    const workloads = new Map(mesh.workloads.flatMap((workload) =>
      workload.taskIds.map((id) => [id, workload.id] as const)));
    expect(mesh.tasks.every((task) => workloads.get(task.id) === task.workloadId)).toBe(true);
    expect(mesh.tasks.every((task) => (assignments.get(task.id) ?? null) === task.computerId)).toBe(true);
  });

  it("uses coordinator identities, hardware, task ownership and timings", () => {
    const worker: LiveWorker = {
      workerId: "node-42", roomId: "room-1", status: "busy",
      capabilities: {
        workerId: "node-42", hostname: "Lab PC", status: "busy",
        operatingSystem: "Linux", architecture: "arm64",
        cpu: { model: "ARM", cores: 4, utilization: 25 },
        memory: { total: 8192, available: 4096, utilization: 50 },
        gpus: [], supportedRuntimes: ["python"],
      },
      completedTasks: 7, failedTasks: 1, activeTaskIds: [], registeredAt: 0, lastHeartbeatAt: 0,
    };
    const task = {
      taskId: "unit-1", taskIndex: 0, workerId: worker.workerId, status: "completed", attempt: 1,
      durationMs: 39, computeMs: 27, downloadMs: 0, uploadMs: 12, errorCode: null, errorMessage: null,
    };
    const job: LiveJob = {
      jobId: "job-1", roomId: "room-1", name: "Aggregate tiles", runtime: "python",
      strategy: "task-parallel", status: "running", createdAt: 0, startedAt: 0, completedAt: null,
      errorCode: null, errorMessage: null, result: null,
      progress: { totalTasks: 2, completedTasks: 1, failedTasks: 0, runningTasks: 0, percent: 50 },
      tasks: [task, {
        ...task, taskId: "unit-2", taskIndex: 1, workerId: null, status: "pending", attempt: 0,
        durationMs: null, computeMs: null, downloadMs: null, uploadMs: null,
      }],
    };
    const mesh = buildMeshTopologyData([worker], [job]);
    expect(mesh.pools[0]).toMatchObject({ id: "room-1", computerIds: ["node-42"], workloadIds: ["job-1"] });
    expect(mesh.totalCores).toBe(4);
    expect(mesh.computers[0]).toMatchObject({ id: "node-42", name: "Lab PC", taskIds: ["unit-1"], completedTasks: 7 });
    expect(mesh.workloads[0].taskIds).toEqual(["unit-1", "unit-2"]);
    expect(mesh.tasks[0]).toMatchObject({ computerId: "node-42", downloadMs: 0, computeMs: 27 });
    expect(mesh.tasks[1]).toMatchObject({ computerId: null, status: "pending", durationMs: null });
  });
});
