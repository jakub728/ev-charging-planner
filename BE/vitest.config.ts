import { defineConfig } from "vitest/config";
import { config } from "dotenv";

const testEnv = config({ path: ".env.test" }).parsed ?? {};

export default defineConfig({
  test: {
    environment: "node",
    env: testEnv,
    globalSetup: "./tests/globalSetup.ts",
    setupFiles: "./tests/setup.ts",
    fileParallelism: false,
  },
});
