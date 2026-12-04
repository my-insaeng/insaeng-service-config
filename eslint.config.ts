import { insaeng } from "@insaeng/eslint-config";
import { defineConfig, globalIgnores } from "eslint/config";

export default defineConfig(
  globalIgnores(["**/dist/", "packages/eslint-config/tests/fixtures/"]),
  insaeng({
    tsconfigRootDir: import.meta.dirname,
    allowDefaultProject: ["*.js", "*.mjs", "*.cjs"],
  }),
);
