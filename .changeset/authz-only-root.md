---
"@insaeng/auth": minor
---

Add `createAuthz({ authzDir })`, which returns `assertCan` and the authorization repo without any token options, so a service that only authorizes no longer needs `jwksUrl` or `keys`, `issuer` and `audience`. `createAuthz` and `createAuth` take optional `Action` and `Resource` type parameters, so a service can pass its generated `Action` and resource types. `createAuth` keeps its options and return shape and needs no changes. The `./domain` export adds the `AuthzRepo` and `PrincipalRepo` interfaces, which `AuthRepo` now extends.
