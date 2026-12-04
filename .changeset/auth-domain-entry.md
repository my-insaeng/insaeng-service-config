---
"@insaeng/auth": minor
---

Lay out `@insaeng/auth` like a service, with an `AuthRepo` port and `verifyAccessToken` and `assertCan` use cases.

- Breaking: `createAuth({ jwksUrl, issuer, audience })` replaces calling `verifyAccessToken(token, options)` directly. It returns a `verifyAccessToken` use case that resolves to the caller as a `Principal`, a client when its `client_id` is its subject and a user otherwise, and throws `Unauthenticated` for a blank, invalid or expired token.
- `assertCan({ authRepo })` returns a check that throws `Forbidden`, carrying the action, when the auth repo denies it.
- The new `@insaeng/auth/domain` entry point, which imports nothing at runtime, exports `Principal`, `Unauthenticated`, `Forbidden` and the `AuthRepo`, `VerifyAccessToken` and `AssertCan` types for domain code.
