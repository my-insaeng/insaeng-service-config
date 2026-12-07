import { join } from "node:path";
import type { Linter } from "eslint";
import { ESLint } from "eslint";
import { beforeAll, describe, expect, it } from "vitest";
import { insaeng } from "../src/index.js";

const packageDir = join(import.meta.dirname, "fixtures", "test-layout");

let results: Map<string, Linter.LintMessage[]>;

beforeAll(async () => {
  const eslint = new ESLint({
    cwd: packageDir,
    overrideConfigFile: true,
    overrideConfig: insaeng({ tsconfigRootDir: packageDir }),
  });
  const lintResults = await eslint.lintFiles(["tests"]);
  results = new Map(
    lintResults.map((result) => [
      result.filePath.slice(packageDir.length + 1),
      result.messages,
    ]),
  );
}, 60_000);

function problems(file: string) {
  const messages = results.get(file);
  if (messages === undefined) {
    throw new Error(`${file} was not linted`);
  }
  return messages.map(({ ruleId, line, message }) => ({
    ruleId,
    line,
    message,
  }));
}

describe("insaeng/mirrored-tests", () => {
  it.each([
    "tests/order/order-entity.test.ts",
    "tests/order/order-page.test.tsx",
    "tests/scripts/release.test.ts",
    "tests/support/build-order.ts",
  ])("accepts %s", (file) => {
    expect(problems(file)).toEqual([]);
  });

  it("rejects a test without a source file", () => {
    expect(problems("tests/order/order-repo.test.ts")).toEqual([
      {
        ruleId: "insaeng/mirrored-tests",
        line: 1,
        message:
          "tests/order/order-repo.test.ts has no source at src/order/order-repo.ts; mirror the source path or move shared code to tests/support/.",
      },
    ]);
  });

  it("rejects a .test.tsx without a .tsx source file", () => {
    expect(problems("tests/order/order-list-page.test.tsx")).toEqual([
      {
        ruleId: "insaeng/mirrored-tests",
        line: 1,
        message:
          "tests/order/order-list-page.test.tsx has no source at src/order/order-list-page.tsx; mirror the source path or move shared code to tests/support/.",
      },
    ]);
  });

  it("rejects a helper outside tests/support and tests/fixtures", () => {
    expect(problems("tests/order/build-order.ts")).toEqual([
      {
        ruleId: "insaeng/mirrored-tests",
        line: 1,
        message:
          "tests/order/build-order.ts is not a .test.ts or .test.tsx file; move it to tests/support/ or tests/fixtures/.",
      },
    ]);
  });
});
