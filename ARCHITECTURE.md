# Architecture

insaeng services use a hexagonal layout. The layer and folder rules are enforced by `@insaeng/eslint-config`. The database and testing conventions are set by the service template and are not linted here.

## Layers

```mermaid
flowchart LR
  main["main.ts<br/>composition root"]
  app["app/<br/>config, HTTP routes"]
  data["data/<br/>adapters"]
  domain["domain/&lt;feature&gt;/<br/>entity, repo, use-case"]
  main --> app
  main --> data
  main --> domain
  app --> app
  app --> domain
  data --> data
  data --> domain
  domain --> domain
```

Each arrow is an allowed import. Any other import between layers fails lint.

- **`src/domain/<feature>/`** holds only these files, with no framework or I/O imports:
  - `entity.ts`: types and rules.
  - `repo.ts`: the port interface.
  - `use-case.ts`: orchestration over the port.
- **`src/data/`** holds the adapters:
  - `db/client.ts`: a `pg` Pool with zod-parsed rows.
  - `db/migrate.ts`: runs the migrations.
  - `<feature>/repo.ts`: implements the domain port with hand-written SQL.
- **`src/app/`** holds the entry points:
  - `config.ts`: loads config with zod.
  - `http/server.ts`: builds the Hono app with OpenAPI, `/healthz`, `/readyz` and problem+json errors.
  - `http/<feature>/routes.ts`: maps HTTP to use cases.
- **`src/main.ts`** is the composition root and the only file outside `data/` that imports `data/`. It builds the adapters, passes them into the use cases, and passes the use cases into `app/`.

Wiring uses plain function injection. Each use case is a factory taking a typed `deps` object. There is no DI container.

## Database

1. The schema is written as SQL in `schema/*.sql`, with `schema/index.sql` including the rest.
2. `pnpm db:diff --name <change>` generates `migrations/<timestamp>_<name>.sql` from the schema with pgschema. The file is reviewed like hand-written SQL.
3. Squawk lints `migrations/*.sql`, and `pnpm db:check` fails in CI when `schema/` and the migrations disagree.
4. node-pg-migrate applies the migrations at start, with a waiting advisory lock and an order check.

Queries are written by hand in SQL in the `data/` repos, with zod parsing each row.

## Testing

- Tests live in `tests/` and run on Vitest.
- Domain tests use in-memory fakes of the ports.
- `data/` tests run against a Testcontainers Postgres 18.

## Enforcement

`insaeng()` from `@insaeng/eslint-config` applies these rules to `src/**`. Files outside `src/` are not checked by them.

- **`boundaries/dependencies`** (`src/**`): imports are disallowed by default. Allowed: domain → domain, data → domain, app → domain, data → data, app → app, and main → domain, data and app. Imports of local files matching none of the four patterns below are disallowed too.
- **`boundaries/no-unknown-files`** (`src/**`): every file must match `src/domain/*/{entity,repo,use-case}.ts`, `src/data/**`, `src/app/**` or `src/main.ts`.
- **`no-restricted-imports`** (`src/domain/**`): bans `hono`, `@hono/*`, `pg`, `pino` and `node-pg-migrate`, and the Node modules `child_process`, `cluster`, `dgram`, `dns`, `fs`, `http`, `http2`, `https`, `inspector`, `net`, `os`, `process`, `readline`, `repl`, `sqlite`, `stream`, `tls`, `tty`, `v8`, `vm`, `worker_threads` and `zlib`, with or without `node:` and including subpaths. zod is allowed.
