---
"@insaeng/auth": minor
---

Check permissions with the Cedar policies kept in each service.

- Breaking: `createAuth` now also takes `authzDir`, a folder holding `schema.cedarschema` and `policies/*.cedar`. It validates the policies against the schema at startup and throws with every error when any are invalid.
- `createAuth` now returns `assertCan` too, and its `authRepo` answers `can(principal, action, resource)`. The caller is a `User` or `Client` entity with a `Role` parent for each of its roles, the action is `Action::"<action>"`, and the resource `{ type, id?, ...attributes }` becomes an entity with those attributes, so policies can grant by role or by resource attributes such as the owner.
