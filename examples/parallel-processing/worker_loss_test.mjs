import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { Sharedots } from "../../packages/sdk/dist/index.js";

const __dirname = dirname(fileURLToPath(import.meta.url));

function parseArgs(argv) {
  const out = {
    coordinator: process.env.SHAREDOTS_COORDINATOR ?? "http://127.0.0.1:4000",
    roomId: process.env.SHAREDOTS_ROOM_ID ?? "",
    token: process.env.SHAREDOTS_TOKEN ?? "",
    killPid: 0,
    killWorkerId: "",
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--coordinator") out.coordinator = argv[++i];
    else if (a === "--room") out.roomId = argv[++i];
    else if (a === "--token") out.token = argv[++i];
    else if (a === "--kill-pid") out.killPid = Number.parseInt(argv[++i], 10);
    else if (a === "--kill-worker-id") out.killWorkerId = argv[++i];
  }
  return out;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (!opts.roomId || !opts.token || !opts.killPid) {
    throw new Error("Usage: node worker_loss_test.mjs --coordinator URL --room ID --token SECRET --kill-pid PID");
  }

  const client = new Sharedots({ coordinator: opts.coordinator, token: opts.token });
  const room = await client.connect(opts.roomId);

  const scriptPath = resolve(__dirname, "batch_task.py");
  const scriptRef = await room.uploadArtifact(scriptPath, "batch_task.py", { shared: true });

  // Submit 6 independent tasks taking ~2.5s each so both workers receive tasks
  const taskCount = 6;
  const tasks = [];
  for (let i = 0; i < taskCount; i++) {
    tasks.push({
      index: i,
      name: `recovery-task-${i}`,
      entrypoint: "batch_task.py",
      args: [String(i), "2.5"],
      env: {},
      inputs: [],
      outputFilename: `batch_${i}.json`,
    });
  }

  const job = await room.submit({
    name: "worker-loss-recovery-test",
    runtime: "python",
    execution: { strategy: "task-parallel", workers: "auto" },
    resources: { cpu: 2, memory: "256MB", gpu: "none" },
    timeoutSec: 60,
    retry: { maxAttempts: 3 },
    sharedArtifacts: [scriptRef],
    tasks,
    aggregation: {
      type: "collect-json",
      outputFilename: "recovery_result.json",
    },
  });

  console.log(`[recovery] Submitted multi-task job ${job.jobId} (${taskCount} tasks)`);

  // Wait until at least one task is actively assigned/running on the victim worker (or 2 workers active)
  let killed = false;
  const killDeadline = Date.now() + 15_000;
  while (Date.now() < killDeadline) {
    const snap = await job.status();
    const activeOnVictim = snap.tasks.some(
      (t) =>
        (t.status === "assigned" || t.status === "running") &&
        (!opts.killWorkerId || t.workerId === opts.killWorkerId),
    );
    const distinctAssigned = new Set(
      snap.tasks.filter((t) => t.workerId).map((t) => t.workerId),
    );
    if (activeOnVictim && distinctAssigned.size >= 2) {
      console.log(
        `[recovery] Active tasks confirmed across ${distinctAssigned.size} workers. Sending SIGKILL to PID ${opts.killPid} (${opts.killWorkerId})...`,
      );
      try {
        process.kill(opts.killPid, "SIGKILL");
      } catch (err) {
        console.warn(`[recovery] SIGKILL warning: ${err}`);
      }
      killed = true;
      break;
    }
    await new Promise((r) => setTimeout(r, 150));
  }

  if (!killed) {
    throw new Error("Timed out waiting for tasks to be scheduled across both workers before SIGKILL");
  }

  // Wait for coordinator to detect loss, release reservations, reassign tasks to surviving worker, and complete
  const result = await job.result({ pollIntervalMs: 250, timeoutMs: 90_000 });
  const finalSnap = await job.status();
  const logs = await job.logs();

  // Verify reassignment actually occurred (at least one task has attempt >= 2 or system log shows reassignment)
  const hadRetry = finalSnap.tasks.some((t) => t.attempt >= 2);
  const hadReassignLog = logs.some((l) => l.stream === "system" && l.line.includes("reassigning"));

  if (!hadRetry && !hadReassignLog) {
    throw new Error("Expected at least one task reassignment after victim worker SIGKILL");
  }

  // Verify aggregated JSON contains all 6 task outputs
  if (!result.resultArtifactId) {
    throw new Error("Missing aggregated recovery_result.json artifact");
  }
  const aggBuf = await room.downloadArtifact(result.resultArtifactId);
  const items = JSON.parse(aggBuf.toString("utf8"));
  if (!Array.isArray(items) || items.length !== taskCount) {
    throw new Error(`Expected ${taskCount} aggregated results, got ${items?.length}`);
  }
  const indices = items.map((x) => x.taskIndex).sort((a, b) => a - b);
  for (let i = 0; i < taskCount; i++) {
    if (indices[i] !== i) {
      throw new Error(`Missing or duplicate task index in aggregated output: ${JSON.stringify(indices)}`);
    }
  }

  console.log(
    `[recovery] SUCCESS! Job ${job.jobId} recovered from SIGKILL of ${opts.killWorkerId} and completed all ${taskCount} tasks accurately (attempts: ${finalSnap.tasks.map((t) => t.attempt).join(",")}).`,
  );
}

main().catch((err) => {
  console.error(err instanceof Error ? err.stack : String(err));
  process.exit(1);
});
