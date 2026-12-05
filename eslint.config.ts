import { join } from "node:path";
import { insaeng } from "@insaeng/eslint-config";
import { defineConfig, globalIgnores } from "eslint/config";
import { boundaries } from "./packages/eslint-config/src/boundaries.ts";

const authDir = join(import.meta.dirname, "packages", "auth");

export default defineConfig(
  globalIgnores(["**/dist/", "packages/eslint-config/tests/fixtures/"]),
  insaeng({
    tsconfigRootDir: import.meta.dirname,
    allowDefaultProject: ["*.js", "*.mjs", "*.cjs"],
  }),
  {
    basePath: "packages/auth",
    extends: [boundaries({ rootDir: authDir })],
  },
);
