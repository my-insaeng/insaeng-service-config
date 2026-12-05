---
"@insaeng/auth": minor
---

Add the authz types generator use case. It turns a Cedar schema's namespaces, entity types and action ids into TypeScript: an `Action` union of the action ids and one type per entity with its attributes, formatted as Prettier formats it. A later release adds the command that runs it.
