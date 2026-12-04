import { defineConfig } from "eslint/config";
import eslintConfigPrettier from "eslint-config-prettier";
import tseslint from "typescript-eslint";

export interface InsaengOptions {
  /**
   * Directory the TypeScript project service resolves tsconfig files from.
   * Pass `import.meta.dirname` from the consuming `eslint.config.ts`.
   * Defaults to the directory ESLint runs in.
   */
  tsconfigRootDir?: string;
  /**
   * Globs, relative to `tsconfigRootDir`, for files that no tsconfig includes,
   * such as loose `.js` config files. They are type-checked with a default
   * project. Globs may not contain `**`.
   */
  allowDefaultProject?: string[];
}

export type InsaengConfig = ReturnType<typeof defineConfig>;

/**
 * Strict, type-aware ESLint flat config for insaeng services: typescript-eslint's
 * strict and stylistic type-checked presets, with formatting rules turned off
 * so Prettier owns formatting.
 */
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
    eslintConfigPrettier,
  );
}
