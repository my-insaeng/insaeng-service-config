---
"@insaeng/auth": minor
---

Add a Cedar schema source that reads a service's `schema.cedarschema`, converts it with `@cedar-policy/cedar-wasm` and returns its namespaces, entity types with their attribute types, and action ids, with common types resolved. It throws with every error when the schema does not parse. A later release uses it in the `insaeng-auth types` command.
