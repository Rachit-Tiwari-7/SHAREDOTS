/** Canonical Coordinator HTTP endpoint paths and route builders shared across packages. */
export const COORDINATOR_ROUTES = {
    ROOT: "/",
    HEALTH: "/api/health",
    OVERVIEW: "/api/overview",
    ROOMS: "/api/rooms",
    room: (roomId) => `/api/rooms/${encodeURIComponent(roomId)}`,
    WORKERS: "/api/workers",
    worker: (workerId) => `/api/workers/${encodeURIComponent(workerId)}`,
    JOBS: "/api/jobs",
    job: (jobId) => `/api/jobs/${encodeURIComponent(jobId)}`,
    jobCancel: (jobId) => `/api/jobs/${encodeURIComponent(jobId)}/cancel`,
    jobLogs: (jobId) => `/api/jobs/${encodeURIComponent(jobId)}/logs`,
    LOGS: "/api/logs",
    DAEMON_LOGS: "/api/daemon-logs",
    ARTIFACTS_INIT: "/api/artifacts/init",
    ARTIFACTS_UPLOAD: "/api/artifacts/upload",
    artifact: (artifactId) => `/api/artifacts/${encodeURIComponent(artifactId)}`,
    artifactStat: (artifactId) => `/api/artifacts/${encodeURIComponent(artifactId)}/stat`,
    artifactChunk: (artifactId, chunkIndex) => `/api/artifacts/${encodeURIComponent(artifactId)}/chunks/${chunkIndex}`,
    artifactFinalize: (artifactId) => `/api/artifacts/${encodeURIComponent(artifactId)}/finalize`,
    BENCHMARKS: "/api/benchmarks",
};
//# sourceMappingURL=routes.js.map