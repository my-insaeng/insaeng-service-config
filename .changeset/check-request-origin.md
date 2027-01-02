---
"@insaeng/auth": minor
---

`createAuthMiddleware` now refuses cross-site requests that change data. For methods other than GET, HEAD and OPTIONS, public routes included, it answers a 403 problem+json response when `Origin` is present and is not the service's own, or when `Sec-Fetch-Site` is present and is neither `same-origin` nor `none`. Requests with neither header, such as those from the command line or other services, are unaffected.

`@insaeng/auth/domain` exports the new `CrossSiteRequest` error, which `authErrorHandler` maps to that response.

Breaking: `createAuthMiddleware` requires `origin`, the service's public origin with no path or trailing slash, such as `https://notes.example.com`. It throws at creation if the value is not a bare origin.
