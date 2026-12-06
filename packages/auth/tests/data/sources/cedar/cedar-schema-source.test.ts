import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  WasmCedarSchemaSource,
  type CedarSchemaSource,
} from "../../../../src/data/sources/cedar/cedar-schema-source.js";

const fixtureDir = join(import.meta.dirname, "../../../fixtures/authz");
const tempDirs: string[] = [];

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true });
  }
});

function authzDirWith(schema: string): string {
  const dir = mkdtempSync(join(tmpdir(), "insaeng-authz-"));
  tempDirs.push(dir);
  writeFileSync(join(dir, "schema.cedarschema"), schema);
  return dir;
}

const schemaSource: CedarSchemaSource = new WasmCedarSchemaSource();

describe("WasmCedarSchemaSource", () => {
  it("reads entity types and action ids from the schema", () => {
    const [namespace] = schemaSource.read(fixtureDir).namespaces;

    expect(namespace?.name).toBe("");
    expect(namespace?.actions.sort()).toEqual([
      "notes:delete",
      "notes:read",
      "notes:write",
    ]);
    expect(namespace?.entityTypes).toContainEqual({
      name: "Note",
      attributes: [
        {
          name: "owner",
          type: { kind: "entity", name: "User" },
          required: true,
        },
      ],
    });
    expect(namespace?.entityTypes).toContainEqual({
      name: "Role",
      attributes: [],
    });
  });

  it("resolves common, primitive, set, record and extension types", () => {
    const dir = authzDirWith(
      [
        "type Meta = { flag: Bool, ip: ipaddr, count?: __cedar::Long };",
        "entity User;",
        "namespace Docs { entity Doc { meta: Meta, editors: Set<User> }; }",
      ].join("\n"),
    );

    const docs = schemaSource
      .read(dir)
      .namespaces.find(({ name }) => name === "Docs");

    expect(docs?.entityTypes).toEqual([
      {
        name: "Doc",
        attributes: [
          {
            name: "editors",
            type: { kind: "set", element: { kind: "entity", name: "User" } },
            required: true,
          },
          {
            name: "meta",
            type: {
              kind: "record",
              attributes: [
                { name: "count", type: { kind: "long" }, required: false },
                { name: "flag", type: { kind: "boolean" }, required: true },
                {
                  name: "ip",
                  type: { kind: "extension", name: "ipaddr" },
                  required: true,
                },
              ],
            },
            required: true,
          },
        ],
      },
    ]);
  });

  it("throws with the folder and errors when the schema does not parse", () => {
    const dir = authzDirWith("entity User {");

    expect(() => schemaSource.read(dir)).toThrow(
      /Invalid Cedar schema in .*:\n- /,
    );
  });
});
