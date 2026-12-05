---
"@insaeng/eslint-config": minor
---

Enforce the service naming conventions. `boundaries/no-unknown-files` now accepts only `src/domain/*/*-entity.ts`, `src/domain/*/*-repo.ts`, `src/domain/*/use-cases/*-use-case.ts`, `src/data/sources/*/*-source.ts`, `src/data/*/*-repo.ts`, and files under `src/app/` named `*-route.ts`, `*-schema.ts`, `*-middleware.ts`, `*-error-handler.ts`, `*-server.ts`, `*-runner.ts`, `*-config.ts` or `*-command.ts`. The new `insaeng/export-suffix` rule requires every exported function and constant in those files, except entities, to end with the matching suffix (`Source`, `Repo`, `UseCase`, `Route`, `Schema`, `Middleware`, `ErrorHandler`, `Server`, `Runner`, `Config` or `Command`); types, interfaces and classes are exempt.
