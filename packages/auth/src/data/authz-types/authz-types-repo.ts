import type { AuthzSchema } from "../../domain/authz-types/authz-types-entity.js";
import type { AuthzTypesRepo } from "../../domain/authz-types/authz-types-repo.js";
import type { CedarSchemaSource } from "../sources/cedar/cedar-schema-source.js";

export class CedarAuthzTypesRepo implements AuthzTypesRepo {
  private readonly schemaSource: CedarSchemaSource;

  constructor(schemaSource: CedarSchemaSource) {
    this.schemaSource = schemaSource;
  }

  readSchema(dir: string): AuthzSchema {
    return this.schemaSource.read(dir);
  }
}
