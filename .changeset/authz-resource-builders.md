---
"@insaeng/auth": minor
---

`insaeng-auth types` now generates, for every Cedar entity, a `<Name>Resource` type (its full Cedar type name, an optional `id` and its attributes) and a `<name>Resource(attributes, id?)` builder (`<name>Resource(id?)` for entities without attributes), plus an `entityUid(type, id)` helper. Services can replace hand-written resource types and builders with the generated ones.

After bumping, rerun `pnpm authz:types` and commit the regenerated `src/domain/authz/authz-entity.ts`, or `pnpm authz:check` fails. Dependabot bump PRs need that regenerate commit too.
