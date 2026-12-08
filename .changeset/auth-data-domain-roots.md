---
"@insaeng/auth": minor
---

Split `createAuth` into `createAuthData` and `createAuthDomain`, so a service can wire each step in its own `dependencies.ts` group:

- `createAuthData({ jwksUrl | keys, issuer, audience, authzDir })` builds the JWKS and Cedar sources and returns `{ authRepo }`. It loads the policy folder straight away, so a bad policy still fails at start-up.
- `createAuthDomain({ authRepo })` returns `{ verifyAccessToken, assertCan }`.

Breaking: `createAuth`, `Auth` and `AuthOptions` are removed. Replace `createAuth(options)` with `createAuthDomain(createAuthData(options))`, or call the two in the Data and Domain groups. `AuthOptions` is now `AuthDataOptions`.
