---
"@insaeng/auth": minor
---

**Breaking:** the assert-can use case is now a class that implements its interface.

- `createAuth().assertCan` is now an `AssertCanUseCase`: call `assertCan.execute({ principal, action, resource })` instead of `assertCan(principal, action, resource)`.
- `@insaeng/auth/domain` exports `AssertCanUseCase` and `AssertCanInput` instead of `AssertCan`.
- `@insaeng/auth` exports `AssertCanUseCaseImpl`, built with `new AssertCanUseCaseImpl(authRepo)`, instead of `assertCanUseCase`.
