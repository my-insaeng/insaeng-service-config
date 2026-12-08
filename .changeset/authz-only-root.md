---
"@insaeng/auth": minor
---

Split the package's root into one function per feature, so a service sets up only what it uses:

- `createAuthz({ authzDir })` returns `{ assertCan }` and needs no token options. It takes optional `Action` and `Resource` type parameters, so a service can pass its generated `Action` and resource types.
- `createPrincipal({ jwksUrl | keys, issuer, audience })` returns `{ verifyAccessToken }`.

Breaking:

- `createAuth`, `Auth` and `AuthOptions` are removed. Call `createPrincipal` with the token options and `createAuthz` with `authzDir` instead. `authRepo` is no longer returned, and the `AuthRepo` type is removed.
- `@insaeng/auth/domain` is replaced by `@insaeng/auth/domain/authz` (`Forbidden`, `AssertCanUseCase`, `AssertCanInput`, `AuthzRepo`, and `Principal` again for convenience) and `@insaeng/auth/domain/principal` (`Principal`, `Unauthenticated`, `TokenRequestError`, `VerifyAccessTokenUseCase`, `PrincipalRepo`).
