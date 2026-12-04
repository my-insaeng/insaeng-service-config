import {
  calculateJwkThumbprint,
  createLocalJWKSet,
  exportJWK,
  generateKeyPair,
  SignJWT,
  type JSONWebKeySet,
  type JWTVerifyGetKey,
} from "jose";
import type { AccessTokenClaims } from "./verify-access-token.js";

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

export async function createTestIssuer({
  issuer = "https://auth.insaeng.test",
  audience = "insaeng-test-service",
}: TestIssuerOptions = {}): Promise<TestIssuer> {
  const { privateKey, publicKey } = await generateKeyPair("EdDSA", {
    crv: "Ed25519",
  });
  const jwk = await exportJWK(publicKey);
  const kid = await calculateJwkThumbprint(jwk);
  const jwks: JSONWebKeySet = {
    keys: [{ ...jwk, kid, alg: "EdDSA", use: "sig" }],
  };

  return {
    issuer,
    audience,
    jwks,
    keys: createLocalJWKSet(jwks),
    async signAccessToken(claims, options = {}) {
      const { sub = "test-user", roles = [], ...rest } = claims;
      return new SignJWT({ roles, ...rest })
        .setProtectedHeader({ alg: "EdDSA", typ: options.typ ?? "at+jwt", kid })
        .setSubject(sub)
        .setIssuer(options.issuer ?? issuer)
        .setAudience(options.audience ?? audience)
        .setIssuedAt()
        .setExpirationTime(options.expirationTime ?? "5m")
        .sign(privateKey);
    },
  };
}
