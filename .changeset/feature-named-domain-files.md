---
"@insaeng/eslint-config": minor
---

Domain files now carry their feature's name and use cases live one per file. The boundaries rules recognise `src/domain/<feature>/<name>-entity.ts`, `src/domain/<feature>/<name>-repo.ts` and `src/domain/<feature>/use-cases/<use-case>.ts`. The old `entity.ts`, `repo.ts` and `use-case.ts` names are no longer recognised, so rename them when upgrading: `boundaries/no-unknown-files` reports them otherwise.
