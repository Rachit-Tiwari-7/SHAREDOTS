import { CoordinatorServer } from "./server.js";

const host = process.env.HOST ?? process.env.SHAREDOTS_HOST ?? "0.0.0.0";
const port = Number.parseInt(process.env.PORT ?? "4000", 10);
const dataDir = process.env.SHAREDOTS_DATA_DIR ?? ".sharedots/coordinator";
const benchResultsDir = process.env.SHAREDOTS_BENCH_DIR ?? "scripts/bench/results";
const heartbeatTimeoutMs = Number.parseInt(
  process.env.SHAREDOTS_HEARTBEAT_TIMEOUT_MS ?? "15000",
  10,
);
const artifactTtlMs = Number.parseInt(
  process.env.SHAREDOTS_ARTIFACT_TTL_MS ?? String(24 * 60 * 60 * 1000),
  10,
);
const apiKey = process.env.SHAREDOTS_API_KEY || undefined;
const tlsCertPath = process.env.SHAREDOTS_TLS_CERT || undefined;
const tlsKeyPath = process.env.SHAREDOTS_TLS_KEY || undefined;

const server = new CoordinatorServer({
  host,
  port,
  dataDir,
  benchResultsDir,
  heartbeatTimeoutMs,
  artifactTtlMs,
  apiKey,
  tlsCertPath,
  tlsKeyPath,
});

await server.listen(port, host);

const shutdown = async () => {
  server.logger.info("Shutting down coordinator...");
  await server.close();
  process.exit(0);
};

process.on("SIGINT", () => void shutdown());
process.on("SIGTERM", () => void shutdown());
