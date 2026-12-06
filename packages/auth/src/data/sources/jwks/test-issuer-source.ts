import {
  calculateJwkThumbprint,
  createLocalJWKSet,
  exportJWK,
  generateKeyPair,
  SignJWT,
  type CryptoKey,
  type JSONWebKeySet,
  type JWTVerifyGetKey,
} from "jose";
import type { AccessTokenClaims } from "./jwks-source.js";

export interface TestIssuerOptions {
  issuer?: string;
  audience?: string;
}

export interface SignTestTokenOptions {
  typ?: string;
  issuer?: string;
  audience?: string;
  expirationTime?: string | number | Date;
}

export interface TestIssuer {
  issuer: string;
  audience: string;
  jwks: JSONWebKeySet;
  keys: JWTVerifyGetKey;
  signAccessToken(
    claims: Partial<AccessTokenClaims>,
    options?: SignTestTokenOptions,
  ): Promise<string>;
}

export class TestIssuerSource implements TestIssuer {
  readonly issuer: string;
  readonly audience: string;
  readonly jwks: JSONWebKeySet;
  readonly keys: JWTVerifyGetKey;
  private readonly kid: string;
  private readonly privateKey: CryptoKey;

  private constructor(
    issuer: string,
    audience: string,
    jwks: JSONWebKeySet,
    kid: string,
    privateKey: CryptoKey,
  ) {
    this.issuer = issuer;
    this.audience = audience;
    this.jwks = jwks;
    this.keys = createLocalJWKSet(jwks);
    this.kid = kid;
    this.privateKey = privateKey;
  }

  static async create({
    issuer = "https://auth.insaeng.test",
    audience = "insaeng-test-service",
  }: TestIssuerOptions = {}): Promise<TestIssuerSource> {
    const { privateKey, publicKey } = await generateKeyPair("EdDSA", {
      crv: "Ed25519",
    });
    const jwk = await exportJWK(publicKey);
    const kid = await calculateJwkThumbprint(jwk);
    const jwks: JSONWebKeySet = {
      keys: [{ ...jwk, kid, alg: "EdDSA", use: "sig" }],
    };
    return new TestIssuerSource(issuer, audience, jwks, kid, privateKey);
  }

  async signAccessToken(
    claims: Partial<AccessTokenClaims>,
    options: SignTestTokenOptions = {},
  ): Promise<string> {
    const { sub = "test-user", roles = [], ...rest } = claims;
    return new SignJWT({ roles, ...rest })
      .setProtectedHeader({
        alg: "EdDSA",
        typ: options.typ ?? "at+jwt",
        kid: this.kid,
      })
      .setSubject(sub)
      .setIssuer(options.issuer ?? this.issuer)
      .setAudience(options.audience ?? this.audience)
      .setIssuedAt()
      .setExpirationTime(options.expirationTime ?? "5m")
      .sign(this.privateKey);
  }
}
