import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import {
  TestIssuerSource,
  type TestIssuer,
} from "../src/data/sources/jwks/test-issuer-source.js";
import { createAuth } from "../src/dependencies.js";
import { Forbidden } from "../src/domain/auth/auth-entity.js";

let issuer: TestIssuer;

beforeAll(async () => {
  issuer = await TestIssuerSource.create();
});

function auth(authzDir = join(import.meta.dirname, "fixtures/authz")) {
  return createAuth({
    keys: issuer.keys,
    issuer: issuer.issuer,
    audience: issuer.audience,
    authzDir,
  });
}

describe("createAuth", () => {
  const note = {
    type: "Note",
    id: "note-1",
    owner: { type: "User", id: "owner" },
  };

  it("checks a verified caller against the service's policies", async () => {
    const { verifyAccessToken, assertCan } = auth();
    const principal = await verifyAccessToken.execute(
      await issuer.signAccessToken({
        sub: "user-1",
        roles: ["viewer"],
        client_id: "web",
      }),
    );

    await expect(
      assertCan.execute({ principal, action: "notes:read", resource: note }),
    ).resolves.toBeUndefined();
    await expect(
      assertCan.execute({ principal, action: "notes:write", resource: note }),
    ).rejects.toBeInstanceOf(Forbidden);
  });

  it("throws when the policy folder cannot be loaded", () => {
    expect(() => auth(join(import.meta.dirname, "fixtures"))).toThrow();
  });
});
