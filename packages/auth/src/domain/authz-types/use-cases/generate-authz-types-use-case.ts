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

function renderSignature(head: string, params: string[], tail: string) {
  const line = `${head}(${params.join(", ")})${tail}`;
  return line.length <= maxLineLength
    ? line
    : `${head}(\n${params.map((param) => `  ${param},\n`).join("")})${tail}`;
}

interface Entity {
  name: string;
  cedarName: string;
  attributes: AuthzAttribute[];
}

function renderAttributesType({ name, attributes }: Entity): string {
  return attributes.length === 0
    ? `export type ${name} = Record<string, never>;\n`
    : `export interface ${name} {\n${renderAttributes(attributes, "")}}\n`;
}

function renderResourceType({ name, cedarName, attributes }: Entity): string {
  const type = JSON.stringify(cedarName);
  return attributes.length === 0
    ? `export type ${name}Resource = Pick<EntityUid<${type}>, "type"> & {\n  id?: string;\n};\n`
    : `export type ${name}Resource = {\n  type: ${type};\n  id?: string;\n} & Pick<${name}, keyof ${name}>;\n`;
}

function renderBuilder({ name, cedarName, attributes }: Entity): string {
  const hasAttributes = attributes.length > 0;
  const signature = renderSignature(
    `export function ${name.charAt(0).toLowerCase()}${name.slice(1)}Resource`,
    [...(hasAttributes ? [`attributes: ${name}`] : []), "id?: string"],
    `: ${name}Resource {`,
  );
  const body = [
    `    type: ${JSON.stringify(cedarName)},\n`,
    "    ...(id === undefined ? {} : { id }),\n",
    hasAttributes ? "    ...attributes,\n" : "",
  ].join("");
  return `${signature}\n  return {\n${body}  };\n}\n`;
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
        entityTypes.map(({ name, attributes }): Entity => ({
          name: [...namespace.split("::"), name].join(""),
          cedarName: namespace === "" ? name : `${namespace}::${name}`,
          attributes,
        })),
      )
      .sort(byName)
      .flatMap((entity) => [
        renderAttributesType(entity),
        renderResourceType(entity),
        renderBuilder(entity),
      ]);
    return [
      renderAction(actions),
      "export interface EntityUid<Type extends string> {\n  type: Type;\n  id: string;\n}\n",
      "export function entityUid<Type extends string>(\n  type: Type,\n  id: string,\n): EntityUid<Type> {\n  return { type, id };\n}\n",
      ...entities,
    ].join("\n");
  }
}
