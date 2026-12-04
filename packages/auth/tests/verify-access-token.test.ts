import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { errors } from "jose";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  createTestIssuer,
  type TestIssuer,
} from "../src/data/access-token/test-issuer.js";
import { verifyAccessToken } from "../src/data/access-token/verify-access-token.js";

let issuer: TestIssuer;

beforeAll(async () => {
  issuer = await createTestIssuer();
});

function verify(token: string) {
  return verifyAccessToken(token, {
    keys: issuer.keys,
    issuer: issuer.issuer,
    audience: issuer.audience,
  });
}

describe("verifyAccessToken", () => {
  it("returns the user principal of a valid token", async () => {
    const token = await issuer.signAccessToken({
      sub: "user-1",
      roles: ["admin"],
      client_id: "web",
      email: "user@insaeng.test",
      name: "User One",
    });

    await expect(verify(token)).resolves.toEqual({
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

    await expect(verify(token)).resolves.toEqual({
      kind: "client",
      id: "billing",
      roles: ["service"],
    });
  });

  it("leaves out optional claims the token does not carry", async () => {
    const token = await issuer.signAccessToken({ sub: "user-2", roles: [] });

    await expect(verify(token)).resolves.toEqual({
      kind: "user",
      id: "user-2",
      roles: [],
    });
  });

  it("rejects a token that is not an access token", async () => {
    const token = await issuer.signAccessToken({}, { typ: "JWT" });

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
    const stranger = await createTestIssuer();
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

describe("verifyAccessToken with a JWKS URL", () => {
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
      verifyAccessToken(token, {
        jwksUrl,
        issuer: issuer.issuer,
        audience: issuer.audience,
      }),
    ).resolves.toEqual({ kind: "user", id: "user-3", roles: ["member"] });
  });
});
