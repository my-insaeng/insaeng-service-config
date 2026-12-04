import { join } from "node:path";
import { ESLint } from "eslint";
import { describe, expect, it } from "vitest";
import { insaeng } from "@insaeng/eslint-config";

const fixtures = join(import.meta.dirname, "fixtures");

const eslint = new ESLint({
  cwd: fixtures,
  overrideConfigFile: true,
  overrideConfig: insaeng({ tsconfigRootDir: fixtures }),
});

async function ruleIds(fixture: string): Promise<(string | null)[]> {
  const [result] = await eslint.lintFiles([fixture]);
  if (result === undefined) {
    throw new Error(`ESLint returned no result for ${fixture}`);
  }
  return result.messages.map((message) => message.ruleId);
}

describe("insaeng()", () => {
  it("rejects explicit any", async () => {
    expect(await ruleIds("explicit-any.ts")).toContain(
      "@typescript-eslint/no-explicit-any",
    );
  });

  it("rejects a floating promise", async () => {
    expect(await ruleIds("floating-promise.ts")).toContain(
      "@typescript-eslint/no-floating-promises",
    );
  });

  it("accepts clean code", async () => {
    expect(await ruleIds("clean.ts")).toEqual([]);
  });
});
