---
"@insaeng/auth": minor
---

`ClientCredentialsOauthSource` now requests service tokens the way authentik expects: it sends the target app as `client_id`, asks for the `roles` scope, and no longer sends the `resource` parameter. The signed assertion still names the calling service.

Breaking: the token endpoint must be authentik's. Set the `resource` option to the target app's client ID in authentik (`https://<host>`), and give each service's private key a unique `kid`, because authentik finds the service by it.
