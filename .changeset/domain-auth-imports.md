---
"@insaeng/eslint-config": minor
---

The domain layer may import `@insaeng/auth/domain` but no other part of `@insaeng/auth`. When `boundaries()` gets a `rootDir`, files outside it count as external, so a workspace package is treated the same as an installed one.
