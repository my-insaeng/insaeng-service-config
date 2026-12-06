import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { CedarAuthzTypesRepo } from "../../../src/data/authz-types/authz-types-repo.js";
import { WasmCedarSchemaSource } from "../../../src/data/sources/cedar/cedar-schema-source.js";
import type { AuthzTypesRepo } from "../../../src/domain/authz-types/authz-types-repo.js";

const fixtureDir = join(import.meta.dirname, "../../fixtures/authz");

describe("CedarAuthzTypesRepo", () => {
  it("reads the schema from the authz folder", () => {
    const repo: AuthzTypesRepo = new CedarAuthzTypesRepo(
      new WasmCedarSchemaSource(),
    );

    expect(repo.readSchema(fixtureDir)).toEqual(
      new WasmCedarSchemaSource().read(fixtureDir),
    );
  });
});
