---
"@insaeng/eslint-config": minor
---

Accept use case impl files at `src/domain/<feature>/use-cases/<use-case>-use-case-impl.ts`. Their exported functions and constants must end with `UseCaseImpl`, they may import domain and port files, and only `src/main.ts` and `src/dependencies.ts` may import them.
