---
"@insaeng/auth": minor
---

Add `createAuthz({ authzDir })`, which returns `assertCan` and `authzRepo` without any token options, so a service that only authorizes no longer needs `jwksUrl` or `keys`, `issuer` and `audience`. `createAuthz` and `createAuth` take optional `Action` and `Resource` type parameters, so a service can pass its generated `Action` and resource types.

Breaking: `createAuth` no longer returns `authRepo`. Use `authzRepo` for `can` and `principalRepo` for `findPrincipal` instead. The `AuthRepo` type is removed from `./domain`; use `AuthzRepo` and `PrincipalRepo` instead. `createAuth`'s options, `verifyAccessToken` and `assertCan` are unchanged.
