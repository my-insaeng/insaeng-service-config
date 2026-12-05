---
"@insaeng/auth": minor
---

Add the `@insaeng/auth/hono` entry point, with `hono` and `@hono/zod-openapi` as optional peer dependencies.

- `authenticate({ app, verifyAccessToken })` reads `Authorization: Bearer <token>`, verifies it and stores the caller, read back with `getPrincipal(c)`. A missing or rejected token gets a 401 problem+json response with `WWW-Authenticate: Bearer`. Routes whose OpenAPI operation declares `security: []` are public and skip the check.
- `assertRouteSecurity(app)` throws at startup, naming each method and path, when any OpenAPI route declares no `security`.
- `onAuthError` maps a thrown `Forbidden` to a 403 problem+json response naming the action and `Unauthenticated` to a 401, and rethrows anything else.
