import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { join } from "node:path";
import { errors } from "jose";
import { beforeAll, describe, expect, it } from "vitest";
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

function authRepo() {
  return new JwksCedarAuthRepo({
    jwks: new JoseJwksSource({
      keys: issuer.keys,
      issuer: issuer.issuer,
      audience: issuer.audience,
    }),
    cedar,
  });
}

describe("AuthRepo.findPrincipal", () => {
  it("returns a user principal for a user's token", async () => {
    const token = await issuer.signAccessToken({
      sub: "user-1",
      roles: ["admin"],
      client_id: "web",
      email: "user@insaeng.test",
      name: "User One",
    });

    await expect(authRepo().findPrincipal(token)).resolves.toEqual({
      kind: "user",
      id: "user-1",
      roles: ["admin"],
      email: "user@insaeng.test",
      name: "User One",
    });
  });

  it("returns a client principal when the client is the subject", async () => {
    const token = await issuer.signAccessToken({
      sub: "billing",
      roles: ["service"],
      client_id: "billing",
    });

    await expect(authRepo().findPrincipal(token)).resolves.toEqual({
      kind: "client",
      id: "billing",
      roles: ["service"],
    });
  });

  it("returns undefined for a token the JWKS source rejects", async () => {
    const expired = await issuer.signAccessToken(
      {},
      { expirationTime: Math.floor(Date.now() / 1000) - 60 },
    );

    await expect(authRepo().findPrincipal(expired)).resolves.toBeUndefined();
    await expect(
      authRepo().findPrincipal("not-a-token"),
    ).resolves.toBeUndefined();
  });

  it("rethrows when the keys cannot be fetched", async () => {
    const server = createServer((_request, response) => {
      response.statusCode = 503;
      response.end();
    });
    await new Promise<void>((resolve) =>
      server.listen(0, "127.0.0.1", resolve),
    );
    const { port } = server.address() as AddressInfo;
    const repo = new JwksCedarAuthRepo({
      jwks: new JoseJwksSource({
        jwksUrl: `http://127.0.0.1:${String(port)}/.well-known/jwks.json`,
        issuer: issuer.issuer,
        audience: issuer.audience,
      }),
      cedar,
    });

    try {
      await expect(
        repo.findPrincipal(await issuer.signAccessToken({})),
      ).rejects.toBeInstanceOf(errors.JOSEError);
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  });
});

describe("AuthRepo.can", () => {
  function user(id: string, roles: string[]): Principal {
    return { kind: "user", id, roles };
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

  it("grants a client by its roles", async () => {
    await expect(
      authRepo().can(
        { kind: "client", id: "billing", roles: ["viewer"] },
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
