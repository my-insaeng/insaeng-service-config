---
"@insaeng/auth": minor
---

Accept access tokens from authentik, which have the type `JWT` instead of `at+jwt`. The signature, issuer, audience and expiry checks are unchanged, and the `@insaeng/auth/testing` helper now signs tokens with the type `JWT` by default.

Breaking: tokens with the type `at+jwt` are now refused, so a service must move to authentik's issuer when it takes this version.
