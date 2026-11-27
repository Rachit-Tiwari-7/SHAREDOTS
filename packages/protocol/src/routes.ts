/** Canonical Coordinator HTTP endpoint paths and route builders shared across packages. */
export const COORDINATOR_ROUTES = {
  ROOT: "/",
  HEALTH: "/api/health",
  OVERVIEW: "/api/overview",
  ROOMS: "/api/rooms",
  room: (roomId: string) => `/api/rooms/${encodeURIComponent(roomId)}`,
  WORKERS: "/api/workers",
  worker: (workerId: string) => `/api/workers/${encodeURIComponent(workerId)}`,
  JOBS: "/api/jobs",
  job: (jobId: string) => `/api/jobs/${encodeURIComponent(jobId)}`,
  jobCancel: (jobId: string) => `/api/jobs/${encodeURIComponent(jobId)}/cancel`,
  jobLogs: (jobId: string) => `/api/jobs/${encodeURIComponent(jobId)}/logs`,
  LOGS: "/api/logs",
  DAEMON_LOGS: "/api/daemon-logs",
  ARTIFACTS_INIT: "/api/artifacts/init",
  ARTIFACTS_UPLOAD: "/api/artifacts/upload",
  artifact: (artifactId: string) => `/api/artifacts/${encodeURIComponent(artifactId)}`,
  artifactStat: (artifactId: string) => `/api/artifacts/${encodeURIComponent(artifactId)}/stat`,
  artifactChunk: (artifactId: string, chunkIndex: number) =>
    `/api/artifacts/${encodeURIComponent(artifactId)}/chunks/${chunkIndex}`,
  artifactFinalize: (artifactId: string) =>
    `/api/artifacts/${encodeURIComponent(artifactId)}/finalize`,
  BENCHMARKS: "/api/benchmarks",
} as const;
