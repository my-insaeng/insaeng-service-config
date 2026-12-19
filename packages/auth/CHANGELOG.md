# @insaeng/auth

## 0.9.0

### Minor Changes

- 8739976: `jose` is now a peer dependency, so the package uses the same copy of jose as the service. Before, a service on a different jose version got two copies, and a token rejected by the service's copy (such as one signed with an unknown key) threw an error instead of failing verification.

  Breaking: services must install `jose` themselves, at a version compatible with `^6.2.19`.

## 0.8.0

### Minor Changes

- 5dd17f6: Split `createAuth` into `createAuthData` and `createAuthDomain`, so a service can wire each step in its own `dependencies.ts` group:

  - `createAuthData({ jwksUrl | keys, issuer, audience, authzDir })` builds the JWKS and Cedar sources and returns `{ authRepo }`. It loads the policy folder straight away, so a bad policy still fails at start-up.
  - `createAuthDomain({ authRepo })` returns `{ verifyAccessToken, assertCan }`.

  Breaking: `createAuth`, `Auth` and `AuthOptions` are removed. Replace `createAuth(options)` with `createAuthDomain(createAuthData(options))`, or call the two in the Data and Domain groups. `AuthOptions` is now `AuthDataOptions`.

## 0.7.0

### Minor Changes

- 6effd31: `insaeng-auth types` now generates, for every Cedar entity, a `<Name>Resource` type (its full Cedar type name, an optional `id` and its attributes) and a `<name>Resource(attributes, id?)` builder (`<name>Resource(id?)` for entities without attributes), plus an `entityUid(type, id)` helper. Services can replace hand-written resource types and builders with the generated ones.

  After bumping, rerun `pnpm authz:types` and commit the regenerated `src/domain/authz/authz-entity.ts`, or `pnpm authz:check` fails. Dependabot bump PRs need that regenerate commit too.

## 0.6.0

### Minor Changes

- aafcb64: **Breaking:** the assert-can use case is now a class that implements its interface.

  - `createAuth().assertCan` is now an `AssertCanUseCase`: call `assertCan.execute({ principal, action, resource })` instead of `assertCan(principal, action, resource)`.
  - `@insaeng/auth/domain` exports `AssertCanUseCase` and `AssertCanInput` instead of `AssertCan`.
  - `@insaeng/auth` exports `AssertCanUseCaseImpl`, built with `new AssertCanUseCaseImpl(authRepo)`, instead of `assertCanUseCase`.

- 97fb3b0: **Breaking:** the token sources are now classes that implement their interfaces.

  - `@insaeng/auth/testing`: `createTestIssuerSource(options)` is replaced by `TestIssuerSource.create(options)`, which still resolves to a `TestIssuer`.
  - `@insaeng/auth/client`: `createOauthSource(options)` is replaced by `new ClientCredentialsOauthSource(options)`, which implements `OauthSource`.

  `createAuth` is unchanged and now builds a `JoseJwksSource` internally.

- d216218: **Breaking:** the auth repo and the access-token use case are now classes that implement their interfaces.

  - `createAuth().verifyAccessToken` is now a `VerifyAccessTokenUseCase`: call `verifyAccessToken.execute(token)` instead of `verifyAccessToken(token)`.
  - `createAuthMiddleware({ verifyAccessToken })` takes a `VerifyAccessTokenUseCase`.
  - `@insaeng/auth/domain` exports `VerifyAccessTokenUseCase` instead of `VerifyAccessToken`.
  - `@insaeng/auth` exports `VerifyAccessTokenUseCaseImpl`, built with `new VerifyAccessTokenUseCaseImpl(authRepo)`, instead of `verifyAccessTokenUseCase`.

- 4ecddc0: The Cedar policy and schema sources are now classes that implement their interfaces: `WasmCedarSource` implements `CedarSource` and `WasmCedarSchemaSource` implements the new `CedarSchemaSource`. The public entries and `createAuth` are unchanged.

### Patch Changes

- 06c0cff: The authz types generator and the `insaeng-auth types` command are now classes, and the generator reads the Cedar schema through an authz types repo. The command's flags and output are unchanged.
- 0dfb0e3: `TokenRequestError` now lives in the auth entity, so `@insaeng/auth/domain` exports it too. `@insaeng/auth/client` still exports it, so existing imports are unchanged.

## 0.5.0

### Minor Changes

- 3ac32f2: Add a Cedar source that loads a service's `schema.cedarschema` and `policies/*.cedar`, validates the policies against the schema and throws with every error when any are invalid, then answers authorization requests in-process. It depends on `@cedar-policy/cedar-wasm` 4.15.0. A later release wires it into `createAuth`.
- 19a4e62: Check permissions with the Cedar policies kept in each service.

  - Breaking: `createAuth` now also takes `authzDir`, a folder holding `schema.cedarschema` and `policies/*.cedar`. It validates the policies against the schema at startup and throws with every error when any are invalid.
  - `createAuth` now returns `assertCan` too, and its `authRepo` answers `can(principal, action, resource)`. The caller is a `User` or `Client` entity with a `Role` parent for each of its roles, the action is `Action::"<action>"`, and the resource `{ type, id?, ...attributes }` becomes an entity with those attributes, so policies can grant by role or by resource attributes such as the owner.

- f21aba2: Add the `@insaeng/auth/hono` entry point, with `hono` and `@hono/zod-openapi` as optional peer dependencies.

  - `createAuthMiddleware({ app, verifyAccessToken })` reads every route's OpenAPI `security` from `app` when it is created and throws, naming each method and path, if any route declares none. Routes declaring `security: []` are public and skip authentication. Every other request needs `Authorization: Bearer <token>`; the verified caller is read with `c.get("principal")` under the exported `AuthEnv` type, and a missing or rejected token gets a 401 problem+json response with `WWW-Authenticate: Bearer`.
  - `authErrorHandler` maps a thrown `Forbidden` to a 403 problem+json response naming the action and `Unauthenticated` to a 401, and rethrows anything else.

- 53cd135: Add the `insaeng-auth types` command. It reads a service's `authz/schema.cedarschema` and writes `src/domain/authz/authz-entity.ts` with an `Action` union of the schema's action ids and one type per entity with its attributes, so a misspelt action or attribute fails typecheck. `--dir` and `--out` change the paths, and `--check` exits non-zero naming the file when it is stale, for CI.
- ad5db61: Add the authz types generator use case. It turns a Cedar schema's namespaces, entity types and action ids into TypeScript: an `Action` union of the action ids and one type per entity with its attributes, formatted as Prettier formats it. A later release adds the command that runs it.
- e505fba: Add a Cedar schema source that reads a service's `schema.cedarschema`, converts it with `@cedar-policy/cedar-wasm` and returns its namespaces, entity types with their attribute types, and action ids, with common types resolved. It throws with every error when the schema does not parse. A later release uses it in the `insaeng-auth types` command.

## 0.4.0

### Minor Changes

- 884fe58: Add the `@insaeng/auth/client` entry point with `createOauthSource`, which gets an access token for another service with the calling service's Ed25519 private key through an RFC 7523 signed client assertion, caches it, fetches a new one when less than 30 seconds remain and shares one in-flight request between concurrent callers.

## 0.3.0

### Minor Changes

- c225a2d: Rename `@insaeng/auth` files and exports to the source, repo and use-case naming conventions.

  - Breaking: `assertCan` is now `assertCanUseCase` and `verifyAccessToken` is now `verifyAccessTokenUseCase`.
  - Breaking: the `JwksClientOptions` type is now `JwksSourceOptions`.
  - Breaking: `createTestIssuer` from `@insaeng/auth/testing` is now `createTestIssuerSource`.
  - `createAuth`, the `Auth` it returns, the `AssertCan`, `VerifyAccessToken` and `AuthRepo` types, the entities and the `.`, `./testing` and `./domain` entry points keep their names.

## 0.2.0

### Minor Changes

- f7b5237: Lay out `@insaeng/auth` like a service, with an `AuthRepo` port and `verifyAccessToken` and `assertCan` use cases.

  - Breaking: `createAuth({ jwksUrl, issuer, audience })` replaces calling `verifyAccessToken(token, options)` directly. It returns a `verifyAccessToken` use case that resolves to the caller as a `Principal`, a client when its `client_id` is its subject and a user otherwise, and throws `Unauthenticated` for a blank, invalid or expired token.
  - `assertCan({ authRepo })` returns a check that throws `Forbidden`, carrying the action, when the auth repo denies it.
  - The new `@insaeng/auth/domain` entry point, which imports nothing at runtime, exports `Principal`, `Unauthenticated`, `Forbidden` and the `AuthRepo`, `VerifyAccessToken` and `AssertCan` types for domain code.

## 0.1.0

### Minor Changes

- 7784382: Add `@insaeng/auth` with `verifyAccessToken`, which checks an access token's EdDSA signature against the auth service's JWKS plus its `at+jwt` type, issuer, audience and expiry, and returns its typed claims. The `@insaeng/auth/testing` entry point signs tokens with a local key so services can test without an auth server.
