---
"@insaeng/auth": minor
---

Rename `@insaeng/auth` files and exports to the source, repo and use-case naming conventions.

- Breaking: `assertCan` is now `assertCanUseCase` and `verifyAccessToken` is now `verifyAccessTokenUseCase`.
- Breaking: the `JwksClientOptions` type is now `JwksSourceOptions`.
- Breaking: `createTestIssuer` from `@insaeng/auth/testing` is now `createTestIssuerSource`.
- `createAuth`, the `Auth` it returns, the `AssertCan`, `VerifyAccessToken` and `AuthRepo` types, the entities and the `.`, `./testing` and `./domain` entry points keep their names.
