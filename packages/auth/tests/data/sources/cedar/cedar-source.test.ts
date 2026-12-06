import { cpSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  WasmCedarSource,
  type CedarRequest,
  type CedarSource,
} from "../../../../src/data/sources/cedar/cedar-source.js";

const fixtureDir = join(import.meta.dirname, "../../../fixtures/authz");
const tempDirs: string[] = [];

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true });
  }
});

function authzDirWith(policies: Record<string, string>): string {
  const dir = mkdtempSync(join(tmpdir(), "insaeng-authz-"));
  tempDirs.push(dir);
  cpSync(
    join(fixtureDir, "schema.cedarschema"),
    join(dir, "schema.cedarschema"),
  );
  cpSync(join(fixtureDir, "policies"), join(dir, "policies"), {
    recursive: true,
  });
  for (const [file, text] of Object.entries(policies)) {
    writeFileSync(join(dir, "policies", file), text);
  }
  return dir;
}

function readRequest(roles: string[]): CedarRequest {
  const principal = { type: "User", id: "user-1" };
  const resource = { type: "Note", id: "note-1" };
  return {
    principal,
    action: { type: "Action", id: "notes:read" },
    resource,
    entities: [
      {
        uid: principal,
        attrs: {},
        parents: roles.map((id) => ({ type: "Role", id })),
      },
      { uid: resource, attrs: { owner: principal }, parents: [] },
    ],
  };
}

describe("WasmCedarSource", () => {
  it("allows a request a policy permits", () => {
    const cedar: CedarSource = new WasmCedarSource({ dir: fixtureDir });

    expect(cedar.isAuthorized(readRequest(["viewer"]))).toBe(true);
  });

  it("denies a request no policy permits", () => {
    const cedar: CedarSource = new WasmCedarSource({ dir: fixtureDir });

    expect(cedar.isAuthorized(readRequest([]))).toBe(false);
  });

  it("loads every policy file in the policies folder", () => {
    const cedar: CedarSource = new WasmCedarSource({
      dir: authzDirWith({
        "guests.cedar":
          'permit (principal in Role::"guest", action == Action::"notes:read", resource);',
      }),
    });

    expect(cedar.isAuthorized(readRequest(["guest"]))).toBe(true);
  });

  it("throws with every error when policies do not match the schema", () => {
    const dir = authzDirWith({
      "invalid.cedar": [
        'permit (principal, action == Action::"notes:share", resource);',
        "permit (principal, action, resource) when { resource.title == 1 };",
      ].join("\n"),
    });

    expect(() => new WasmCedarSource({ dir })).toThrow(
      /invalid\.cedar#0.*notes:share[\s\S]*invalid\.cedar#1.*title/,
    );
  });

  it("throws with the file name when a policy does not parse", () => {
    const dir = authzDirWith({ "broken.cedar": "permit (principal" });

    expect(() => new WasmCedarSource({ dir })).toThrow(/broken\.cedar: /);
  });

  it("throws when a request does not match the schema", () => {
    const cedar: CedarSource = new WasmCedarSource({ dir: fixtureDir });
    const request = readRequest([]);

    expect(() =>
      cedar.isAuthorized({ ...request, resource: { type: "Role", id: "x" } }),
    ).toThrow(/Cedar authorization failed/);
  });
});
