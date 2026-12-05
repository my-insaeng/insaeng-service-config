---
"@insaeng/eslint-config": minor
---

Enforce the service naming conventions. `boundaries/no-unknown-files` now accepts only `src/domain/*/*-entity.ts`, `src/domain/*/*-repo.ts`, `src/domain/*/use-cases/*-use-case.ts`, `src/data/sources/*/*-source.ts` and `src/data/*/*-repo.ts` in the domain and data layers. The new `insaeng/export-suffix` rule requires every exported function and constant in `*-source.ts`, `*-repo.ts`, `*-use-case.ts` and `*-route.ts` files to end with `Source`, `Repo`, `UseCase` or `Route`; types, interfaces and classes are exempt.
