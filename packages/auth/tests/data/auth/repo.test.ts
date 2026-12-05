import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { errors } from "jose";
import { beforeAll, describe, expect, it } from "vitest";
import { createAuthRepo } from "../../../src/data/auth/repo.js";
import { createJwksClient } from "../../../src/data/sources/jwks/client.js";
import {
  createTestIssuer,
  type TestIssuer,
} from "../../../src/data/sources/jwks/test-issuer.js";

let issuer: TestIssuer;

beforeAll(async () => {
  issuer = await createTestIssuer();
});

function authRepo() {
  return createAuthRepo({
    jwks: createJwksClient({
      keys: issuer.keys,
      issuer: issuer.issuer,
      audience: issuer.audience,
    }),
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

  it("returns undefined for a token the JWKS client rejects", async () => {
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
    const repo = createAuthRepo({
      jwks: createJwksClient({
        jwksUrl: `http://127.0.0.1:${String(port)}/.well-known/jwks.json`,
        issuer: issuer.issuer,
        audience: issuer.audience,
      }),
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
