import { join } from "node:path";
import { errors } from "jose";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { JwksCedarAuthRepo } from "../../../src/data/auth/auth-repo.js";
import {
  WasmCedarSource,
  type CedarSource,
} from "../../../src/data/sources/cedar/cedar-source.js";
import { JoseJwksSource } from "../../../src/data/sources/jwks/jwks-source.js";
import {
  TestIssuerSource,
  type TestIssuer,
} from "../../../src/data/sources/jwks/test-issuer-source.js";
import type { Principal } from "../../../src/domain/auth/auth-entity.js";

const cedar: CedarSource = new WasmCedarSource({
  dir: join(import.meta.dirname, "../../fixtures/authz"),
});
let issuer: TestIssuer;

beforeAll(async () => {
  issuer = await TestIssuerSource.create();
});

afterAll(async () => {
  await issuer.close();
});

function authRepo({ authUrl, app } = issuer) {
  return new JwksCedarAuthRepo({
    jwks: new JoseJwksSource({ authUrl, app }),
    cedar,
  });
}

describe("AuthRepo.findPrincipal", () => {
  it("returns a user principal for a user's token", async () => {
    const token = await issuer.signAccessToken({
      sub: "user-1",
      roles: ["admin"],
      email: "user@insaeng.test",
      name: "User One",
    });

    await expect(authRepo().findPrincipal(token)).resolves.toEqual({
      kind: "user",
      id: "user-1",
      roles: ["admin"],
      email: "user@insaeng.test",
      name: "User One",
      priorActors: [],
    });
  });

  it("names the service when a service calls as itself", async () => {
    const token = await issuer.signAccessToken({
      sub: "service-account-1",
      roles: ["reader"],
      service: "billing",
    });

    await expect(authRepo().findPrincipal(token)).resolves.toEqual({
      kind: "service",
      id: "billing",
      roles: ["reader"],
      priorActors: [],
    });
  });

  it("returns the service acting for a user", async () => {
    const token = await issuer.signAccessToken({
      sub: "user-1",
      roles: ["admin"],
      actor: { service: "billing", roles: ["reader"] },
      act: { sub: "service-account-1" },
    });

    await expect(authRepo().findPrincipal(token)).resolves.toEqual({
      kind: "user",
      id: "user-1",
      roles: ["admin"],
      actor: { name: "billing", roles: ["reader"] },
      priorActors: [],
    });
  });

  it("lists the actors before the current one, latest first", async () => {
    const token = await issuer.signAccessToken({
      actor: { service: "billing", roles: ["reader"] },
      act: {
        sub: "service-account-3",
        act: { sub: "service-account-2", act: { sub: "service-account-1" } },
      },
    });

    await expect(authRepo().findPrincipal(token)).resolves.toMatchObject({
      actor: { name: "billing", roles: ["reader"] },
      priorActors: ["service-account-2", "service-account-1"],
    });
  });

  it("returns undefined for a token the JWKS source rejects", async () => {
    const expired = await issuer.signAccessToken(
      {},
      { expirationTime: Math.floor(Date.now() / 1000) - 60 },
    );
    const withoutRoles = await issuer.signAccessToken({ roles: [] });
    const withoutActor = await issuer.signAccessToken({
      act: { sub: "service-account-1" },
    });

    for (const token of [expired, withoutRoles, withoutActor, "not-a-token"]) {
      await expect(authRepo().findPrincipal(token)).resolves.toBeUndefined();
    }
  });

  it("rethrows when the keys cannot be fetched", async () => {
    const unknownApp = { ...issuer, app: "unknown-app" };

    await expect(
      authRepo(unknownApp).findPrincipal(await issuer.signAccessToken()),
    ).rejects.toBeInstanceOf(errors.JOSEError);
  });
});

describe("AuthRepo.can", () => {
  function user(id: string, roles: string[]): Principal {
    return { kind: "user", id, roles, priorActors: [] };
  }
  const note = {
    type: "Note",
    id: "note-1",
    owner: { type: "User", id: "owner" },
  };

  it("allows an action a role grants", async () => {
    await expect(
      authRepo().can(user("user-1", ["viewer"]), "notes:read", note),
    ).resolves.toBe(true);
  });

  it("denies an action the caller's roles do not grant", async () => {
    await expect(
      authRepo().can(user("user-1", ["viewer"]), "notes:write", note),
    ).resolves.toBe(false);
    await expect(
      authRepo().can(user("user-1", []), "notes:read", note),
    ).resolves.toBe(false);
  });

  it("grants each of the caller's roles", async () => {
    await expect(
      authRepo().can(user("user-1", ["viewer", "editor"]), "notes:write", note),
    ).resolves.toBe(true);
  });

  it("grants a service by its roles", async () => {
    await expect(
      authRepo().can(
        { kind: "service", id: "billing", roles: ["viewer"], priorActors: [] },
        "notes:read",
        note,
      ),
    ).resolves.toBe(true);
  });

  it("lets only the owner delete a note", async () => {
    await expect(
      authRepo().can(user("owner", []), "notes:delete", note),
    ).resolves.toBe(true);
    await expect(
      authRepo().can(user("user-1", ["editor"]), "notes:delete", note),
    ).resolves.toBe(false);
  });

  it("checks a resource without an id", async () => {
    await expect(
      authRepo().can(user("owner", []), "notes:delete", {
        type: "Note",
        owner: note.owner,
      }),
    ).resolves.toBe(true);
  });
});
