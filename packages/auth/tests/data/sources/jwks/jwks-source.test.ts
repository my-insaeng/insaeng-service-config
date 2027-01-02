import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { decodeProtectedHeader, errors } from "jose";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { JoseJwksSource } from "../../../../src/data/sources/jwks/jwks-source.js";
import {
  TestIssuerSource,
  type TestIssuer,
} from "../../../../src/data/sources/jwks/test-issuer-source.js";

let issuer: TestIssuer;

beforeAll(async () => {
  issuer = await TestIssuerSource.create();
});

function verify(token: string) {
  return new JoseJwksSource({
    keys: issuer.keys,
    issuer: issuer.issuer,
    audience: issuer.audience,
  }).verify(token);
}

describe("JwksSource.verify", () => {
  it("returns the claims of a valid token", async () => {
    const token = await issuer.signAccessToken({
      sub: "user-1",
      roles: ["admin"],
      client_id: "web",
      email: "user@insaeng.test",
      name: "User One",
    });

    await expect(verify(token)).resolves.toEqual({
      sub: "user-1",
      roles: ["admin"],
      client_id: "web",
      email: "user@insaeng.test",
      name: "User One",
    });
  });

  it("leaves out optional claims the token does not carry", async () => {
    const token = await issuer.signAccessToken({ sub: "user-2", roles: [] });

    await expect(verify(token)).resolves.toEqual({ sub: "user-2", roles: [] });
  });

  it("accepts a JWT-typed token and ignores its extra claims", async () => {
    const claims = {
      sub: "service-1",
      roles: ["reader"],
      client_id: "service-1",
      azp: "service-1",
      scope: "openid roles",
    };
    const token = await issuer.signAccessToken(claims, { typ: "JWT" });

    await expect(verify(token)).resolves.toEqual({
      sub: "service-1",
      roles: ["reader"],
      client_id: "service-1",
    });
  });

  it("signs JWT-typed test tokens by default", async () => {
    const token = await issuer.signAccessToken({});

    expect(decodeProtectedHeader(token).typ).toBe("JWT");
  });

  it("rejects a token of another type", async () => {
    const token = await issuer.signAccessToken({}, { typ: "at+jwt" });

    await expect(verify(token)).rejects.toBeInstanceOf(
      errors.JWTClaimValidationFailed,
    );
  });

  it("rejects a token from another issuer", async () => {
    const token = await issuer.signAccessToken(
      {},
      { issuer: "https://evil.test" },
    );

    await expect(verify(token)).rejects.toBeInstanceOf(
      errors.JWTClaimValidationFailed,
    );
  });

  it("rejects a token for another audience", async () => {
    const token = await issuer.signAccessToken(
      {},
      { audience: "other-service" },
    );

    await expect(verify(token)).rejects.toBeInstanceOf(
      errors.JWTClaimValidationFailed,
    );
  });

  it("rejects an expired token", async () => {
    const token = await issuer.signAccessToken(
      {},
      { expirationTime: Math.floor(Date.now() / 1000) - 60 },
    );

    await expect(verify(token)).rejects.toBeInstanceOf(errors.JWTExpired);
  });

  it("rejects a token signed with an unknown key", async () => {
    const stranger = await TestIssuerSource.create();
    const token = await stranger.signAccessToken({});

    await expect(verify(token)).rejects.toBeInstanceOf(
      errors.JWKSNoMatchingKey,
    );
  });

  it("rejects a token whose roles are not a list of strings", async () => {
    const token = await issuer.signAccessToken({
      roles: "admin" as unknown as string[],
    });

    await expect(verify(token)).rejects.toBeInstanceOf(
      errors.JWTClaimValidationFailed,
    );
  });
});

describe("JwksSource with a JWKS URL", () => {
  let server: Server;
  let jwksUrl: string;

  beforeAll(async () => {
    server = createServer((_request, response) => {
      response.setHeader("content-type", "application/json");
      response.end(JSON.stringify(issuer.jwks));
    });
    await new Promise<void>((resolve) =>
      server.listen(0, "127.0.0.1", resolve),
    );
    const { port } = server.address() as AddressInfo;
    jwksUrl = `http://127.0.0.1:${String(port)}/.well-known/jwks.json`;
  });

  afterAll(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  it("fetches the keys and verifies the token", async () => {
    const token = await issuer.signAccessToken({
      sub: "user-3",
      roles: ["member"],
    });

    await expect(
      new JoseJwksSource({
        jwksUrl,
        issuer: issuer.issuer,
        audience: issuer.audience,
      }).verify(token),
    ).resolves.toEqual({ sub: "user-3", roles: ["member"] });
  });
});
