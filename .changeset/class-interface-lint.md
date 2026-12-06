---
"@insaeng/eslint-config": minor
---

Enforce classes against interfaces in the naming lint.

- Breaking: `insaeng/export-suffix` now also checks exported classes. A use case class ends with `UseCaseImpl`, and every other class ends with its file's suffix, such as `PostgresDbSource` or `NotesRoute`. Classes that extend a class ending in `Error` or `Exception` are exempt.
- Breaking: the new `insaeng/class-exports` rule rejects exported functions, including function-valued constants, in `*-source.ts`, data `*-repo.ts`, `*-use-case.ts`, `*-route.ts`, `*-server.ts`, `*-runner.ts`, `*-config.ts` and `*-command.ts` files. Export a class implementing an interface instead.
- Breaking: the new `insaeng/class-implements` rule requires every class exported from those files, except error classes, to have an `implements` clause.
- Breaking: the new `insaeng/repo-interface-exports` rule lets `src/domain/*/*-repo.ts` export only types and interfaces.
