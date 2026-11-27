import { resolve } from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globals: false,
    environment: "node",
    pool: "threads",
    poolOptions: {
      threads: {
        isolate: true,
        minThreads: 2,
        maxThreads: process.env.CI ? 4 : undefined,
      },
      forks: {
        isolate: true,
      },
    },
    fileParallelism: true,
    testTimeout: 10000,
    hookTimeout: 10000,
    teardownTimeout: 5000,
    exclude: [
      "**/node_modules/**",
      "**/dist/**",
      "**/.next/**",
      "**/target/**",
      "**/.e2e-tmp/**",
    ],
  },
  resolve: {
    alias: {
      "@": resolve(__dirname, "apps/web-frontend/src"),
      "@sharedots/protocol/host-telemetry": resolve(__dirname, "packages/protocol/src/host-telemetry.ts"),
      "@sharedots/protocol": resolve(__dirname, "packages/protocol/src/index.ts"),
      "@sharedots/presets": resolve(__dirname, "packages/presets/src/index.ts"),
      "@sharedots/sdk": resolve(__dirname, "packages/sdk/src/index.ts"),
    },
  },
});
