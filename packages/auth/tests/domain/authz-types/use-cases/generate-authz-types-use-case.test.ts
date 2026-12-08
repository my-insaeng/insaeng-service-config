import { format } from "prettier";
import { describe, expect, it, vi } from "vitest";
import type { AuthzSchema } from "../../../../src/domain/authz-types/authz-types-entity.js";
import type { AuthzTypesRepo } from "../../../../src/domain/authz-types/authz-types-repo.js";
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

function generate(schema: AuthzSchema): string {
  const authzTypesRepo: AuthzTypesRepo = { readSchema: () => schema };
  return new GenerateAuthzTypesUseCaseImpl(authzTypesRepo).execute("authz");
}

describe("GenerateAuthzTypesUseCaseImpl", () => {
  it("reads the schema from the given authz folder", () => {
    const readSchema = vi.fn(() => ({ namespaces: [] }));

    new GenerateAuthzTypesUseCaseImpl({ readSchema }).execute("/srv/authz");

    expect(readSchema).toHaveBeenCalledWith("/srv/authz");
  });

  it("renders the action union and one type per entity", () => {
    expect(generate(notes)).toBe(
      [
        'export type Action = "notes:delete" | "notes:read";',
        "",
        "export interface EntityUid<Type extends string> {",
        "  type: Type;",
        "  id: string;",
        "}",
        "",
        "export function entityUid<Type extends string>(",
        "  type: Type,",
        "  id: string,",
        "): EntityUid<Type> {",
        "  return { type, id };",
        "}",
        "",
        "export interface Note {",
        '  owner: EntityUid<"User">;',
        "}",
        "",
        "export type NoteResource = {",
        '  type: "Note";',
        "  id?: string;",
        "} & Pick<Note, keyof Note>;",
        "",
        "export function noteResource(attributes: Note, id?: string): NoteResource {",
        "  return {",
        '    type: "Note",',
        "    ...(id === undefined ? {} : { id }),",
        "    ...attributes,",
        "  };",
        "}",
        "",
        "export type User = Record<string, never>;",
        "",
        'export type UserResource = Pick<EntityUid<"User">, "type"> & {',
        "  id?: string;",
        "};",
        "",
        "export function userResource(id?: string): UserResource {",
        "  return {",
        '    type: "User",',
        "    ...(id === undefined ? {} : { id }),",
        "  };",
        "}",
        "",
      ].join("\n"),
    );
  });

  it("types resources with the full Cedar name of namespaced entities", () => {
    expect(generate(docs)).toContain(
      [
        "export type TeamDocsDocResource = {",
        '  type: "Team::Docs::Doc";',
        "  id?: string;",
        "} & Pick<TeamDocsDoc, keyof TeamDocsDoc>;",
        "",
        "export function teamDocsDocResource(",
        "  attributes: TeamDocsDoc,",
        "  id?: string,",
        "): TeamDocsDocResource {",
        "  return {",
        '    type: "Team::Docs::Doc",',
        "    ...(id === undefined ? {} : { id }),",
        "    ...attributes,",
        "  };",
        "}",
      ].join("\n"),
    );
  });

  it("renders namespaces, optional, nested, set and extension attributes", () => {
    const text = generate(docs);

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
      const text = generate(schema);

      expect(await format(text, { parser: "typescript" })).toBe(text);
    }
  });

  it("renders never when the schema has no actions", () => {
    expect(generate({ namespaces: [] })).toMatch(
      /^export type Action = never;\n/,
    );
  });
});
