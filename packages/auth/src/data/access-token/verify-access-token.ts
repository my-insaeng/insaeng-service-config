import {
  createRemoteJWKSet,
  errors,
  jwtVerify,
  type JWTPayload,
  type JWTVerifyGetKey,
} from "jose";
import type { Principal } from "../../domain/authorization/authorization-entity.js";

export type { Principal };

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

function toPrincipal(payload: JWTPayload): Principal {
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
  const clientId = optionalString(payload, "client_id");
  const principal: Principal = {
    kind: clientId === sub ? "client" : "user",
    id: sub,
    roles,
  };
  for (const claim of ["email", "name"] as const) {
    const value = optionalString(payload, claim);
    if (value !== undefined) {
      principal[claim] = value;
    }
  }
  return principal;
}

export async function verifyAccessToken(
  token: string,
  options: VerifyAccessTokenOptions,
): Promise<Principal> {
  const keys = "keys" in options ? options.keys : remoteKeySet(options.jwksUrl);
  const { payload } = await jwtVerify(token, keys, {
    typ: "at+jwt",
    issuer: options.issuer,
    audience: options.audience,
    algorithms: ["EdDSA"],
    requiredClaims: ["exp", "sub"],
  });
  return toPrincipal(payload);
}
