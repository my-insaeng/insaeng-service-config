---
"@insaeng/auth": minor
---

**Breaking:** the token sources are now classes that implement their interfaces.

- `@insaeng/auth/testing`: `createTestIssuerSource(options)` is replaced by `TestIssuerSource.create(options)`, which still resolves to a `TestIssuer`.
- `@insaeng/auth/client`: `createOauthSource(options)` is replaced by `new ClientCredentialsOauthSource(options)`, which implements `OauthSource`.

`createAuth` is unchanged and now builds a `JoseJwksSource` internally.
