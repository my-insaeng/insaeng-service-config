# Architecture

An insaeng service is a TypeScript Node service with a hexagonal layout. Business rules sit in a pure domain layer at the centre. Postgres and HTTP are adapters around it, and one composition root wires them together. This keeps the rules testable without I/O, keeps framework and database code at the edges, and gives every service the same shape.

```mermaid
flowchart LR
  main["main.ts<br/>composition root"]
  app["app/<br/>config, HTTP server, routes"]
  data["data/<br/>db client, migrations, repo adapters"]
  domain["domain/&lt;feature&gt;/<br/>entity, repo port, use case"]
  main --> app
  main --> data
  main --> domain
  app --> app
  app --> domain
  data --> data
  data --> domain
  domain --> domain
```

Each arrow is an allowed import direction. Everything points towards the domain, and only `main.ts` sees every layer.

## Layers

### Domain: `src/domain/<feature>/`

The domain holds what the service does, one folder per feature, in three files:

- **`entity.ts`**: the feature's types and the rules that apply to them.
- **`repo.ts`**: the port, an interface describing the storage the feature needs, in domain terms.
- **`use-case.ts`**: the operations the service offers. Each use case orchestrates entities over the port.

The domain imports no framework, database or I/O code, so it runs the same in a test as in production. It may import other features' domain code. It knows nothing about the layers around it.

### Data: `src/data/`

The data layer holds the adapters that make the domain's ports real against Postgres:

- **`db/client.ts`**: a `pg` Pool, with every row parsed by a zod schema.
- **`db/migrate.ts`**: applies the SQL migrations.
- **`<feature>/repo.ts`**: implements that feature's port with hand-written SQL through the client.

It depends on the domain for the ports and types it implements, and never on `app/`.

### App: `src/app/`

The app layer is how the outside world reaches the service:

- **`config.ts`**: loads and validates config with zod.
- **`http/server.ts`**: builds the Hono app, with OpenAPI, `/healthz`, `/readyz` and problem+json errors.
- **`http/<feature>/routes.ts`**: maps HTTP requests to use cases and their results back to responses.

It depends on the domain for use cases and types, and never on `data/`. Routes receive the use cases they call rather than building them.

### Composition root: `src/main.ts`

`main.ts` is the only place that knows every layer. It loads config, creates the Postgres pool, runs the migrations, builds the repo adapters, passes them into the use cases, passes the use cases into the app, and starts the server.

Wiring is plain function injection. Each use case is a factory that takes a typed `deps` object, such as its repo port, and returns the use case. There is no DI container, so the whole object graph is visible in one file.

## A request

1. A route in `app/http/<feature>/routes.ts` calls a use case.
2. The use case in `domain/<feature>/use-case.ts` applies the entity rules and calls the repo port.
3. The port is backed by the adapter in `data/<feature>/repo.ts`, which `main.ts` injected.
4. The adapter runs SQL against Postgres through `db/client.ts` and parses the rows with zod.
5. The result returns through the use case to the route, which writes the response.

## Database

SQL is the source of truth. The schema lives in `schema/*.sql`, and `pnpm db:diff` generates each migration from it with pgschema into `migrations/`, where it is reviewed like hand-written SQL. Squawk lints the migrations, and `pnpm db:check` fails CI when the schema and the migrations disagree. node-pg-migrate applies the migrations at start, under an advisory lock that waits for other instances. There is no ORM or query builder.

## Testing

Tests live in `tests/` and run on Vitest. Domain tests use in-memory fakes of the repo ports, so they need no database. `data/` tests run against a real Postgres 18 started with Testcontainers.

The database and testing conventions are set by the service template.

## Enforcement

The folder layout and import directions are enforced by `@insaeng/eslint-config` in `pnpm lint`. The rules are in [`packages/eslint-config/src/boundaries.ts`](packages/eslint-config/src/boundaries.ts).
