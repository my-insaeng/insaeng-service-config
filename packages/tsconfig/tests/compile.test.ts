import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const require = createRequire(import.meta.url);
const tsc = join(
  dirname(require.resolve("typescript/package.json")),
  "bin",
  "tsc",
);
const fixtures = join(dirname(fileURLToPath(import.meta.url)), "fixtures");

function runTsc(...args: string[]) {
  const result = spawnSync(process.execPath, [tsc, ...args], {
    encoding: "utf8",
  });
  return { status: result.status, output: `${result.stdout}${result.stderr}` };
}

function compile(fixture: string) {
  return runTsc("--noEmit", "--pretty", "false", "-p", join(fixtures, fixture));
}

function errorCodes(output: string): string[] {
  return [...output.matchAll(/error (TS\d+):/g)].map((match) => match[1] ?? "");
}

describe("library preset", () => {
  it("emits declarations into the consumer's dist", () => {
    const { status, output } = runTsc(
      "--showConfig",
      "-p",
      join(fixtures, "ok"),
    );
    expect(status).toBe(0);
    const config = JSON.parse(output) as { compilerOptions: unknown };
    expect(config.compilerOptions).toMatchObject({
      outDir: "./dist",
      declaration: true,
      declarationMap: true,
    });
  });

  it("compiles strict-clean code", () => {
    const { status, output } = compile("ok");
    expect(output).toBe("");
    expect(status).toBe(0);
  });

  it("rejects unchecked index access", () => {
    const { status, output } = compile("unchecked-index");
    expect(status).toBe(2);
    expect(errorCodes(output)).toEqual(["TS18048"]);
  });

  it("rejects undefined for an optional property", () => {
    const { status, output } = compile("optional-undefined");
    expect(status).toBe(2);
    expect(errorCodes(output)).toEqual(["TS2375"]);
  });
});
