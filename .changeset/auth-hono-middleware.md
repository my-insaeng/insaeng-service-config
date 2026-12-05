---
"@insaeng/auth": minor
---

Add the `@insaeng/auth/hono` entry point, with `hono` and `@hono/zod-openapi` as optional peer dependencies.

- `createAuthMiddleware({ app, verifyAccessToken })` reads every route's OpenAPI `security` from `app` when it is created and throws, naming each method and path, if any route declares none. Routes declaring `security: []` are public and skip authentication. Every other request needs `Authorization: Bearer <token>`; the verified caller is read with `c.get("principal")` under the exported `AuthEnv` type, and a missing or rejected token gets a 401 problem+json response with `WWW-Authenticate: Bearer`.
- `authErrorHandler` maps a thrown `Forbidden` to a 403 problem+json response naming the action and `Unauthenticated` to a 401, and rethrows anything else.
