import { insaeng } from "@insaeng/eslint-config";
import { defineConfig, globalIgnores } from "eslint/config";

export default defineConfig(
  globalIgnores(["**/dist/", "packages/*/tests/fixtures/"]),
  insaeng({
    tsconfigRootDir: import.meta.dirname,
    allowDefaultProject: [
      "*.js",
      "*.mjs",
      "*.cjs",
      "packages/*/*.js",
      "packages/*/*.mjs",
      "packages/*/*.cjs",
    ],
  }),
);
