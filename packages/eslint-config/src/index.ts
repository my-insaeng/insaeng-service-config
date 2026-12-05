import { defineConfig } from "eslint/config";
import eslintConfigPrettier from "eslint-config-prettier";
import tseslint from "typescript-eslint";
import { boundaries } from "./boundaries.js";
import { naming } from "./naming.js";
import { insaengPlugin, testLayout } from "./test-layout.js";

export interface InsaengOptions {
  tsconfigRootDir?: string;
  allowDefaultProject?: string[];
}

export type InsaengConfig = ReturnType<typeof defineConfig>;

export function insaeng(options: InsaengOptions = {}): InsaengConfig {
  const { tsconfigRootDir, allowDefaultProject } = options;

  return defineConfig(
    tseslint.configs.strictTypeChecked,
    tseslint.configs.stylisticTypeChecked,
    {
      languageOptions: {
        parserOptions: {
          projectService:
            allowDefaultProject === undefined ? true : { allowDefaultProject },
          ...(tsconfigRootDir !== undefined && { tsconfigRootDir }),
        },
      },
    },
    boundaries({ rootDir: tsconfigRootDir }),
    testLayout(),
    naming(insaengPlugin),
    eslintConfigPrettier,
  );
}
