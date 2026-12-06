import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TypesCommand } from "../../../src/app/cli/types-command.js";

const tempDirs: string[] = [];

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true });
  }
});

function setup() {
  const cwd = mkdtempSync(join(tmpdir(), "insaeng-auth-cli-"));
  tempDirs.push(cwd);
  const read = vi.fn(() => ({ namespaces: [] }));
  const error = vi.fn();
  const command = new TypesCommand({
    schemaReader: { read },
    generateAuthzTypes: {
      execute: vi.fn(() => "export type Action = never;\n"),
    },
    cwd,
    log: vi.fn(),
    error,
  });
  const defaultOut = join(cwd, "src/domain/authz/authz-entity.ts");
  return { cwd, command, read, error, defaultOut };
}

describe("TypesCommand", () => {
  it("writes the generated types from the authz folder by default", () => {
    const { cwd, command, read, defaultOut } = setup();

    expect(command.run(["types"])).toBe(0);
    expect(read).toHaveBeenCalledWith(join(cwd, "authz"));
    expect(readFileSync(defaultOut, "utf8")).toBe(
      "export type Action = never;\n",
    );
  });

  it("honours --dir and --out", () => {
    const { cwd, command, read } = setup();

    expect(command.run(["types", "--dir", "cedar", "--out", "authz.ts"])).toBe(
      0,
    );
    expect(read).toHaveBeenCalledWith(join(cwd, "cedar"));
    expect(readFileSync(join(cwd, "authz.ts"), "utf8")).toBe(
      "export type Action = never;\n",
    );
  });

  it("passes --check when the file is up to date", () => {
    const { command, error } = setup();
    command.run(["types"]);

    expect(command.run(["types", "--check"])).toBe(0);
    expect(error).not.toHaveBeenCalled();
  });

  it("fails --check naming the file when it is stale or missing", () => {
    const { command, error, defaultOut } = setup();

    expect(command.run(["types", "--check"])).toBe(1);
    command.run(["types"]);
    writeFileSync(defaultOut, "export type Action = string;\n");

    expect(command.run(["types", "--check"])).toBe(1);
    expect(error).toHaveBeenCalledTimes(2);
    expect(error).toHaveBeenLastCalledWith(
      expect.stringMatching(/^src\/domain\/authz\/authz-entity\.ts is stale/),
    );
    expect(readFileSync(defaultOut, "utf8")).toBe(
      "export type Action = string;\n",
    );
  });

  it("prints usage for an unknown command or option", () => {
    const { command, error } = setup();

    expect(command.run([])).toBe(2);
    expect(command.run(["types", "--force"])).toBe(2);
    expect(error).toHaveBeenCalledWith(
      expect.stringMatching(/^Usage: insaeng-auth types/),
    );
  });
});
