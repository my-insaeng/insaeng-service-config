import { format } from "prettier";
import { describe, expect, it } from "vitest";
import type { AuthzSchema } from "../../../../src/domain/authz-types/authz-types-entity.js";
import { GenerateAuthzTypesUseCaseImpl } from "../../../../src/domain/authz-types/use-cases/generate-authz-types-use-case.js";

const notes: AuthzSchema = {
  namespaces: [
    {
      name: "",
      actions: ["notes:read", "notes:delete"],
      entityTypes: [
        {
          name: "Note",
          attributes: [
            {
              name: "owner",
              type: { kind: "entity", name: "User" },
              required: true,
            },
          ],
        },
        { name: "User", attributes: [] },
      ],
    },
  ],
};

const docs: AuthzSchema = {
  namespaces: [
    {
      name: "Team::Docs",
      actions: ["docs:archive", "docs:comment", "docs:read", "docs:write"],
      entityTypes: [
        {
          name: "Doc",
          attributes: [
            {
              name: "the count",
              type: { kind: "long" },
              required: false,
            },
            {
              name: "meta",
              type: {
                kind: "record",
                attributes: [
                  {
                    name: "ip",
                    type: { kind: "extension", name: "ipaddr" },
                    required: true,
                  },
                  { name: "flag", type: { kind: "boolean" }, required: true },
                ],
              },
              required: true,
            },
            {
              name: "editors",
              type: {
                kind: "set",
                element: { kind: "entity", name: "Team::User" },
              },
              required: true,
            },
          ],
        },
      ],
    },
    { name: "", actions: ["users:read", "users:invite"], entityTypes: [] },
  ],
};

describe("GenerateAuthzTypesUseCaseImpl", () => {
  it("renders the action union and one type per entity", () => {
    expect(new GenerateAuthzTypesUseCaseImpl().execute(notes)).toBe(
      [
        'export type Action = "notes:delete" | "notes:read";',
        "",
        "export interface EntityUid<Type extends string> {",
        "  type: Type;",
        "  id: string;",
        "}",
        "",
        "export interface Note {",
        '  owner: EntityUid<"User">;',
        "}",
        "",
        "export type User = Record<string, never>;",
        "",
      ].join("\n"),
    );
  });

  it("renders namespaces, optional, nested, set and extension attributes", () => {
    const text = new GenerateAuthzTypesUseCaseImpl().execute(docs);

    expect(text).toContain(
      [
        "export interface TeamDocsDoc {",
        '  editors: EntityUid<"Team::User">[];',
        "  meta: {",
        "    flag: boolean;",
        "    ip: string;",
        "  };",
        '  "the count"?: number;',
        "}",
      ].join("\n"),
    );
    expect(text).toMatch(/^export type Action =\n {2}\| "docs:archive"\n/);
  });

  it("renders text that Prettier leaves unchanged", async () => {
    for (const schema of [notes, docs]) {
      const text = new GenerateAuthzTypesUseCaseImpl().execute(schema);

      expect(await format(text, { parser: "typescript" })).toBe(text);
    }
  });

  it("renders never when the schema has no actions", () => {
    expect(
      new GenerateAuthzTypesUseCaseImpl().execute({ namespaces: [] }),
    ).toMatch(/^export type Action = never;\n/);
  });
});
