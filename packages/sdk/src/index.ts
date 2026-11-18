export { Sharedots, type CreatedRoom, type SharedotsClientOptions } from "./client.js";
export { Room, type SubmitJobInput } from "./room.js";
export { JobHandle, type JobResultData, type JobStatusSnapshot } from "./job.js";
export { summarizeWorkers, type WorkerInfo } from "./worker.js";
export { formatBytes, normalizeResources, parseMemoryBytes } from "./resources.js";
export { TypedEventEmitter, type JobEventMap, type JobLogEvent, type JobProgressEvent } from "./events.js";
export type {
  ArtifactRef,
  ExecutionStrategy,
  Executor,
  JobSpec,
  JobSpecInput,
  ResourceRequirements,
  Runtime,
  TaskSpec,
  WorkerCapabilities,
} from "@sharedots/protocol";
