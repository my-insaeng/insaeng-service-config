# @insaeng/auth

## 0.5.0

### Minor Changes

- 3ac32f2: Add a Cedar source that loads a service's `schema.cedarschema` and `policies/*.cedar`, validates the policies against the schema and throws with every error when any are invalid, then answers authorization requests in-process. It depends on `@cedar-policy/cedar-wasm` 4.15.0. A later release wires it into `createAuth`.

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
