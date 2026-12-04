import {
  createRemoteJWKSet,
  errors,
  jwtVerify,
  type JWTPayload,
  type JWTVerifyGetKey,
} from "jose";

export interface AccessTokenClaims {
  sub: string;
  roles: string[];
  client_id?: string;
  email?: string;
  name?: string;
}

export type JwksKeys = { jwksUrl: string | URL } | { keys: JWTVerifyGetKey };

export type JwksClientOptions = JwksKeys & {
  issuer: string;
  audience: string;
};

export interface JwksClient {
  verify(accessToken: string): Promise<AccessTokenClaims>;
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

export function createJwksClient(options: JwksClientOptions): JwksClient {
  const keys =
    "keys" in options
      ? options.keys
      : createRemoteJWKSet(new URL(options.jwksUrl));
  return {
    async verify(accessToken) {
      const { payload } = await jwtVerify(accessToken, keys, {
        typ: "at+jwt",
        issuer: options.issuer,
        audience: options.audience,
        algorithms: ["EdDSA"],
        requiredClaims: ["exp", "sub"],
      });
      return toClaims(payload);
    },
  };
}
