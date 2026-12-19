---
"@insaeng/auth": minor
---

`jose` is now a peer dependency, so the package uses the same copy of jose as the service. Before, a service on a different jose version got two copies, and a token rejected by the service's copy (such as one signed with an unknown key) threw an error instead of failing verification.

Breaking: services must install `jose` themselves, at a version compatible with `^6.2.19`.
