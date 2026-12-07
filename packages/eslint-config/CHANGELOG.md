# @insaeng/eslint-config

## 0.7.0

### Minor Changes

- 3529dd2: Add a `job` kind to the service layout for scheduled background work. A `src/app/**/<name>-job.ts` file is an app file that exports a `…Job` class implementing an interface.

## 0.6.0

### Minor Changes

- 0dfb0e3: Enforce classes against interfaces in the naming lint.

  - Breaking: `insaeng/export-suffix` now also checks exported classes. A use case class ends with `UseCaseImpl`, and every other class ends with its file's suffix, such as `PostgresDbSource` or `NotesRoute`. Error classes get no exemption, so move them to an entity file.
  - Breaking: the new `insaeng/class-exports` rule rejects exported functions, including function-valued constants, in `*-source.ts`, data `*-repo.ts`, `*-use-case.ts`, `*-route.ts`, `*-server.ts`, `*-runner.ts`, `*-config.ts` and `*-command.ts` files. Export a class implementing an interface instead.
  - Breaking: the new `insaeng/class-implements` rule requires every class exported from those files to have an `implements` clause.
  - Breaking: the new `insaeng/repo-interface-exports` rule lets `src/domain/*/*-repo.ts` export only types and interfaces.

### Patch Changes

- a391f98: Put every domain file, repo interfaces included, in the `domain` boundaries category, with repo interfaces also tagged `repo` only to keep app code from importing them. The allowed imports are unchanged.

## 0.5.0

### Minor Changes

- 66e11ba: The domain layer may import `@insaeng/auth/domain` but no other part of `@insaeng/auth`. When `boundaries()` gets a `rootDir`, files outside it count as external, so a workspace package is treated the same as an installed one.
- f63adef: Add the `insaeng/mirrored-tests` rule for `tests/**` files: each `tests/<path>.test.ts` must mirror `src/<path>.ts` in its package (or `<path>.ts` when `<path>` starts with `scripts/`), and any other file under `tests/` must live in `tests/support/` or `tests/fixtures/`.
- 0ca480e: Enforce the service naming conventions. `boundaries/no-unknown-files` now accepts only `src/domain/*/*-entity.ts`, `src/domain/*/*-repo.ts`, `src/domain/*/use-cases/*-use-case.ts`, `src/data/sources/*/*-source.ts`, `src/data/*/*-repo.ts`, and files under `src/app/` named `*-route.ts`, `*-schema.ts`, `*-middleware.ts`, `*-error-handler.ts`, `*-server.ts`, `*-runner.ts`, `*-config.ts` or `*-command.ts`. The new `insaeng/export-suffix` rule requires every exported function and constant in those files, except entities, to end with the matching suffix (`Source`, `Repo`, `UseCase`, `Route`, `Schema`, `Middleware`, `ErrorHandler`, `Server`, `Runner`, `Config` or `Command`); types, interfaces and classes are exempt.

## 0.4.0

### Minor Changes

- 6cf66e8: Give `src/domain/*/*-repo.ts` its own `port` boundary category so code under `src/app/` can no longer import repo ports. Use cases, data adapters and the composition root still can.

## 0.3.0

### Minor Changes

- cab4f51: The composition root may span two files, `src/main.ts` and `src/dependencies.ts`. Both may import every layer, and `main.ts` may import `dependencies.ts`, so a service can build its dependencies in `dependencies.ts` and only start itself in `main.ts`. No other layer may import either file.

## 0.2.0

### Minor Changes

- d14f679: Domain files now carry their feature's name and use cases live one per file. The boundaries rules recognise `src/domain/<feature>/<name>-entity.ts`, `src/domain/<feature>/<name>-repo.ts` and `src/domain/<feature>/use-cases/<use-case>.ts`. The old `entity.ts`, `repo.ts` and `use-case.ts` names are no longer recognised, so rename them when upgrading: `boundaries/no-unknown-files` reports them otherwise.

## 0.1.0

### Minor Changes

- d0f9db8: First release of the shared TypeScript, Prettier and ESLint configs for insaeng services. The ESLint config includes the hexagonal boundaries rules, which keep the domain layer free of I/O by banning Node I/O modules and the `fetch`, `WebSocket` and `EventSource` globals.
