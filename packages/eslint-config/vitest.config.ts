import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/*.test.ts"],
    // Type-aware linting starts a TypeScript project service per run.
    testTimeout: 30_000,
  },
});
