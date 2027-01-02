import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  TestIssuerSource,
  type TestIssuer,
} from "../src/data/sources/jwks/test-issuer-source.js";
import { createAuthData, createAuthDomain } from "../src/dependencies.js";
import {
  Forbidden,
  Unauthenticated,
  type Principal,
} from "../src/domain/auth/auth-entity.js";

let issuer: TestIssuer;

beforeAll(async () => {
  issuer = await TestIssuerSource.create();
});

afterAll(async () => {
  await issuer.close();
});

function authData(authzDir = join(import.meta.dirname, "fixtures/authz")) {
  return createAuthData({
    authUrl: issuer.authUrl,
    app: issuer.app,
    authzDir,
  });
}

const note = {
  type: "Note",
  id: "note-1",
  owner: { type: "User", id: "owner" },
};

describe("createAuthData", () => {
  it("returns a repo that verifies tokens and checks the service's policies", async () => {
    const { authRepo } = authData();
    const principal = await authRepo.findPrincipal(
      await issuer.signAccessToken({
        sub: "user-1",
        roles: ["viewer"],
      }),
    );

    expect(principal).toEqual({
      kind: "user",
      id: "user-1",
      roles: ["viewer"],
      priorActors: [],
    });
    await expect(
      authRepo.can(
        { kind: "user", id: "user-1", roles: ["viewer"], priorActors: [] },
        "notes:read",
        note,
      ),
    ).resolves.toBe(true);
  });

  it("throws when the policy folder cannot be loaded", () => {
    expect(() => authData(join(import.meta.dirname, "fixtures"))).toThrow();
  });
});

describe("createAuthDomain", () => {
  it("checks a verified caller against the service's policies", async () => {
    const { verifyAccessToken, assertCan } = createAuthDomain(authData());
    const principal = await verifyAccessToken.execute(
      await issuer.signAccessToken({
        sub: "user-1",
        roles: ["viewer"],
      }),
    );

    await expect(
      assertCan.execute({ principal, action: "notes:read", resource: note }),
    ).resolves.toBeUndefined();
    await expect(
      assertCan.execute({ principal, action: "notes:write", resource: note }),
    ).rejects.toBeInstanceOf(Forbidden);
  });

  it("builds the use cases on any auth repo", async () => {
    const { verifyAccessToken, assertCan } = createAuthDomain({
      authRepo: {
        findPrincipal: () => Promise.resolve(undefined),
        can: () => Promise.resolve(false),
      },
    });
    const principal: Principal = {
      kind: "user",
      id: "user-1",
      roles: [],
      priorActors: [],
    };

    await expect(verifyAccessToken.execute("token")).rejects.toBeInstanceOf(
      Unauthenticated,
    );
    await expect(
      assertCan.execute({ principal, action: "notes:read", resource: note }),
    ).rejects.toBeInstanceOf(Forbidden);
  });
});
