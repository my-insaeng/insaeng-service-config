import { createRequire } from "node:module";
import { createConfig } from "@boundaries/eslint-plugin/config";
import { defineConfig } from "eslint/config";
import { appSuffixes } from "./naming.js";

export interface BoundariesOptions {
  rootDir?: string | undefined;
}

const typescriptResolver = createRequire(import.meta.url).resolve(
  "eslint-import-resolver-typescript",
);

const bannedDomainPackages = [
  "hono",
  "@hono/.+",
  "pg",
  "pino",
  "node-pg-migrate",
];

const bannedDomainNodeModules = [
  "child_process",
  "cluster",
  "dgram",
  "dns",
  "fs",
  "http",
  "http2",
  "https",
  "inspector",
  "net",
  "os",
  "process",
  "readline",
  "repl",
  "sqlite",
  "stream",
  "tls",
  "tty",
  "v8",
  "vm",
  "worker_threads",
  "zlib",
];

const bannedDomainGlobals = ["fetch", "WebSocket", "EventSource"];

export function boundaries(options: BoundariesOptions = {}) {
  const { rootDir } = options;

  return defineConfig(
    {
      name: "insaeng/boundaries-resolver",
      files: ["src/**"],
      settings: {
        "import/resolver": {
          [typescriptResolver]: {
            alwaysTryTypes: true,
            ...(rootDir !== undefined && { project: rootDir }),
          },
        },
      },
    },
    createConfig({
      name: "insaeng/boundaries",
      files: ["src/**"],
      settings: {
        "boundaries/files": [
          { category: "domain", pattern: "src/domain/*/*-entity.ts" },
          { category: "port", pattern: "src/domain/*/*-repo.ts" },
          {
            category: "domain",
            pattern: "src/domain/*/use-cases/*-use-case.ts",
          },
          {
            category: "use-case-impl",
            pattern: "src/domain/*/use-cases/*-use-case-impl.ts",
          },
          { category: "data", pattern: "src/data/sources/*/*-source.ts" },
          { category: "data", pattern: "src/data/*/*-repo.ts" },
          ...Object.keys(appSuffixes).map((kind) => ({
            category: "app",
            pattern: `src/app/**/*-${kind}.ts`,
          })),
          { category: "main", pattern: "src/main.ts" },
          { category: "main", pattern: "src/dependencies.ts" },
        ],
        ...(rootDir !== undefined && {
          "boundaries/root-path": rootDir,
          "boundaries/flag-as-external": { outsideRootPath: true },
        }),
      },
      rules: {
        "boundaries/dependencies": [
          "error",
          {
            default: "disallow",
            checkUnknownLocals: true,
            policies: [
              {
                from: {
                  file: {
                    categories: [
                      "domain",
                      "port",
                      "use-case-impl",
                      "data",
                      "app",
                    ],
                  },
                },
                allow: { to: { file: { categories: "domain" } } },
              },
              {
                from: {
                  file: {
                    categories: ["domain", "port", "use-case-impl", "data"],
                  },
                },
                allow: { to: { file: { categories: "port" } } },
              },
              {
                from: { file: { categories: "data" } },
                allow: { to: { file: { categories: "data" } } },
              },
              {
                from: { file: { categories: "app" } },
                allow: { to: { file: { categories: "app" } } },
              },
              {
                from: { file: { categories: "main" } },
                allow: {
                  to: {
                    file: {
                      categories: [
                        "domain",
                        "port",
                        "use-case-impl",
                        "data",
                        "app",
                        "main",
                      ],
                    },
                  },
                },
              },
            ],
          },
        ],
        "boundaries/no-unknown-files": "error",
      },
    }),
    {
      name: "insaeng/domain-imports",
      files: ["src/domain/**"],
      rules: {
        "no-restricted-imports": [
          "error",
          {
            patterns: [
              {
                regex: `^(${bannedDomainPackages.join("|")})(/.*)?$`,
                message:
                  "The domain layer must not depend on frameworks or I/O libraries.",
              },
              {
                regex: `^(node:)?(${bannedDomainNodeModules.join("|")})(/.*)?$`,
                message: "The domain layer must not do I/O.",
              },
              {
                regex: "^@insaeng/auth(?!/domain$)(/.*)?$",
                message:
                  "The domain layer may import only @insaeng/auth/domain.",
              },
            ],
          },
        ],
        "no-restricted-globals": [
          "error",
          ...bannedDomainGlobals.map((name) => ({
            name,
            message: "The domain layer must not do I/O.",
          })),
        ],
        "no-restricted-properties": [
          "error",
          ...["globalThis", "global"].flatMap((object) =>
            bannedDomainGlobals.map((property) => ({
              object,
              property,
              message: "The domain layer must not do I/O.",
            })),
          ),
        ],
      },
    },
  );
}
