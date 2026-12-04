---
"@insaeng/auth": minor
---

Add the `@insaeng/auth/domain` entry point, which imports nothing at runtime, with the `Principal` type, the `Authorizer` port, the `Forbidden` error and `assertCan`, which throws `Forbidden` when an authorizer denies an action. `verifyAccessToken` now returns the caller as a `Principal` instead of its claims, a client when its `client_id` is its subject and a user otherwise.
