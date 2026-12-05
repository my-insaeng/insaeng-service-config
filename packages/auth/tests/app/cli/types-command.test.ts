import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  typesCommand,
  type TypesCommandDeps,
} from "../../../src/app/cli/types-command.js";

const tempDirs: string[] = [];

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true });
  }
});

function setup() {
  const cwd = mkdtempSync(join(tmpdir(), "insaeng-auth-cli-"));
  tempDirs.push(cwd);
  const deps = {
    readAuthzSchema: vi.fn(() => ({ namespaces: [] })),
    generateAuthzTypes: vi.fn(() => "export type Action = never;\n"),
    cwd,
    log: vi.fn(),
    error: vi.fn(),
  } satisfies TypesCommandDeps;
  const defaultOut = join(cwd, "src/domain/authz/authz-entity.ts");
  return { cwd, deps, defaultOut };
}

describe("typesCommand", () => {
  it("writes the generated types from the authz folder by default", () => {
    const { cwd, deps, defaultOut } = setup();

    expect(typesCommand(["types"], deps)).toBe(0);
    expect(deps.readAuthzSchema).toHaveBeenCalledWith(join(cwd, "authz"));
    expect(readFileSync(defaultOut, "utf8")).toBe(
      "export type Action = never;\n",
    );
  });

  it("honours --dir and --out", () => {
    const { cwd, deps } = setup();

    expect(
      typesCommand(["types", "--dir", "cedar", "--out", "authz.ts"], deps),
    ).toBe(0);
    expect(deps.readAuthzSchema).toHaveBeenCalledWith(join(cwd, "cedar"));
    expect(readFileSync(join(cwd, "authz.ts"), "utf8")).toBe(
      "export type Action = never;\n",
    );
  });

  it("passes --check when the file is up to date", () => {
    const { deps } = setup();
    typesCommand(["types"], deps);

    expect(typesCommand(["types", "--check"], deps)).toBe(0);
    expect(deps.error).not.toHaveBeenCalled();
  });

  it("fails --check naming the file when it is stale or missing", () => {
    const { deps, defaultOut } = setup();

    expect(typesCommand(["types", "--check"], deps)).toBe(1);
    typesCommand(["types"], deps);
    writeFileSync(defaultOut, "export type Action = string;\n");

    expect(typesCommand(["types", "--check"], deps)).toBe(1);
    expect(deps.error).toHaveBeenCalledTimes(2);
    expect(deps.error).toHaveBeenLastCalledWith(
      expect.stringMatching(/^src\/domain\/authz\/authz-entity\.ts is stale/),
    );
    expect(readFileSync(defaultOut, "utf8")).toBe(
      "export type Action = string;\n",
    );
  });

  it("prints usage for an unknown command or option", () => {
    const { deps } = setup();

    expect(typesCommand([], deps)).toBe(2);
    expect(typesCommand(["types", "--force"], deps)).toBe(2);
    expect(deps.error).toHaveBeenCalledWith(
      expect.stringMatching(/^Usage: insaeng-auth types/),
    );
  });
});
