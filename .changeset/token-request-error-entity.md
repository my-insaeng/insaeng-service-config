---
"@insaeng/auth": patch
---

`TokenRequestError` now lives in the auth entity, so `@insaeng/auth/domain` exports it too. `@insaeng/auth/client` still exports it, so existing imports are unchanged.
