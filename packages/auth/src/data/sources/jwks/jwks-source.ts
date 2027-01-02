import {
  createRemoteJWKSet,
  errors,
  jwtVerify,
  type JWTPayload,
  type JWTVerifyGetKey,
} from "jose";

export interface ActorClaim {
  service: string;
  roles: string[];
}

export interface ActClaim {
  sub: string;
  act?: ActClaim;
}

export interface AccessTokenClaims {
  sub: string;
  roles: string[];
  name?: string;
  email?: string;
  service?: string;
  actor?: ActorClaim;
  act?: ActClaim;
}

export interface JwksSourceOptions {
  authUrl: string | URL;
  app: string;
}

export interface JwksSource {
  verify(accessToken: string): Promise<AccessTokenClaims>;
}

function invalidClaim(
  payload: JWTPayload,
  claim: string,
  message: string,
): never {
  throw new errors.JWTClaimValidationFailed(
    `"${claim}" claim ${message}`,
    payload,
    claim,
    "invalid",
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value !== "";
}

function isRoles(value: unknown): value is string[] {
  return (
    Array.isArray(value) && value.length > 0 && value.every(isNonEmptyString)
  );
}

function isActor(value: unknown): value is ActorClaim {
  return (
    isRecord(value) && isNonEmptyString(value.service) && isRoles(value.roles)
  );
}

function isAct(value: unknown): value is ActClaim {
  return (
    isRecord(value) &&
    isNonEmptyString(value.sub) &&
    (value.act === undefined || isAct(value.act))
  );
}

function toClaims(payload: JWTPayload): AccessTokenClaims {
  const { sub, roles, service, actor, act } = payload;
  if (!isNonEmptyString(sub)) {
    invalidClaim(payload, "sub", "must be a non-empty string");
  }
  if (!isRoles(roles)) {
    invalidClaim(payload, "roles", "must be a non-empty array of strings");
  }
  const claims: AccessTokenClaims = { sub, roles };
  for (const claim of ["name", "email"] as const) {
    const value = payload[claim];
    if (value === undefined) {
      continue;
    }
    if (typeof value !== "string") {
      invalidClaim(payload, claim, "must be a string");
    }
    claims[claim] = value;
  }
  if (service !== undefined) {
    if (!isNonEmptyString(service)) {
      invalidClaim(payload, "service", "must be a non-empty string");
    }
    claims.service = service;
  }
  if (actor !== undefined || act !== undefined) {
    if (!isActor(actor)) {
      invalidClaim(payload, "actor", "must name the acting service and roles");
    }
    if (!isAct(act)) {
      invalidClaim(payload, "act", 'must have a "sub" at every level');
    }
    claims.actor = actor;
    claims.act = act;
  }
  return claims;
}

export class JoseJwksSource implements JwksSource {
  private readonly keys: JWTVerifyGetKey;
  private readonly issuer: string;
  private readonly audience: string;

  constructor({ authUrl, app }: JwksSourceOptions) {
    this.issuer = `${String(authUrl).replace(/\/+$/, "")}/application/o/${app}/`;
    this.audience = app;
    this.keys = createRemoteJWKSet(new URL(`${this.issuer}jwks/`));
  }

  async verify(accessToken: string): Promise<AccessTokenClaims> {
    const { payload } = await jwtVerify(accessToken, this.keys, {
      typ: "JWT",
      issuer: this.issuer,
      audience: this.audience,
      algorithms: ["EdDSA"],
      requiredClaims: ["exp", "sub"],
    });
    return toClaims(payload);
  }
}
