# Architecture

An insaeng service is a TypeScript Node service with a hexagonal layout. Business rules sit in a pure domain layer at the centre. Postgres and HTTP are adapters around it, and one composition root wires them together. This keeps the rules testable without I/O, keeps framework and database code at the edges, and gives every service the same shape.

```mermaid
flowchart LR
  main["main.ts, dependencies.ts<br/>composition root"]
  app["app/<br/>config, HTTP server, routes"]
  data["data/<br/>data sources, repo adapters"]
  domain["domain/&lt;feature&gt;/<br/>entity, repo port, use cases"]
  main --> app
  main --> data
  main --> domain
  main --> main
  app --> app
  app --> domain
  data --> data
  data --> domain
  domain --> domain
```

Each arrow is an allowed import direction. Everything points towards the domain, and only the composition root sees every layer.

## Layers

### Domain: `src/domain/<feature>/`

The domain holds what the service does, one folder per feature. Files carry the feature's name, as in `domain/notes/note-entity.ts` and `domain/notes/notes-repo.ts`:

- **`<feature>-entity.ts`**: the feature's types and the rules that apply to them.
- **`<feature>-repo.ts`**: the port, an interface describing the data the feature needs, in domain terms, wherever it comes from.
- **`use-cases/<use-case>.ts`**: the operations the service offers, one use case per file, such as `use-cases/create-note.ts`. Each use case orchestrates entities over the port.

Any other file in the domain is rejected by the lint rules, including files nested deeper inside `use-cases/`.

The domain imports no framework, database or I/O code and makes no network calls, so it runs the same in a test as in production. It may import other features' domain code. It knows nothing about the layers around it.

### Data: `src/data/`

The data layer makes the domain's ports real. It has two kinds of pieces:

- **Data sources** in `sources/<system>/`, one per external system. A data source owns the connection and the raw calls, parses what comes back with zod, and returns rows or response shapes rather than domain types.
  - `sources/db/client.ts`: a `pg` Pool, with every row parsed by a zod schema.
  - `sources/db/migrate.ts`: applies the SQL migrations.
  - Another service, such as a third-party API, gets its own `sources/<service>/client.ts`.
- **Repo adapters** in `<feature>/repo.ts`, one per feature. Each implements that feature's port. It decides which data sources to use and maps between their shapes and the domain's entities, so the domain sees one port however many systems sit behind it.

It depends on the domain for the ports and types it implements, and never on `app/`.

### App: `src/app/`

The app layer is how the outside world reaches the service:

- **`config.ts`**: loads and validates config with zod.
- **`http/server.ts`**: builds the Hono app, with OpenAPI, `/healthz`, `/readyz` and problem+json errors.
- **`http/<feature>/routes.ts`**: maps HTTP requests to use cases and their results back to responses.

It depends on the domain for use cases and types, and never on `data/`. Routes receive the use cases they call rather than building them.

### Composition root: `src/main.ts` and `src/dependencies.ts`

The composition root is the only place that knows every layer. It is two files, and no layer may import either of them:

- **`dependencies.ts`**: builds the service's dependencies, as singletons or as factories, in four groups in this order:
  1. External: config and the clients for outside systems.
  2. Data: the data sources, then the repo adapters that take them.
  3. Domain: the use cases, which take the repo adapters.
  4. App: the HTTP server and routes, which take the use cases.
- **`main.ts`**: imports the dependencies, runs the migrations and starts the server.

Wiring is plain function injection. Each use case is a factory that takes a typed `deps` object, such as its repo port, and returns the use case. There is no DI container, so the whole object graph is visible in `dependencies.ts`.

## A request

1. A route in `app/http/<feature>/routes.ts` calls a use case.
2. The use case in `domain/<feature>/use-cases/<use-case>.ts` applies the entity rules and calls the repo port.
3. The port is backed by the adapter in `data/<feature>/repo.ts`, which `dependencies.ts` injected.
4. The adapter calls its data sources, such as hand-written SQL through `data/sources/db/client.ts`, and maps the results to entities.
5. The data source talks to Postgres or the other service and parses the response with zod.
6. The result returns through the use case to the route, which writes the response.

## Database

SQL is the source of truth. The schema lives in `schema/*.sql`, and `pnpm db:diff` generates each migration from it with pgschema into `migrations/`, where it is reviewed like hand-written SQL. Squawk lints the migrations, and `pnpm db:check` fails CI when the schema and the migrations disagree. node-pg-migrate applies the migrations at start, under an advisory lock that waits for other instances. There is no ORM or query builder.

## Testing

Tests live in `tests/` and run on Vitest. Domain tests use in-memory fakes of the repo ports, so they need no database. `data/` tests run against a real Postgres 18 started with Testcontainers.

The database and testing conventions are set by the service template.

## Enforcement

The folder layout and import directions are enforced by `@insaeng/eslint-config` in `pnpm lint`. The rules are in [`packages/eslint-config/src/boundaries.ts`](packages/eslint-config/src/boundaries.ts).
