# @insaeng/auth

## 0.1.0

### Minor Changes

- 7784382: Add `@insaeng/auth` with `verifyAccessToken`, which checks an access token's EdDSA signature against the auth service's JWKS plus its `at+jwt` type, issuer, audience and expiry, and returns its typed claims. The `@insaeng/auth/testing` entry point signs tokens with a local key so services can test without an auth server.
