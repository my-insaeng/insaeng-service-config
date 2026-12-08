import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { errors } from "jose";
import { beforeAll, describe, expect, it } from "vitest";
import { JwksPrincipalRepo } from "../../../src/data/principal/principal-repo.js";
import { JoseJwksSource } from "../../../src/data/sources/jwks/jwks-source.js";
import {
  TestIssuerSource,
  type TestIssuer,
} from "../../../src/data/sources/jwks/test-issuer-source.js";

let issuer: TestIssuer;

beforeAll(async () => {
  issuer = await TestIssuerSource.create();
});

function principalRepo() {
  return new JwksPrincipalRepo({
    jwks: new JoseJwksSource({
      keys: issuer.keys,
      issuer: issuer.issuer,
      audience: issuer.audience,
    }),
  });
}

describe("JwksPrincipalRepo.findPrincipal", () => {
  it("returns a user principal for a user's token", async () => {
    const token = await issuer.signAccessToken({
      sub: "user-1",
      roles: ["admin"],
      client_id: "web",
      email: "user@insaeng.test",
      name: "User One",
    });

    await expect(principalRepo().findPrincipal(token)).resolves.toEqual({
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

    await expect(principalRepo().findPrincipal(token)).resolves.toEqual({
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

    await expect(
      principalRepo().findPrincipal(expired),
    ).resolves.toBeUndefined();
    await expect(
      principalRepo().findPrincipal("not-a-token"),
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
    const repo = new JwksPrincipalRepo({
      jwks: new JoseJwksSource({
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
