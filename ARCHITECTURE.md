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

- **`<feature>-entity.ts`**: the feature's types and the rules that apply to them, as types, constants, error classes and pure helpers.
- **`<feature>-repo.ts`**: the port, an interface describing the data the feature needs, in domain terms, wherever it comes from, such as `NotesRepo`.
- **`use-cases/<use-case>-use-case.ts`**: an operation the service offers, one use case per file, such as `use-cases/create-note-use-case.ts`. The file exports the use case's interface with its input and output types, such as `CreateNoteUseCase { execute(input: CreateNoteInput): Promise<Note> }`, and the class that implements it, `class CreateNoteUseCaseImpl implements CreateNoteUseCase`. The class orchestrates entities over the port, and its constructor takes interfaces only: the repo port and other use cases' interfaces. Only the composition root constructs the class; the rest of the domain and app depend on the interface.

Any other file in the domain is rejected by the lint rules, including files nested deeper inside `use-cases/`.

The domain imports no framework, database or I/O code and makes no network calls, so it runs the same in a test as in production. It may import other features' domain code. It knows nothing about the layers around it.

### Data: `src/data/`

The data layer makes the domain's ports real. It has two kinds of pieces:

- **Data sources** in `sources/<system>/`, one per external system. A data source owns the connection and the raw calls, parses what comes back with zod, and returns rows or response shapes rather than domain types. Its file holds both its interface and the class that implements it, the class named for what backs it.
  - `sources/db/db-source.ts`: `interface DbSource` and `class PostgresDbSource implements DbSource`, which owns the `pg` Pool, parses every row with a zod schema, and offers `query`, `ping` and `close`.
  - `sources/db/migration-source.ts`: applies the SQL migrations.
  - Another service, such as a third-party API, gets its own `sources/<service>/<service>-source.ts`.
- **Repo adapters** in `<feature>/<feature>-repo.ts`, such as `notes/notes-repo.ts`, one per feature. Each is a class named for its backing that implements that feature's port, such as `class PostgresNotesRepo implements NotesRepo`, and its constructor takes data source interfaces such as `DbSource`. It decides which data sources to use and maps between their shapes and the domain's entities, so the domain sees one port however many systems sit behind it.

Any other file in the data layer is rejected by the lint rules. It depends on the domain for the ports and types it implements, and never on `app/`.

### App: `src/app/`

The app layer is how the outside world reaches the service. Its folders are free, one per adapter such as `http/` or `cli/` and one per feature inside it, but every file carries one of the app kinds listed under [Naming](#naming):

- **`app-config.ts`**: `class EnvAppConfig implements AppConfig` loads and validates config from the environment with zod.
- **`http/http-server.ts`**: `class HonoHttpServer implements HttpServer` builds the Hono app, with OpenAPI, `/healthz` and `/readyz`, from the `HttpRoute` implementations it is given.
- **`http/problem-error-handler.ts`**: a function that turns errors into problem+json responses.
- **`http/http-runner.ts`**: `class NodeHttpRunner implements HttpRunner` starts and stops the HTTP server.
- **`http/<feature>/<feature>-route.ts`**: one per feature, such as `class NotesRoute implements HttpRoute` in `http/notes/notes-route.ts`. It maps HTTP requests to use cases and their results back to responses.
- **`http/<feature>/<feature>-schema.ts`**: the request and response schemas for that feature's routes, such as `http/notes/notes-schema.ts`.

It depends on the domain for use case interfaces and types, and never on `data/`. Routes receive the use cases they call, typed as their interfaces, rather than building them.

### Composition root: `src/main.ts` and `src/dependencies.ts`

The composition root is the only place that knows every layer. It is two files, and no layer may import either of them:

- **`dependencies.ts`**: builds the service's dependencies with `new`, in four groups in this order:
  1. External: config and the clients for outside systems.
  2. Data: the data sources, then the repo adapters that take them.
  3. Domain: the use cases, which take the repo adapters and other use cases.
  4. App: the routes, which take the use cases, then the HTTP server and runner.
- **`main.ts`**: imports the dependencies, runs the migrations and starts the server.

Wiring is classes against interfaces. Every data source, repo adapter, use case, route, server, runner, config and command is a class that implements an interface, and every consumer types its constructor parameters, fields and `deps` types against the interface, never the class. A test passes a fake of the interface, and only `dependencies.ts` names the classes. There is no DI container, so the whole object graph is visible in `dependencies.ts`.

Entities, schemas, middleware and error handlers stay functions and plain values, and so do the composition roots: `main.ts`, `dependencies.ts`, and a package's own root such as `createAuth` in `@insaeng/auth`.

## Naming

File names end with their kind, and the values they export end with the matching suffix:

| File                                                | Exports                                                                                                |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `domain/<feature>/<feature>-entity.ts`              | plain names, such as `Note`                                                                            |
| `domain/<feature>/<feature>-repo.ts`                | `…Repo` port interface, such as `NotesRepo`                                                            |
| `domain/<feature>/use-cases/<use-case>-use-case.ts` | `…UseCase` interface and `…UseCaseImpl` class, such as `CreateNoteUseCase` and `CreateNoteUseCaseImpl` |
| `data/sources/<system>/<name>-source.ts`            | `…Source` interface and class, such as `DbSource` and `PostgresDbSource`                               |
| `data/<feature>/<feature>-repo.ts`                  | `…Repo` class, such as `PostgresNotesRepo`                                                             |
| `app/**/<feature>-route.ts`                         | `…Route` class, such as `NotesRoute`                                                                   |
| `app/**/<feature>-schema.ts`                        | `…Schema`, such as `notesSchema`                                                                       |
| `app/**/<name>-middleware.ts`                       | `…Middleware`, such as `authMiddleware`                                                                |
| `app/**/<name>-error-handler.ts`                    | `…ErrorHandler`, such as `problemErrorHandler`                                                         |
| `app/**/<name>-server.ts`                           | `…Server` class, such as `HonoHttpServer`                                                              |
| `app/**/<name>-runner.ts`                           | `…Runner` class, such as `NodeHttpRunner`                                                              |
| `app/**/<name>-config.ts`                           | `…Config` class, such as `EnvAppConfig`                                                                |
| `app/**/<name>-command.ts`                          | `…Command` class, such as `TypesCommand`                                                               |

Every exported function and constant in a file of any kind but entity takes the suffix, and may start with `create`. Entity exports are exempt, and so are types and the interfaces that sit beside a class, such as `DbSourceOptions`. A file exports only its kind: a helper that fits no kind stays unexported in the file that uses it. Any other file name in `domain/`, `data/` or `app/` is rejected.

The lint does not check classes yet: `insaeng/export-suffix` still exempts them, and nothing requires a class kind to export only classes or a class to implement an interface. Those rules arrive in #67.

Tests mirror the code they test: `tests/<path>.test.ts` tests `src/<path>.ts`, and `tests/scripts/<path>.test.ts` tests `scripts/<path>.ts`. Only `tests/support/` and `tests/fixtures/` hold other files.

## A request

1. A route in `app/http/<feature>/<feature>-route.ts` calls `execute` on a use case interface.
2. The use case class in `domain/<feature>/use-cases/<use-case>-use-case.ts` applies the entity rules and calls the repo port.
3. The port is backed by the adapter in `data/<feature>/<feature>-repo.ts`, such as `PostgresNotesRepo`, which `dependencies.ts` passed in.
4. The adapter calls its data sources, such as hand-written SQL through `DbSource` in `data/sources/db/db-source.ts`, and maps the results to entities.
5. The data source talks to Postgres or the other service and parses the response with zod.
6. The result returns through the use case to the route, which writes the response.

## Database

SQL is the source of truth. The schema lives in `schema/*.sql`, and `pnpm db:diff` generates each migration from it with pgschema into `migrations/`, where it is reviewed like hand-written SQL. Squawk lints the migrations, and `pnpm db:check` fails CI when the schema and the migrations disagree. node-pg-migrate applies the migrations at start, under an advisory lock that waits for other instances. There is no ORM or query builder.

## Testing

Tests live in `tests/` and run on Vitest. Domain tests use in-memory fakes of the repo ports, so they need no database. `data/` tests run against a real Postgres 18 started with Testcontainers.

The database and testing conventions are set by the service template.

## Enforcement

The folder layout, file and export names, mirrored tests and import directions are enforced by `@insaeng/eslint-config` in `pnpm lint`. The rules are in [`packages/eslint-config/src/boundaries.ts`](packages/eslint-config/src/boundaries.ts), [`naming.ts`](packages/eslint-config/src/naming.ts) and [`test-layout.ts`](packages/eslint-config/src/test-layout.ts).
