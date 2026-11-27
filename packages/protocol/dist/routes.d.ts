/** Canonical Coordinator HTTP endpoint paths and route builders shared across packages. */
export declare const COORDINATOR_ROUTES: {
    readonly ROOT: "/";
    readonly HEALTH: "/api/health";
    readonly OVERVIEW: "/api/overview";
    readonly ROOMS: "/api/rooms";
    readonly room: (roomId: string) => string;
    readonly WORKERS: "/api/workers";
    readonly worker: (workerId: string) => string;
    readonly JOBS: "/api/jobs";
    readonly job: (jobId: string) => string;
    readonly jobCancel: (jobId: string) => string;
    readonly jobLogs: (jobId: string) => string;
    readonly LOGS: "/api/logs";
    readonly DAEMON_LOGS: "/api/daemon-logs";
    readonly ARTIFACTS_INIT: "/api/artifacts/init";
    readonly ARTIFACTS_UPLOAD: "/api/artifacts/upload";
    readonly artifact: (artifactId: string) => string;
    readonly artifactStat: (artifactId: string) => string;
    readonly artifactChunk: (artifactId: string, chunkIndex: number) => string;
    readonly artifactFinalize: (artifactId: string) => string;
    readonly BENCHMARKS: "/api/benchmarks";
};
//# sourceMappingURL=routes.d.ts.map