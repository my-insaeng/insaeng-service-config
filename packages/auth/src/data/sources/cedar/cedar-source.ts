import { randomUUID } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  policySetTextToParts,
  preparsePolicySet,
  preparseSchema,
  statefulIsAuthorized,
  validate,
  type DetailedError,
  type EntityJson,
  type TypeAndId,
} from "@cedar-policy/cedar-wasm/nodejs";

export type CedarEntityUid = TypeAndId;
export type CedarEntity = EntityJson;

export interface CedarSourceOptions {
  dir: string;
}

export interface CedarRequest {
  principal: CedarEntityUid;
  action: CedarEntityUid;
  resource: CedarEntityUid;
  entities: CedarEntity[];
}

export interface CedarSource {
  isAuthorized(request: CedarRequest): boolean;
}

function messages(errors: DetailedError[], prefix = ""): string[] {
  return errors.map((error) => `${prefix}${error.message}`);
}

function fail(dir: string, errors: string[]): never {
  throw new Error(
    `Invalid Cedar schema or policies in ${dir}:\n${errors.map((error) => `- ${error}`).join("\n")}`,
  );
}

function readPolicies(policiesDir: string) {
  const policies: Record<string, string> = {};
  const errors: string[] = [];
  const files = readdirSync(policiesDir)
    .filter((file) => file.endsWith(".cedar"))
    .sort();
  for (const file of files) {
    const parts = policySetTextToParts(
      readFileSync(join(policiesDir, file), "utf8"),
    );
    if (parts.type === "failure") {
      errors.push(...messages(parts.errors, `${file}: `));
      continue;
    }
    if (parts.policy_templates.length > 0) {
      errors.push(`${file}: policy templates are not supported`);
    }
    parts.policies.forEach((policy, index) => {
      policies[`${file}#${String(index)}`] = policy;
    });
  }
  return { policies, errors };
}

export class WasmCedarSource implements CedarSource {
  private readonly id: string;

  constructor({ dir }: CedarSourceOptions) {
    const schema = readFileSync(join(dir, "schema.cedarschema"), "utf8");
    const { policies, errors } = readPolicies(join(dir, "policies"));
    if (errors.length > 0) {
      fail(dir, errors);
    }

    const validation = validate({
      schema,
      policies: { staticPolicies: policies },
    });
    const validationErrors =
      validation.type === "failure"
        ? validation.errors
        : validation.validationErrors.map(({ error }) => error);
    if (validationErrors.length > 0) {
      fail(dir, messages(validationErrors));
    }

    const id = randomUUID();
    for (const parsed of [
      preparseSchema(id, schema),
      preparsePolicySet(id, { staticPolicies: policies }),
    ]) {
      if (parsed.type === "failure") {
        fail(dir, messages(parsed.errors));
      }
    }
    this.id = id;
  }

  isAuthorized({
    principal,
    action,
    resource,
    entities,
  }: CedarRequest): boolean {
    const answer = statefulIsAuthorized({
      principal,
      action,
      resource,
      context: {},
      entities,
      preparsedSchemaName: this.id,
      preparsedPolicySetId: this.id,
      validateRequest: true,
    });
    if (answer.type === "failure") {
      throw new Error(
        `Cedar authorization failed:\n${messages(answer.errors, "- ").join("\n")}`,
      );
    }
    return answer.response.decision === "allow";
  }
}
