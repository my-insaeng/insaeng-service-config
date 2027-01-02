---
"@insaeng/auth": minor
---

Check access tokens that authentik issued. A service now gives only `authUrl` and its own `app` name, and accepts only tokens that authentik issued for that app.

- `Principal` says whether a `user` or a `service` is calling, with which `roles`, and which service is acting for the caller in `actor`, if any. `priorActors` lists the earlier services in the chain and is for logs only.
- Tokens with no roles, or with incomplete details about the acting service, are refused.
- `@insaeng/auth/domain` has a new `CrossSiteRequest` error.

Breaking:

- `createAuthData` takes `{ authUrl, app, authzDir }`. The `jwksUrl`, `keys`, `issuer` and `audience` options are removed.
- Tokens of the type `at+jwt` are refused, as authentik issues the type `JWT`.
- `Principal.kind` is `service` instead of `client`, `Principal.id` is the service's name for services, and `Principal.priorActors` is required.
- `TestIssuerSource` from `@insaeng/auth/testing` now serves its keys on a local port. Create it with `{ app }`, pass its `authUrl` and `app` to `createAuthData`, and call `close()` when the tests end. Its `keys`, `jwks` and `audience` are removed, and test tokens have the role `member` unless the test sets others.
