---
"@insaeng/auth": minor
---

Add the `@insaeng/auth/client` entry point with `createOauthSource`, which gets an access token for another service with the calling service's Ed25519 private key through an RFC 7523 signed client assertion, caches it, fetches a new one when less than 30 seconds remain and shares one in-flight request between concurrent callers.
