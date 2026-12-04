---
"@insaeng/eslint-config": minor
---

The composition root may span two files, `src/main.ts` and `src/dependencies.ts`. Both may import every layer, and `main.ts` may import `dependencies.ts`, so a service can build its dependencies in `dependencies.ts` and only start itself in `main.ts`. No other layer may import either file.
