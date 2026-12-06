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

export type JwksSourceOptions = JwksKeys & {
  issuer: string;
  audience: string;
};

export interface JwksSource {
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

export class JoseJwksSource implements JwksSource {
  private readonly keys: JWTVerifyGetKey;
  private readonly issuer: string;
  private readonly audience: string;

  constructor(options: JwksSourceOptions) {
    this.keys =
      "keys" in options
        ? options.keys
        : createRemoteJWKSet(new URL(options.jwksUrl));
    this.issuer = options.issuer;
    this.audience = options.audience;
  }

  async verify(accessToken: string): Promise<AccessTokenClaims> {
    const { payload } = await jwtVerify(accessToken, this.keys, {
      typ: "at+jwt",
      issuer: this.issuer,
      audience: this.audience,
      algorithms: ["EdDSA"],
      requiredClaims: ["exp", "sub"],
    });
    return toClaims(payload);
  }
}
