import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { CedarAuthzRepo } from "../../../src/data/authz/authz-repo.js";
import { WasmCedarSource } from "../../../src/data/sources/cedar/cedar-source.js";
import type { Principal } from "../../../src/domain/principal/principal-entity.js";

const authzRepo = new CedarAuthzRepo({
  cedar: new WasmCedarSource({
    dir: join(import.meta.dirname, "../../fixtures/authz"),
  }),
});

function user(id: string, roles: string[]): Principal {
  return { kind: "user", id, roles };
}

describe("CedarAuthzRepo.can", () => {
  const note = {
    type: "Note",
    id: "note-1",
    owner: { type: "User", id: "owner" },
  };

  it("allows an action a role grants", async () => {
    await expect(
      authzRepo.can(user("user-1", ["viewer"]), "notes:read", note),
    ).resolves.toBe(true);
  });

  it("denies an action the caller's roles do not grant", async () => {
    await expect(
      authzRepo.can(user("user-1", ["viewer"]), "notes:write", note),
    ).resolves.toBe(false);
    await expect(
      authzRepo.can(user("user-1", []), "notes:read", note),
    ).resolves.toBe(false);
  });

  it("grants each of the caller's roles", async () => {
    await expect(
      authzRepo.can(user("user-1", ["viewer", "editor"]), "notes:write", note),
    ).resolves.toBe(true);
  });

  it("grants a client by its roles", async () => {
    await expect(
      authzRepo.can(
        { kind: "client", id: "billing", roles: ["viewer"] },
        "notes:read",
        note,
      ),
    ).resolves.toBe(true);
  });

  it("lets only the owner delete a note", async () => {
    await expect(
      authzRepo.can(user("owner", []), "notes:delete", note),
    ).resolves.toBe(true);
    await expect(
      authzRepo.can(user("user-1", ["editor"]), "notes:delete", note),
    ).resolves.toBe(false);
  });

  it("checks a resource without an id", async () => {
    await expect(
      authzRepo.can(user("owner", []), "notes:delete", {
        type: "Note",
        owner: note.owner,
      }),
    ).resolves.toBe(true);
  });
});
