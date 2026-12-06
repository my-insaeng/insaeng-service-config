import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  schemaToJsonWithResolvedTypes,
  type SchemaJson,
  type Type,
  type TypeOfAttribute,
} from "@cedar-policy/cedar-wasm/nodejs";
import type {
  AuthzAttribute,
  AuthzSchema,
  AuthzType,
} from "../../../domain/authz-types/authz-types-entity.js";

export interface CedarSchemaSource {
  read(dir: string): AuthzSchema;
}

const primitives: Partial<Record<string, AuthzType>> = {
  String: { kind: "string" },
  Long: { kind: "long" },
  Boolean: { kind: "boolean" },
  Bool: { kind: "boolean" },
};

function commonType(json: SchemaJson<string>, name: string) {
  const separator = name.lastIndexOf("::");
  const namespace = separator === -1 ? "" : name.slice(0, separator);
  const id = separator === -1 ? name : name.slice(separator + 2);
  return json[namespace]?.commonTypes?.[id];
}

function toType(json: SchemaJson<string>, type: Type<string>): AuthzType {
  if ("element" in type) {
    return { kind: "set", element: toType(json, type.element) };
  }
  if ("attributes" in type) {
    return { kind: "record", attributes: toAttributes(json, type.attributes) };
  }
  if ("name" in type) {
    if (type.type === "Extension") {
      return { kind: "extension", name: type.name };
    }
    const common = commonType(json, type.name);
    return common === undefined
      ? { kind: "entity", name: type.name }
      : toType(json, common);
  }
  const primitive = primitives[type.type.replace(/^__cedar::/, "")];
  if (primitive !== undefined) {
    return primitive;
  }
  const common = commonType(json, type.type);
  return common === undefined
    ? { kind: "extension", name: type.type }
    : toType(json, common);
}

function toAttributes(
  json: SchemaJson<string>,
  attributes: Record<string, TypeOfAttribute<string>>,
): AuthzAttribute[] {
  return Object.entries(attributes).map(([name, type]) => ({
    name,
    type: toType(json, type),
    required: type.required !== false,
  }));
}

export class WasmCedarSchemaSource implements CedarSchemaSource {
  read(dir: string): AuthzSchema {
    const answer = schemaToJsonWithResolvedTypes(
      readFileSync(join(dir, "schema.cedarschema"), "utf8"),
    );
    if (answer.type === "failure") {
      throw new Error(
        `Invalid Cedar schema in ${dir}:\n${answer.errors.map((error) => `- ${error.message}`).join("\n")}`,
      );
    }
    const { json } = answer;
    return {
      namespaces: Object.entries(json).map(([name, namespace]) => ({
        name,
        actions: Object.keys(namespace.actions),
        entityTypes: Object.entries(namespace.entityTypes).map(
          ([entityName, entityType]) => {
            const shape =
              "shape" in entityType
                ? toType(json, entityType.shape)
                : undefined;
            return {
              name: entityName,
              attributes: shape?.kind === "record" ? shape.attributes : [],
            };
          },
        ),
      })),
    };
  }
}
