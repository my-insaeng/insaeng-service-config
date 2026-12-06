import type { AuthzAttribute, AuthzType } from "../authz-types-entity.js";
import type { AuthzTypesRepo } from "../authz-types-repo.js";

export interface GenerateAuthzTypesUseCase {
  execute(dir: string): string;
}

const maxLineLength = 80;

function byName(a: { name: string }, b: { name: string }): number {
  return a.name < b.name ? -1 : a.name > b.name ? 1 : 0;
}

function propertyName(name: string): string {
  return /^[A-Za-z_$][\w$]*$/.test(name) ? name : JSON.stringify(name);
}

function renderAttributes(attributes: AuthzAttribute[], indent: string) {
  return [...attributes]
    .sort(byName)
    .map(
      ({ name, type, required }) =>
        `${indent}  ${propertyName(name)}${required ? "" : "?"}: ${renderType(type, `${indent}  `)};\n`,
    )
    .join("");
}

function renderType(type: AuthzType, indent: string): string {
  switch (type.kind) {
    case "string":
    case "extension":
      return "string";
    case "long":
      return "number";
    case "boolean":
      return "boolean";
    case "set":
      return `${renderType(type.element, indent)}[]`;
    case "entity":
      return `EntityUid<${JSON.stringify(type.name)}>`;
    case "record":
      return type.attributes.length === 0
        ? "Record<string, never>"
        : `{\n${renderAttributes(type.attributes, indent)}${indent}}`;
  }
}

function renderAction(actions: string[]): string {
  if (actions.length === 0) {
    return "export type Action = never;\n";
  }
  const union = `${actions.map((action) => JSON.stringify(action)).join(" | ")};`;
  if (`export type Action = ${union}`.length <= maxLineLength) {
    return `export type Action = ${union}\n`;
  }
  if (`  ${union}`.length <= maxLineLength) {
    return `export type Action =\n  ${union}\n`;
  }
  return `export type Action =\n${actions.map((action) => `  | ${JSON.stringify(action)}`).join("\n")};\n`;
}

export class GenerateAuthzTypesUseCaseImpl implements GenerateAuthzTypesUseCase {
  private readonly authzTypesRepo: AuthzTypesRepo;

  constructor(authzTypesRepo: AuthzTypesRepo) {
    this.authzTypesRepo = authzTypesRepo;
  }

  execute(dir: string): string {
    const schema = this.authzTypesRepo.readSchema(dir);
    const actions = [
      ...new Set(schema.namespaces.flatMap(({ actions }) => actions)),
    ].sort();
    const entities = schema.namespaces
      .flatMap(({ name: namespace, entityTypes }) =>
        entityTypes.map(({ name, attributes }) => ({
          name: [...namespace.split("::"), name].join(""),
          attributes,
        })),
      )
      .sort(byName)
      .map(({ name, attributes }) =>
        attributes.length === 0
          ? `export type ${name} = Record<string, never>;\n`
          : `export interface ${name} {\n${renderAttributes(attributes, "")}}\n`,
      );
    return [
      renderAction(actions),
      "export interface EntityUid<Type extends string> {\n  type: Type;\n  id: string;\n}\n",
      ...entities,
    ].join("\n");
  }
}
