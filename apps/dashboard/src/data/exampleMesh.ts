import type {
  MeshComputer,
  MeshPool,
  MeshTask,
  MeshTopologyData,
  MeshWorkload,
} from "./meshTopologyData";

const scenarios = [
  {
    id: "matrix",
    pool: "Matrix lab",
    description: "Five workstations share the right-hand matrix. Each computer multiplies a different block of rows before the results are joined in row order.",
    job: "Matrix multiplication",
    jobDescription: "Multiply two 5,120 × 5,120 matrices in blocks of eight rows, then concatenate the output blocks.",
    machines: ["Atlas", "Birch", "Cedar", "Drift", "Ember"],
    machineDescription: "A workstation loads the shared matrix and multiplies eight input rows at a time with NumPy.",
    cores: 16,
    cpuModel: "AMD Ryzen 9 7950X",
    memoryGiB: 64,
    platform: "Linux · x86_64",
    gpuModels: [],
    runtimes: ["python", "container"],
    partitions: 640,
    taskName: (i: number) => `Rows ${8 * i + 1}–${8 * (i + 1)}`,
    taskDescription: "Read this block of eight rows, multiply by the shared right-hand matrix and write the result block.",
  },
  {
    id: "simulation",
    pool: "Simulation lab",
    description: "Two desktops run independent Monte Carlo samples. Their hit counts can be combined into a single estimate of π.",
    job: "Monte Carlo estimation",
    jobDescription: "Estimate π from 640,000 points in the unit square. Each batch uses its own random seed.",
    machines: ["Finch", "Grove"],
    machineDescription: "A desktop samples random points and returns the number that fall inside the unit quarter-circle.",
    cores: 6,
    cpuModel: "Intel Core i5-8500",
    memoryGiB: 16,
    platform: "Windows · x86_64",
    gpuModels: [],
    runtimes: ["python", "wasm"],
    partitions: 256,
    taskName: (i: number) => `Sample batch ${i + 1}`,
    taskDescription: "Draw 2,500 points and count how many fall inside the quarter-circle.",
  },
  {
    id: "render",
    pool: "Frame studio",
    description: "Three computers render independent frame ranges. A frame batch can run on any available member of the room.",
    job: "Procedural frame rendering",
    jobDescription: "Render a sequence of 3,072 procedural frames. Each task writes an eight-frame RGB array.",
    machines: ["Halo", "Iris", "Juniper"],
    machineDescription: "A rendering computer generates a batch of eight frames and saves the array for collection.",
    cores: 4,
    cpuModel: "AMD Ryzen 3 4300G",
    memoryGiB: 16,
    platform: "Linux · x86_64",
    gpuModels: ["Radeon Graphics"],
    runtimes: ["python"],
    partitions: 384,
    taskName: (i: number) => `Frames ${8 * i}–${8 * i + 7}`,
    taskDescription: "Generate eight consecutive RGB frames with NumPy and save the frame batch as one output.",
  },
];

function createExampleMesh(): MeshTopologyData {
  const pools: MeshPool[] = [];
  const computers: MeshComputer[] = [];
  const workloads: MeshWorkload[] = [];
  const tasks: MeshTask[] = [];

  for (const scenario of scenarios) {
    const poolId = `example-room-${scenario.id}`;
    const workloadId = `example-job-${scenario.id}`;
    const members = scenario.machines.map((name): MeshComputer => ({
      kind: "computer",
      id: `example-worker-${name.toLowerCase()}`,
      name,
      description: scenario.machineDescription,
      poolId,
      cores: scenario.cores,
      cpuModel: scenario.cpuModel,
      memoryBytes: scenario.memoryGiB * 1024 ** 3,
      gpuModels: scenario.gpuModels,
      platform: scenario.platform,
      runtimes: scenario.runtimes,
      status: "busy",
      taskIds: [],
      completedTasks: 0,
      failedTasks: 0,
    }));
    const completed = Math.floor(scenario.partitions * 0.8);
    const taskIds: string[] = [];
    for (let index = 0; index < scenario.partitions; index++) {
      const id = `example-task-${scenario.id}-${index + 1}`;
      const dispatched = index < completed + members.length;
      const computer = dispatched ? members[index % members.length] : null;
      const status = index < completed ? "completed" : dispatched ? "running" : "pending";
      computer?.taskIds.push(id);
      if (computer && status === "completed") computer.completedTasks++;
      taskIds.push(id);
      tasks.push({
        kind: "task",
        id,
        name: scenario.taskName(index),
        description: scenario.taskDescription,
        poolId,
        workloadId,
        computerId: computer?.id ?? null,
        index,
        attempt: dispatched ? 1 : 0,
        status,
        durationMs: null,
        computeMs: null,
        downloadMs: null,
        uploadMs: null,
        errorCode: null,
        errorMessage: null,
      });
    }
    computers.push(...members);
    pools.push({
      kind: "pool",
      id: poolId,
      name: scenario.pool,
      description: scenario.description,
      computerIds: members.map((computer) => computer.id),
      workloadIds: [workloadId],
    });
    workloads.push({
      kind: "workload",
      id: workloadId,
      name: scenario.job,
      description: scenario.jobDescription,
      poolId,
      runtime: "python",
      strategy: "task-parallel",
      status: "running",
      taskIds,
    });
  }
  return {
    source: "example",
    pools,
    computers,
    workloads,
    tasks,
    totalCores: computers.reduce((sum, computer) => sum + computer.cores, 0),
  };
}

export const exampleMesh = createExampleMesh();
