import {
  createRemoteJWKSet,
  errors,
  jwtVerify,
  type JWTPayload,
  type JWTVerifyGetKey,
} from "jose";
import type { Principal } from "./domain.js";

export interface AccessTokenClaims {
  sub: string;
  roles: string[];
  client_id?: string;
  email?: string;
  name?: string;
}

export type AccessTokenKeys =
  { jwksUrl: string | URL } | { keys: JWTVerifyGetKey };

export type VerifyAccessTokenOptions = AccessTokenKeys & {
  issuer: string;
  audience: string;
};

const remoteKeySets = new Map<string, JWTVerifyGetKey>();

function remoteKeySet(jwksUrl: string | URL): JWTVerifyGetKey {
  const href = new URL(jwksUrl).href;
  let keySet = remoteKeySets.get(href);
  if (keySet === undefined) {
    keySet = createRemoteJWKSet(new URL(href));
    remoteKeySets.set(href, keySet);
  }
  return keySet;
}

function invalidClaim(
  payload: JWTPayload,
  claim: string,
  message: string,
): never {
  throw new errors.JWTClaimValidationFailed(message, payload, claim, "invalid");
}

function optionalString(
  payload: JWTPayload,
  claim: string,
): string | undefined {
  const value = payload[claim];
  if (value !== undefined && typeof value !== "string") {
    invalidClaim(payload, claim, `"${claim}" claim must be a string`);
  }
  return value;
}

function toClaims(payload: JWTPayload): AccessTokenClaims {
  const { sub, roles } = payload;
  if (typeof sub !== "string" || sub === "") {
    invalidClaim(payload, "sub", '"sub" claim must be a non-empty string');
  }
  if (
    !Array.isArray(roles) ||
    !roles.every((role) => typeof role === "string")
  ) {
    invalidClaim(payload, "roles", '"roles" claim must be an array of strings');
  }
  const claims: AccessTokenClaims = { sub, roles };
  for (const claim of ["client_id", "email", "name"] as const) {
    const value = optionalString(payload, claim);
    if (value !== undefined) {
      claims[claim] = value;
    }
  }
  return claims;
}

export async function verifyAccessToken(
  token: string,
  options: VerifyAccessTokenOptions,
): Promise<AccessTokenClaims> {
  const keys = "keys" in options ? options.keys : remoteKeySet(options.jwksUrl);
  const { payload } = await jwtVerify(token, keys, {
    typ: "at+jwt",
    issuer: options.issuer,
    audience: options.audience,
    algorithms: ["EdDSA"],
    requiredClaims: ["exp", "sub"],
  });
  return toClaims(payload);
}

export function toPrincipal(claims: AccessTokenClaims): Principal {
  const principal: Principal = {
    kind: claims.client_id === claims.sub ? "client" : "user",
    id: claims.sub,
    roles: claims.roles,
  };
  if (claims.email !== undefined) {
    principal.email = claims.email;
  }
  if (claims.name !== undefined) {
    principal.name = claims.name;
  }
  return principal;
}
