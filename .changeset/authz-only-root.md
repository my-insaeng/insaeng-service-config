---
"@insaeng/auth": minor
---

Add `createAuthz({ authzDir })`, which returns `assertCan` and `authzRepo` without any token options, so a service that only authorizes no longer needs `jwksUrl` or `keys`, `issuer` and `audience`. `createAuth` keeps its options and still returns `verifyAccessToken` and `assertCan`, and now returns `authzRepo` and `principalRepo` in place of `authRepo`. `createAuthz` and `createAuth` take optional `Action` and `Resource` type parameters, so a service can pass its generated `Action` and resource types. The `./domain` export replaces `AuthRepo` with the `AuthzRepo` and `PrincipalRepo` interfaces.
