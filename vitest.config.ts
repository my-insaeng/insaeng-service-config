import { globSync } from "node:fs";
import { dirname } from "node:path";
import { configDefaults, defineConfig } from "vitest/config";

const packageDirs = globSync("packages/*/package.json").map(dirname);

export default defineConfig({
  test: {
    exclude: [...configDefaults.exclude, "**/tests/fixtures/**"],
    ...(packageDirs.length > 0 && {
      projects: packageDirs.map((root) => ({
        extends: true,
        test: { root },
      })),
    }),
  },
});
