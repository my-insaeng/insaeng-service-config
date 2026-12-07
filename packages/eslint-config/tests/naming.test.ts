import type { Rule } from "eslint";
import { RuleTester } from "eslint";
import tseslint from "typescript-eslint";
import { describe, it } from "vitest";
import {
  classExportsRule,
  classImplementsRule,
  exportSuffixRule,
  repoInterfaceExportsRule,
} from "../src/naming.js";

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const ruleTester = new RuleTester({
  languageOptions: { parser: tseslint.parser },
});

type Case = [file: string, code: string];

function run(
  name: string,
  rule: Rule.RuleModule,
  valid: Case[],
  invalid: [...Case, errors: number][],
) {
  ruleTester.run(name, rule, {
    valid: valid.map(([file, code]) => ({ filename: `/svc/${file}`, code })),
    invalid: invalid.map(([file, code, errors]) => ({
      filename: `/svc/${file}`,
      code,
      errors,
    })),
  });
}

const error = "export class TokenRequestError extends Error {}";
const exception =
  "export class NotFoundException extends errors.HTTPException {}";
const reexport =
  'import { TokenRequestError } from "./e.js";\nexport { TokenRequestError };';

run(
  "insaeng/export-suffix",
  exportSuffixRule,
  [
    [
      "src/data/sources/db/db-source.ts",
      "export interface DbSourceOptions {}\nexport type DbRow = {};\nexport function createDbSource() {}\nconst closeDbSource = () => undefined;\nexport { closeDbSource };",
    ],
    ["src/data/sources/db/db-source.ts", "export class PostgresDbSource {}"],
    ["src/data/sources/oauth/oauth-source.ts", reexport],
    ["src/domain/auth/auth-entity.ts", error],
    ["src/data/auth/auth-repo.ts", "export class JwksCedarAuthRepo {}"],
    [
      "src/domain/note/use-cases/find-note-use-case.ts",
      "export interface FindNoteUseCase {}\nexport type FindNoteInput = {};\nexport class FindNoteUseCaseImpl {}",
    ],
    [
      "src/app/http/notes/notes-route.ts",
      "class NotesRoute {}\nexport { NotesRoute };",
    ],
    ["src/domain/note/note-entity.ts", "export class Note {}"],
    [
      "src/app/http/notes/notes-page.tsx",
      "export function NotesPage() {\n  return <main />;\n}\nexport const NotePage = () => <article />;",
    ],
    ["src/app/http/notes/notes-page.ts", "export function Notes() {}"],
    ["src/app/http/notes/notes-route.tsx", "export function notes() {}"],
  ],
  [
    [
      "src/app/http/notes/notes-page.tsx",
      "export function Notes() {\n  return <main />;\n}",
      1,
    ],
    [
      "src/data/sources/db/migration-source.ts",
      'export function runMigration() {}\nexport const { migrationTable, migrationSource } = { migrationTable: "", migrationSource: "" };\nfunction reset() {}\nexport { reset, reset as resetSource };',
      3,
    ],
    [
      "src/app/http/request-middleware.ts",
      "export const requestLogger = () => 1;",
      1,
    ],
    [
      "src/domain/note/use-cases/find-note-use-case.ts",
      "export class FindNoteUseCase {}",
      1,
    ],
    [
      "src/app/http/notes/notes-route.ts",
      "class Notes {}\nexport { Notes };",
      1,
    ],
    ["src/app/cli/types-command.ts", "export class Types extends Base {}", 1],
    ["src/data/sources/oauth/oauth-source.ts", error, 1],
    ["src/app/http/problem-error-handler.ts", exception, 1],
  ],
);

run(
  "insaeng/class-exports",
  classExportsRule,
  [
    [
      "src/app/http/notes/notes-route.ts",
      "export class NotesRoute {}\nexport const notesRoutePath = '/notes';",
    ],
    [
      "src/app/http/auth-middleware.ts",
      "export function createAuthMiddleware() {}",
    ],
    [
      "src/app/http/auth-error-handler.ts",
      "export const authErrorHandler = () => 1;",
    ],
    [
      "src/app/http/notes/notes-schema.ts",
      "export const parseNotesSchema = () => 1;",
    ],
    [
      "src/app/http/notes/notes-page.tsx",
      "export const NotesPage = () => <main />;",
    ],
    ["src/domain/note/note-entity.ts", "export function noteTitle() {}"],
    ["src/domain/note/note-repo.ts", "export function noteRepo() {}"],
    ["src/dependencies.ts", "export function createAuth() {}"],
    ["src/main.ts", "export const main = () => 1;"],
  ],
  [
    [
      "src/data/sources/db/db-source.ts",
      "export function createDbSource() {}",
      1,
    ],
    [
      "src/data/note/note-repo.ts",
      "export const noteRepo = function () {};",
      1,
    ],
    [
      "src/domain/note/use-cases/find-note-use-case.ts",
      "export const findNoteUseCase = async () => 1;",
      1,
    ],
    [
      "src/app/http/notes/notes-route.ts",
      "export const notesRoute = () => 1;",
      1,
    ],
    [
      "src/app/http/http-server.ts",
      "function createHttpServer() {}\nexport { createHttpServer };",
      1,
    ],
    ["src/app/http/http-runner.ts", "export function startHttpRunner() {}", 1],
    ["src/app/app-config.ts", "export function loadAppConfig() {}", 1],
    [
      "src/app/cli/types-command.ts",
      "export async function typesCommand() {}",
      1,
    ],
  ],
);

run(
  "insaeng/class-implements",
  classImplementsRule,
  [
    [
      "src/data/sources/db/db-source.ts",
      "export class PostgresDbSource implements DbSource {}",
    ],
    ["src/data/sources/oauth/oauth-source.ts", reexport],
    [
      "src/app/cli/types-command.ts",
      "class TypesCommand implements Command {}\nexport { TypesCommand };",
    ],
    [
      "src/app/http/problem-error-handler.ts",
      "export class ProblemErrorHandler {}",
    ],
    ["src/app/http/notes/notes-page.tsx", "export class NotesPage {}"],
  ],
  [
    ["src/data/note/note-repo.ts", "export class PostgresNoteRepo {}", 1],
    ["src/data/sources/oauth/oauth-source.ts", error, 1],
    ["src/app/http/notes/notes-route.ts", exception, 1],
    [
      "src/domain/note/use-cases/find-note-use-case.ts",
      "export class FindNoteUseCaseImpl {}",
      1,
    ],
    [
      "src/app/http/http-server.ts",
      "export class HonoHttpServer extends Base {}",
      1,
    ],
    [
      "src/app/app-config.ts",
      "class EnvAppConfig {}\nexport { EnvAppConfig };",
      1,
    ],
  ],
);

run(
  "insaeng/repo-interface-exports",
  repoInterfaceExportsRule,
  [
    [
      "src/domain/note/note-repo.ts",
      'export interface NoteRepo {}\nexport type NoteId = string;\ninterface A {}\ntype B = A;\nexport { A, B };\nexport type { C } from "./c.js";\nexport { type D } from "./d.js";\nexport type * from "./e.js";',
    ],
    [
      "src/domain/note/note-repo.ts",
      'import type { F } from "./f.js";\nexport { F };',
    ],
    ["src/data/note/note-repo.ts", "export class PostgresNoteRepo {}"],
  ],
  [
    [
      "src/domain/note/note-repo.ts",
      "export const noteRepo = 1;\nexport function findNoteRepo() {}\nexport class MemoryNoteRepo {}\nexport enum NoteRepoKind {}",
      4,
    ],
    [
      "src/domain/note/note-repo.ts",
      'import { G } from "./g.js";\nconst h = 1;\nexport { G, h };\nexport { readFile } from "node:fs/promises";\nexport * from "./i.js";\nexport default {};',
      5,
    ],
  ],
);
