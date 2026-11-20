import { resolve } from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["test/**/*.{test,spec}.{ts,tsx}", "src/**/*.{test,spec}.{ts,tsx}"],
    testTimeout: 10000,
  },
  resolve: {
    alias: {
      "@sharedots/sdk": resolve(__dirname, "../../packages/sdk/src/index.ts"),
    },
  },
});
