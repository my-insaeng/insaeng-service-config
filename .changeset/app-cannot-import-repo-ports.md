---
"@insaeng/eslint-config": minor
---

Give `src/domain/*/*-repo.ts` its own `port` boundary category so code under `src/app/` can no longer import repo ports. Use cases, data adapters and the composition root still can.
