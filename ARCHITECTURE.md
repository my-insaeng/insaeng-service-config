# Architecture

An insaeng service is a TypeScript Node service with a hexagonal layout. Business rules sit in a pure domain layer at the centre, adapters to the outside world sit around it, and one composition root wires them together. This keeps the rules testable without I/O, keeps framework and database code at the edges, and gives every service the same shape.

```mermaid
flowchart LR
  main["main.ts, dependencies.ts<br/>composition root"]
  app["app/<br/>config, servers, routes, commands"]
  data["data/<br/>data sources, repos"]
  domain["domain/&lt;feature&gt;/<br/>entities, repo interfaces, use cases"]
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

## Rules

- **Imports point inwards.** The domain imports only the domain. Data imports data and the domain. App imports app and the domain, but not repo interfaces. No layer imports the composition root.
- **The domain does no I/O.** It imports no framework, database, network or Node I/O code, so it runs the same in a test as in production.
- **Classes against interfaces.** Every data source, repo, use case, route, server, runner, config and command is a class that implements an interface. Whatever uses it depends on the interface, in constructor parameters, fields and types, never on the class.
- **Only the composition root constructs.** Classes receive their dependencies through the constructor. `dependencies.ts` is the one place that calls `new` on them, and there is no DI container, so the whole object graph is visible there.
- **Everything else stays plain.** Entities, schemas, middleware, error handlers, pages and composition roots are functions, types and values, not classes.
- **One kind per file.** A file name ends with its kind, its exports carry the kind's suffix, and it exports only that kind. A file that fits no kind is rejected.
- **Tests mirror the code.** `tests/<path>.test.ts` tests `src/<path>.ts`, `tests/<path>.test.tsx` tests `src/<path>.tsx`, and `tests/scripts/<path>.test.ts` tests `scripts/<path>.ts`.

## Layers

### Domain: `src/domain/<feature>/`

What the service does, one folder per feature:

- **`<feature>-entity.ts`**: the feature's types, constants, error classes and pure helpers.
- **`<feature>-repo.ts`**: the repo interface, the data the feature needs in domain terms, wherever it comes from.
- **`use-cases/<use-case>-use-case.ts`**: one operation the service offers. It exports the use case interface with its input and output types, and the `…UseCaseImpl` class that implements it. The class depends only on repo interfaces and other use case interfaces.

### Data: `src/data/`

Makes the repo interfaces real:

- **Data sources** in `sources/<system>/<name>-source.ts`, one per external system. A source file holds the source's interface and its class, named for what backs it. A source owns the connection and the raw calls, parses responses with zod, and returns raw shapes rather than domain types.
- **Repos** in `<feature>/<feature>-repo.ts`, one per feature. A repo is a class named for its backing that implements the feature's repo interface. It depends on data source interfaces and maps their shapes to and from entities, so the domain sees one repo however many systems sit behind it.

### App: `src/app/`

How the outside world reaches the service. Folders are free, one per adapter such as `http/` or `cli/` and one per feature inside it, but every file is one of the app kinds under [Naming](#naming). Routes map requests to use case interfaces and results back to responses, servers assemble routes, runners start and stop servers, configs load and validate settings, commands are CLI entry points, and pages render Hono JSX. Schemas, middleware, error handlers and pages are functions and values. Pages are the only `.tsx` files; the JSX compiler settings, `"jsx": "react-jsx"` and `"jsxImportSource": "hono/jsx"`, live in each service's own `tsconfig.json`.

### Composition root: `src/main.ts` and `src/dependencies.ts`

`dependencies.ts` constructs the service's classes in four groups, in this order:

1. External: config and the clients for outside systems.
2. Data: the data sources, then the repos that take them.
3. Domain: the use cases, which take the repos and other use cases.
4. App: the routes, which take the use cases, then the servers and runners.

`main.ts` imports the dependencies, runs the migrations and starts the service. A package with its own root, such as `createAuth` in `@insaeng/auth`, follows the same rules.

## Naming

| File                                                | Exports                                                          |
| --------------------------------------------------- | ---------------------------------------------------------------- |
| `domain/<feature>/<feature>-entity.ts`              | plain names, such as `Note`                                      |
| `domain/<feature>/<feature>-repo.ts`                | `…Repo` interface, such as `NotesRepo`                           |
| `domain/<feature>/use-cases/<use-case>-use-case.ts` | `…UseCase` interface and `…UseCaseImpl` class                    |
| `data/sources/<system>/<name>-source.ts`            | `…Source` interface and class, such as `PostgresDbSource`        |
| `data/<feature>/<feature>-repo.ts`                  | `…Repo` class named for its backing, such as `PostgresNotesRepo` |
| `app/**/<feature>-route.ts`                         | `…Route` class                                                   |
| `app/**/<name>-server.ts`                           | `…Server` class                                                  |
| `app/**/<name>-runner.ts`                           | `…Runner` class                                                  |
| `app/**/<name>-config.ts`                           | `…Config` class                                                  |
| `app/**/<name>-command.ts`                          | `…Command` class                                                 |
| `app/**/<feature>-schema.ts`                        | `…Schema` values                                                 |
| `app/**/<name>-middleware.ts`                       | `…Middleware` functions                                          |
| `app/**/<name>-error-handler.ts`                    | `…ErrorHandler` functions                                        |
| `app/**/<name>-page.tsx`                            | `…Page` function components                                      |

Exported functions, constants and classes take the suffix, with `UseCaseImpl` for use case classes, and functions may start with `create`. Entity exports are exempt, and so are interfaces and type aliases, such as a use case's input and output types. Error classes are entity exports, so they live in `<feature>-entity.ts`.

## A request

A route calls a use case interface. The use case class applies the entity rules and calls a repo interface. The repo class behind it, passed in by `dependencies.ts`, calls its data sources and maps the results to entities, which return through the use case to the route.

## Database

SQL is the source of truth. The schema lives in `schema/*.sql`, and `pnpm db:diff` generates each migration from it with pgschema into `migrations/`, where it is reviewed like hand-written SQL. Squawk lints the migrations, and `pnpm db:check` fails CI when the schema and the migrations disagree. node-pg-migrate applies the migrations at start, under an advisory lock that waits for other instances. There is no ORM or query builder.

## Testing

Tests live in `tests/` and run on Vitest. Domain tests use in-memory fakes of the repo interfaces, so they need no database. `data/` tests run against a real Postgres started with Testcontainers. Only `tests/support/` and `tests/fixtures/` hold files that are not mirrored tests.

## Enforcement

The folder layout, file and export names, mirrored tests and import directions are enforced by `@insaeng/eslint-config` in `pnpm lint`. The rules are in [`packages/eslint-config/src/boundaries.ts`](packages/eslint-config/src/boundaries.ts), [`naming.ts`](packages/eslint-config/src/naming.ts) and [`test-layout.ts`](packages/eslint-config/src/test-layout.ts).
