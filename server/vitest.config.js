import { defineConfig } from "vitest/config";
export default defineConfig({ test: { environment: "node", env: { NODE_ENV: "test" }, testTimeout: 60_000, hookTimeout: 180_000, fileParallelism: false } });
