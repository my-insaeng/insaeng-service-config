import { globSync } from "node:fs";
import { defineConfig } from "vitest/config";

// Vitest fails when a projects glob matches nothing, so list them only once a package exists.
const hasPackages = globSync("packages/*/package.json").length > 0;

export default defineConfig({
  test: {
    ...(hasPackages && { projects: ["packages/*"] }),
  },
});
