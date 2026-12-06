---
"@insaeng/auth": minor
---

The Cedar policy and schema sources are now classes that implement their interfaces: `WasmCedarSource` implements `CedarSource` and `WasmCedarSchemaSource` implements the new `CedarSchemaSource`. The public entries and `createAuth` are unchanged.
