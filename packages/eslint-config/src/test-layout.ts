import { existsSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import type { Rule } from "eslint";
import { defineConfig } from "eslint/config";
import { exportSuffixRule } from "./naming.js";

const packageRoots = new Map<string, string | undefined>();

function findPackageRoot(dir: string): string | undefined {
  if (packageRoots.has(dir)) {
    return packageRoots.get(dir);
  }
  const parent = dirname(dir);
  const root = existsSync(join(dir, "package.json"))
    ? dir
    : parent === dir
      ? undefined
      : findPackageRoot(parent);
  packageRoots.set(dir, root);
  return root;
}

function expectedSource(path: string) {
  const name = path.slice(0, -".test.ts".length);
  return name.startsWith("scripts/") ? `${name}.ts` : `src/${name}.ts`;
}

function findProblem(filename: string) {
  const root = findPackageRoot(dirname(filename));
  if (root === undefined) {
    return undefined;
  }
  const file = relative(root, filename).split(sep).join("/");
  if (!file.startsWith("tests/")) {
    return undefined;
  }
  const path = file.slice("tests/".length);
  if (path.startsWith("support/") || path.startsWith("fixtures/")) {
    return undefined;
  }
  if (!path.endsWith(".test.ts")) {
    return { messageId: "misplaced", data: { file } };
  }
  const source = expectedSource(path);
  return existsSync(join(root, source))
    ? undefined
    : { messageId: "orphaned", data: { test: file, source } };
}

export const mirroredTestsRule: Rule.RuleModule = {
  meta: {
    type: "problem",
    docs: {
      description:
        "Require each test to mirror a source file, and helpers to live in tests/support or tests/fixtures",
    },
    messages: {
      orphaned:
        "{{test}} has no source at {{source}}; mirror the source path or move shared code to tests/support/.",
      misplaced:
        "{{file}} is not a .test.ts file; move it to tests/support/ or tests/fixtures/.",
    },
    schema: [],
  },
  create(context) {
    const problem = findProblem(context.filename);
    if (problem === undefined) {
      return {};
    }
    return {
      Program() {
        context.report({ loc: { line: 1, column: 0 }, ...problem });
      },
    };
  },
};

export const insaengPlugin = {
  rules: {
    "mirrored-tests": mirroredTestsRule,
    "export-suffix": exportSuffixRule,
  },
};

export function testLayout() {
  return defineConfig({
    name: "insaeng/test-layout",
    files: ["**/tests/**"],
    plugins: {
      insaeng: insaengPlugin,
    },
    rules: {
      "insaeng/mirrored-tests": "error",
    },
  });
}
