import { describe, expect, it } from "vitest";
import {
  computeGssChunkSize,
  WorkStealingQueue,
  type QueuedTask,
} from "./work-stealing-queue.js";

describe("Guided Self-Scheduling (GSS) & Adaptive Micro-Chunking", () => {
  it("computes decreasing chunk sizes as remaining work shrinks", () => {
    const total = 100;
    const workers = 4;
    let remaining = total;
    const chunks: number[] = [];

    while (remaining > 0) {
      const c = computeGssChunkSize(remaining, workers, { factor: 2, minChunk: 1 });
      expect(c).toBeGreaterThanOrEqual(1);
      expect(c).toBeLessThanOrEqual(remaining);
      chunks.push(c);
      remaining -= c;
    }

    // Must finish all items
    expect(chunks.reduce((a, b) => a + b, 0)).toBe(100);

    // Initial chunk is larger (ceil(100 / (2 * 4)) = 13)
    expect(chunks[0]).toBe(13);

    // Chunks monotonically decrease or stay flat, never jump up
    for (let i = 1; i < chunks.length; i++) {
      expect(chunks[i]!).toBeLessThanOrEqual(chunks[i - 1]!);
    }

    // Near completion, chunks shrink to 1 (micro-chunks)
    const tailChunks = chunks.slice(-4);
    for (const c of tailChunks) {
      expect(c).toBe(1);
    }
  });

  it("strictly enforces minChunk, maxChunk, and workerCapacity limits", () => {
    // minChunk enforcement
    expect(computeGssChunkSize(50, 10, { minChunk: 5 })).toBe(5);

    // maxChunk enforcement
    expect(computeGssChunkSize(100, 2, { factor: 1, maxChunk: 10 })).toBe(10);

    // workerCapacity enforcement
    expect(computeGssChunkSize(100, 2, { workerCapacity: 3 })).toBe(3);

    // Zero or negative remaining items return 0
    expect(computeGssChunkSize(0, 4)).toBe(0);
    expect(computeGssChunkSize(-5, 4)).toBe(0);
  });

  it("prevents stragglers at the tail: remaining <= activeWorkers yields micro-chunks of 1", () => {
    for (let r = 1; r <= 5; r++) {
      const c = computeGssChunkSize(r, 5, { minChunk: 1 });
      expect(c).toBe(1);
    }
  });
});

describe("WorkStealingQueue atomic task leasing and stealing", () => {
  function makeTask(id: string, index: number, priority = 50): QueuedTask {
    return {
      taskId: id,
      jobId: "job-test-1",
      roomId: "room-test",
      taskIndex: index,
      priority,
      spec: { index, entrypoint: "main.py", args: [], env: {}, inputs: [] },
      status: "pending",
      attempt: 0,
      maxAttempts: 3,
      createdAt: 1000 + index,
    };
  }

  it("atomically leases micro-chunks to requesting workers without overlap or double-allocation", () => {
    const queue = new WorkStealingQueue(10_000);
    const tasks = Array.from({ length: 20 }, (_, i) => makeTask(`task-${i}`, i));
    queue.enqueueTasks(tasks);

    expect(queue.getPendingTasks("room-test")).toHaveLength(20);

    // Worker 1 claims tasks
    const w1Claimed = queue.claimTasksForWorker("worker-gpu-fast", "room-test", {
      activeWorkersCount: 2,
      workerCapacity: 4,
    });
    expect(w1Claimed.length).toBeGreaterThanOrEqual(1);
    expect(w1Claimed.length).toBeLessThanOrEqual(4);

    // Worker 2 claims tasks simultaneously
    const w2Claimed = queue.claimTasksForWorker("worker-cpu-slow", "room-test", {
      activeWorkersCount: 2,
      workerCapacity: 4,
    });
    expect(w2Claimed.length).toBeGreaterThanOrEqual(1);

    // Ensure zero overlap between claimed sets
    const w1Ids = new Set(w1Claimed.map((t) => t.taskId));
    for (const t of w2Claimed) {
      expect(w1Ids.has(t.taskId)).toBe(false);
    }

    // Leases are accurately registered
    for (const t of w1Claimed) {
      const lease = queue.getLease(t.taskId);
      expect(lease).toBeDefined();
      expect(lease?.workerId).toBe("worker-gpu-fast");
      expect(lease?.attempt).toBe(1);
    }
  });

  it("steals stranded tasks when lease expires or worker stalls", () => {
    const queue = new WorkStealingQueue(100); // 100ms lease
    const task = makeTask("task-straggler", 0);
    queue.enqueueTask(task);

    // Leased to worker-dead
    const claimed = queue.claimTasksForWorker("worker-dead", "room-test", {
      leaseTimeoutMs: 100,
    });
    expect(claimed).toHaveLength(1);
    expect(queue.getPendingTasks("room-test")).toHaveLength(0);

    // Before expiry: checkExpiredLeases returns empty
    const now = Date.now();
    expect(queue.checkExpiredLeases(now)).toHaveLength(0);

    // After expiry: lease is expired and task is returned to pending queue for stealing
    const expired = queue.checkExpiredLeases(now + 150);
    expect(expired).toHaveLength(1);
    expect(expired[0]?.task.taskId).toBe("task-straggler");
    expect(expired[0]?.previousWorkerId).toBe("worker-dead");

    // Task is pending again and can be stolen by worker-active
    const pending = queue.getPendingTasks("room-test");
    expect(pending).toHaveLength(1);

    const stolen = queue.claimTasksForWorker("worker-active", "room-test");
    expect(stolen).toHaveLength(1);
    expect(stolen[0]?.taskId).toBe("task-straggler");
    expect(queue.getLease("task-straggler")?.workerId).toBe("worker-active");
    expect(queue.getStats().stolenCount).toBe(1);
  });

  it("renews worker leases on heartbeat", () => {
    const queue = new WorkStealingQueue(200);
    const task = makeTask("task-renew", 0);
    queue.enqueueTask(task);

    queue.claimTasksForWorker("worker-1", "room-test", { leaseTimeoutMs: 200 });
    const originalLease = queue.getLease("task-renew")!;
    const originalExpiry = originalLease.expiresAt;

    // Simulate heartbeat 100ms later
    const renewed = queue.renewWorkerLeases("worker-1", originalLease.leasedAt + 100);
    expect(renewed).toBe(1);

    const updatedLease = queue.getLease("task-renew")!;
    expect(updatedLease.expiresAt).toBe(originalLease.leasedAt + 100 + 200);
    expect(updatedLease.expiresAt).toBeGreaterThan(originalExpiry);
  });

  it("handles worker disconnect: revokes leases and makes tasks instantly available for stealing", () => {
    const queue = new WorkStealingQueue(10_000);
    const tasks = [makeTask("t-1", 1), makeTask("t-2", 2)];
    queue.enqueueTasks(tasks);

    queue.claimTasksForWorker("worker-crash", "room-test", { maxTasks: 2 });
    expect(queue.getPendingTasks("room-test")).toHaveLength(0);

    // Worker crashes
    const revoked = queue.revokeWorkerLeases("worker-crash", "worker_lost");
    expect(revoked).toHaveLength(2);
    expect(queue.getPendingTasks("room-test")).toHaveLength(2);

    // Steal by backup worker
    const stolen = queue.claimTasksForWorker("worker-backup", "room-test", { maxTasks: 2 });
    expect(stolen).toHaveLength(2);
    expect(queue.getLease("t-1")?.workerId).toBe("worker-backup");
    expect(queue.getLease("t-2")?.workerId).toBe("worker-backup");
  });

  it("supports voluntary task yield and records completions accurately", () => {
    const queue = new WorkStealingQueue(10_000);
    const task = makeTask("t-yield", 0);
    queue.enqueueTask(task);

    queue.claimTasksForWorker("worker-busy", "room-test");
    expect(queue.getPendingTasks("room-test")).toHaveLength(0);

    // Worker yields task
    const yielded = queue.yieldTask("t-yield", "worker-busy");
    expect(yielded).toBe(true);
    expect(queue.getPendingTasks("room-test")).toHaveLength(1);

    // Worker 2 claims and completes it
    queue.claimTasksForWorker("worker-free", "room-test");
    const completed = queue.completeTask("t-yield", "worker-free");
    expect(completed).toBe(true);

    const stats = queue.getStats();
    expect(stats.completedCount).toBe(1);
    expect(stats.workerCompletions["worker-free"]).toBe(1);
  });

  it("actively steals unstarted tasks from a slower worker's backlog when queue is empty", () => {
    const queue = new WorkStealingQueue(10_000);
    const tasks = [makeTask("t-0", 0), makeTask("t-1", 1), makeTask("t-2", 2)];
    queue.enqueueTasks(tasks);

    // Worker 1 claims all 3 tasks
    const w1Claimed = queue.claimTasksForWorker("worker-slow", "room-test", { maxTasks: 3 });
    expect(w1Claimed).toHaveLength(3);
    expect(queue.getPendingTasks("room-test")).toHaveLength(0);

    // Worker 2 is idle and wants work. Queue has 0 pending tasks.
    // Worker 2 actively steals the latest assigned task from worker-slow!
    const stolen = queue.stealUnstartedTask("worker-fast", "room-test", "job-test-1", 10_000, 0);
    expect(stolen).toBeDefined();
    expect(stolen?.victimWorkerId).toBe("worker-slow");
    // LIFO work-stealing: should steal t-2 (the newest leased task)
    expect(stolen?.task.taskId).toBe("t-2");
    expect(stolen?.task.attempt).toBe(2);

    const lease2 = queue.getLease("t-2");
    expect(lease2?.workerId).toBe("worker-fast");
    expect(lease2?.attempt).toBe(2);
    expect(queue.getStats().stolenCount).toBe(1);

    // Worker-slow still has t-0 and t-1
    expect(queue.getLease("t-0")?.workerId).toBe("worker-slow");
    expect(queue.getLease("t-1")?.workerId).toBe("worker-slow");
  });

  it("prevents heartbeat spoofing: heartbeats cannot extend lease past hard maxExpiresAt without progress", () => {
    const queue = new WorkStealingQueue(100); // 100ms lease, maxExpiresAt = leasedAt + 300ms
    const task = makeTask("t-spoof", 0);
    queue.enqueueTask(task);

    queue.claimTasksForWorker("worker-spoof", "room-test", { leaseTimeoutMs: 100 });
    const lease = queue.getLease("t-spoof")!;
    const start = lease.leasedAt;

    // Worker heartbeats repeatedly at 50ms, 100ms, 200ms
    queue.renewWorkerLeases("worker-spoof", start + 50);
    expect(queue.getLease("t-spoof")!.expiresAt).toBe(start + 150);

    queue.renewWorkerLeases("worker-spoof", start + 200);
    expect(queue.getLease("t-spoof")!.expiresAt).toBe(start + 300);

    // At 350ms, worker heartbeats again, but maxExpiresAt is start + 300ms!
    queue.renewWorkerLeases("worker-spoof", start + 350);
    // expiresAt is clamped to maxExpiresAt (start + 300ms)
    expect(queue.getLease("t-spoof")!.expiresAt).toBe(start + 300);

    // At 350ms, the lease has expired because now (350ms) > expiresAt (300ms)!
    const expired = queue.checkExpiredLeases(start + 350);
    expect(expired).toHaveLength(1);
    expect(expired[0]?.task.taskId).toBe("t-spoof");
  });

  it("allows task.progress to legitimately extend lease beyond heartbeat limits", () => {
    const queue = new WorkStealingQueue(100);
    const task = makeTask("t-progress", 0);
    queue.enqueueTask(task);

    queue.claimTasksForWorker("worker-active", "room-test", { leaseTimeoutMs: 100 });
    const lease = queue.getLease("t-progress")!;
    const start = lease.leasedAt;

    // At 250ms, task sends real progress (hasProgress = true)
    const renewed = queue.renewTaskLease("t-progress", true, start + 250);
    expect(renewed).toBe(true);

    const updated = queue.getLease("t-progress")!;
    // maxExpiresAt was extended to 250 + 300 = 550ms!
    expect(updated.maxExpiresAt).toBe(start + 550);
    expect(updated.expiresAt).toBe(start + 350);
  });

  it("records lastWorkerId on failure and prioritizes alternate workers", () => {
    const queue = new WorkStealingQueue(10_000);
    const task1 = makeTask("t-fail-1", 0);
    const task2 = makeTask("t-fresh-2", 1);
    queue.enqueueTasks([task1, task2]);

    // Worker 1 claims task 1
    queue.claimTasksForWorker("worker-flaky", "room-test", { maxTasks: 1 });
    // Worker 1 fails task 1
    const { canRetry } = queue.failTask("t-fail-1", true, "worker-flaky");
    expect(canRetry).toBe(true);
    expect(queue.getTask("t-fail-1")?.lastWorkerId).toBe("worker-flaky");

    // When worker-flaky pulls next task, it gets t-fresh-2 first instead of t-fail-1!
    const claimedFlaky = queue.claimTasksForWorker("worker-flaky", "room-test", { maxTasks: 1 });
    expect(claimedFlaky[0]?.taskId).toBe("t-fresh-2");

    // Alternate worker claims the failed task
    const claimedOther = queue.claimTasksForWorker("worker-good", "room-test", { maxTasks: 1 });
    expect(claimedOther[0]?.taskId).toBe("t-fail-1");
  });
});
