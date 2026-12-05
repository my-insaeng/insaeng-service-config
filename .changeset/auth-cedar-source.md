---
"@insaeng/auth": minor
---

Add a Cedar source that loads a service's `schema.cedarschema` and `policies/*.cedar`, validates the policies against the schema and throws with every error when any are invalid, then answers authorization requests in-process. It depends on `@cedar-policy/cedar-wasm` 4.15.0. A later release wires it into `createAuth`.
