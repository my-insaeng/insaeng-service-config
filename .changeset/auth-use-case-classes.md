---
"@insaeng/auth": minor
---

**Breaking:** the auth repo and the access-token use case are now classes that implement their interfaces.

- `createAuth().verifyAccessToken` is now a `VerifyAccessTokenUseCase`: call `verifyAccessToken.execute(token)` instead of `verifyAccessToken(token)`.
- `createAuthMiddleware({ verifyAccessToken })` takes a `VerifyAccessTokenUseCase`.
- `@insaeng/auth/domain` exports `VerifyAccessTokenUseCase` instead of `VerifyAccessToken`.
- `@insaeng/auth` exports `VerifyAccessTokenUseCaseImpl`, built with `new VerifyAccessTokenUseCaseImpl(authRepo)`, instead of `verifyAccessTokenUseCase`.
