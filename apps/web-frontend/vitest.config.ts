import { resolve } from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.{test,spec}.{ts,tsx}"],
    testTimeout: 10000,
  },
  resolve: {
    alias: {
      "@": resolve(__dirname, "src"),
      "@sharedots/protocol/host-telemetry": resolve(__dirname, "../../packages/protocol/src/host-telemetry.ts"),
      "@sharedots/protocol": resolve(__dirname, "../../packages/protocol/src/index.ts"),
    },
  },
});
