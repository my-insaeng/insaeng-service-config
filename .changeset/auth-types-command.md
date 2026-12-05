---
"@insaeng/auth": minor
---

Add the `insaeng-auth types` command. It reads a service's `authz/schema.cedarschema` and writes `src/domain/authz/authz-entity.ts` with an `Action` union of the schema's action ids and one type per entity with its attributes, so a misspelt action or attribute fails typecheck. `--dir` and `--out` change the paths, and `--check` exits non-zero naming the file when it is stale, for CI.
