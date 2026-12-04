---
"@insaeng/auth": minor
---

Add the `@insaeng/auth/domain` entry point, which imports nothing, with the `Principal` type, the `Authorizer` contract, the `Forbidden` error and `assertCan`, which throws `Forbidden` when an authorizer denies an action. `toPrincipal` turns verified access-token claims into a `Principal`.
