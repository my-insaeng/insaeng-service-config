import { globSync } from "node:fs";
import { defineConfig } from "vitest/config";

const hasPackages = globSync("packages/*/package.json").length > 0;

export default defineConfig({
  test: {
    ...(hasPackages && { projects: ["packages/*"] }),
  },
});
