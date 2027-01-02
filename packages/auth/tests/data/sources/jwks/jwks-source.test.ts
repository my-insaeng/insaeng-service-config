import { errors, SignJWT } from "jose";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  JoseJwksSource,
  type AccessTokenClaims,
} from "../../../../src/data/sources/jwks/jwks-source.js";
import {
  TestIssuerSource,
  type TestIssuer,
} from "../../../../src/data/sources/jwks/test-issuer-source.js";

let issuer: TestIssuer;

beforeAll(async () => {
  issuer = await TestIssuerSource.create({ app: "notes" });
});

afterAll(async () => {
  await issuer.close();
});

function verify(token: string, authUrl: string | URL = issuer.authUrl) {
  return new JoseJwksSource({ authUrl, app: "notes" }).verify(token);
}

async function expectRefusedClaim(claims: object, claim: string) {
  const token = await issuer.signAccessToken(claims);
  const result = verify(token);

  await expect(result).rejects.toBeInstanceOf(errors.JWTClaimValidationFailed);
  await expect(result).rejects.toMatchObject({ claim });
}

const actor = { service: "billing", roles: ["reader"] };
const act = { sub: "service-account-1" };

describe("JwksSource.verify", () => {
  it("returns the claims of a user's token", async () => {
    const claims = {
      sub: "user-1",
      roles: ["admin"],
      email: "user@insaeng.test",
      name: "User One",
    };

    await expect(verify(await issuer.signAccessToken(claims))).resolves.toEqual(
      claims,
    );
  });

  it("returns the claims of a service's token", async () => {
    const claims = {
      sub: "service-account-1",
      roles: ["reader"],
      service: "billing",
    };

    await expect(verify(await issuer.signAccessToken(claims))).resolves.toEqual(
      claims,
    );
  });

  it("returns the service acting for a user and the ones before it", async () => {
    const claims = {
      sub: "user-1",
      roles: ["admin"],
      actor,
      act: { ...act, act: { sub: "service-account-2" } },
    };

    await expect(verify(await issuer.signAccessToken(claims))).resolves.toEqual(
      claims,
    );
  });

  it("leaves out claims it does not know", async () => {
    const token = await issuer.signAccessToken({
      sub: "user-1",
      roles: ["admin"],
      azp: "notes",
    } as Partial<AccessTokenClaims>);

    await expect(verify(token)).resolves.toEqual({
      sub: "user-1",
      roles: ["admin"],
    });
  });

  it("accepts an auth address as a URL or with a trailing slash", async () => {
    const token = await issuer.signAccessToken({ sub: "user-1" });

    for (const authUrl of [new URL(issuer.authUrl), `${issuer.authUrl}/`]) {
      await expect(verify(token, authUrl)).resolves.toMatchObject({
        sub: "user-1",
      });
    }
  });

  it("rejects a token of another type", async () => {
    const token = await issuer.signAccessToken({}, { typ: "at+jwt" });

    await expect(verify(token)).rejects.toMatchObject({ claim: "typ" });
  });

  it("rejects a token that another app's issuer signed", async () => {
    const token = await issuer.signAccessToken(
      {},
      { issuer: `${issuer.authUrl}/application/o/other/` },
    );

    await expect(verify(token)).rejects.toMatchObject({ claim: "iss" });
  });

  it("rejects a token for another app", async () => {
    const token = await issuer.signAccessToken({}, { audience: "other" });

    await expect(verify(token)).rejects.toMatchObject({ claim: "aud" });
  });

  it("rejects an expired token", async () => {
    const token = await issuer.signAccessToken(
      {},
      { expirationTime: Math.floor(Date.now() / 1000) - 60 },
    );

    await expect(verify(token)).rejects.toBeInstanceOf(errors.JWTExpired);
  });

  it("rejects a token signed with another algorithm", async () => {
    const token = await new SignJWT({ roles: ["admin"] })
      .setProtectedHeader({ alg: "HS256", typ: "JWT" })
      .setSubject("user-1")
      .setIssuer(issuer.issuer)
      .setAudience(issuer.app)
      .setExpirationTime("5m")
      .sign(new Uint8Array(32));

    await expect(verify(token)).rejects.toBeInstanceOf(
      errors.JOSEAlgNotAllowed,
    );
  });

  it("rejects a token signed with an unknown key", async () => {
    const stranger = await TestIssuerSource.create({ app: "notes" });
    const token = await stranger.signAccessToken({}, { issuer: issuer.issuer });
    await stranger.close();

    await expect(verify(token)).rejects.toBeInstanceOf(
      errors.JWKSNoMatchingKey,
    );
  });

  it.each([
    ["an empty subject", { sub: "" }, "sub"],
    ["no roles", { roles: [] }, "roles"],
    ["roles that are not a list", { roles: "admin" }, "roles"],
    ["an empty role", { roles: [""] }, "roles"],
    ["a name that is not a string", { name: 1 }, "name"],
    ["an email that is not a string", { email: 1 }, "email"],
    ["an empty service name", { service: "" }, "service"],
    ["act without actor", { act }, "actor"],
    ["actor without act", { actor }, "act"],
    ["an actor without a name", { act, actor: { roles: ["r"] } }, "actor"],
    ["an actor without roles", { act, actor: { service: "a" } }, "actor"],
    [
      "an actor with empty roles",
      { act, actor: { service: "a", roles: [] } },
      "actor",
    ],
    ["a null actor", { act, actor: null }, "actor"],
    ["an act without a subject", { act: {}, actor }, "act"],
    [
      "a nested act without a subject",
      { act: { ...act, act: {} }, actor },
      "act",
    ],
  ])("rejects a token with %s", async (_case, claims, claim) => {
    await expectRefusedClaim(claims, claim);
  });
});
