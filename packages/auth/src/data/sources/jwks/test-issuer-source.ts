import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import {
  calculateJwkThumbprint,
  exportJWK,
  generateKeyPair,
  SignJWT,
  type CryptoKey,
} from "jose";
import type { AccessTokenClaims } from "./jwks-source.js";

export interface TestIssuerOptions {
  app?: string;
}

export interface SignTestTokenOptions {
  typ?: string;
  issuer?: string;
  audience?: string;
  expirationTime?: string | number | Date;
}

export interface TestIssuer {
  authUrl: string;
  app: string;
  issuer: string;
  signAccessToken(
    claims?: Partial<AccessTokenClaims>,
    options?: SignTestTokenOptions,
  ): Promise<string>;
  close(): Promise<void>;
}

export class TestIssuerSource implements TestIssuer {
  readonly authUrl: string;
  readonly app: string;
  readonly issuer: string;
  private readonly server: Server;
  private readonly kid: string;
  private readonly privateKey: CryptoKey;

  private constructor(
    app: string,
    server: Server,
    kid: string,
    privateKey: CryptoKey,
  ) {
    const { port } = server.address() as AddressInfo;
    this.authUrl = `http://127.0.0.1:${String(port)}`;
    this.app = app;
    this.issuer = `${this.authUrl}/application/o/${app}/`;
    this.server = server;
    this.kid = kid;
    this.privateKey = privateKey;
  }

  static async create({
    app = "test-app",
  }: TestIssuerOptions = {}): Promise<TestIssuerSource> {
    const { privateKey, publicKey } = await generateKeyPair("EdDSA", {
      crv: "Ed25519",
    });
    const jwk = await exportJWK(publicKey);
    const kid = await calculateJwkThumbprint(jwk);
    const jwks = JSON.stringify({
      keys: [{ ...jwk, kid, alg: "EdDSA", use: "sig" }],
    });
    const server = createServer((request, response) => {
      if (request.url !== `/application/o/${app}/jwks/`) {
        response.statusCode = 404;
        response.end();
        return;
      }
      response.setHeader("content-type", "application/json");
      response.end(jwks);
    });
    await new Promise<void>((resolve, reject) => {
      server.once("error", reject);
      server.listen(0, "127.0.0.1", resolve);
    });
    server.unref();
    return new TestIssuerSource(app, server, kid, privateKey);
  }

  async signAccessToken(
    claims: Partial<AccessTokenClaims> = {},
    options: SignTestTokenOptions = {},
  ): Promise<string> {
    const { sub = "test-user", roles = ["member"], ...rest } = claims;
    return new SignJWT({ roles, ...rest })
      .setProtectedHeader({
        alg: "EdDSA",
        typ: options.typ ?? "JWT",
        kid: this.kid,
      })
      .setSubject(sub)
      .setIssuer(options.issuer ?? this.issuer)
      .setAudience(options.audience ?? this.app)
      .setIssuedAt()
      .setExpirationTime(options.expirationTime ?? "5m")
      .sign(this.privateKey);
  }

  async close(): Promise<void> {
    await new Promise<void>((resolve, reject) => {
      this.server.close((error) => {
        if (error === undefined) {
          resolve();
        } else {
          reject(error);
        }
      });
      this.server.closeAllConnections();
    });
  }
}
