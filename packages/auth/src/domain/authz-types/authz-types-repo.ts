import type { AuthzSchema } from "./authz-types-entity.js";

export interface AuthzTypesRepo {
  readSchema(dir: string): AuthzSchema;
}
