import { randomUUID } from "node:crypto";
import { errors } from "jose";
import type { Principal } from "../../domain/auth/auth-entity.js";
import type { AuthRepo } from "../../domain/auth/auth-repo.js";
import type {
  CedarEntity,
  CedarEntityUid,
  CedarSource,
} from "../sources/cedar/cedar-source.js";
import type {
  AccessTokenClaims,
  JwksSource,
} from "../sources/jwks/jwks-source.js";

export interface AuthRepoDeps {
  jwks: JwksSource;
  cedar: CedarSource;
}

export interface AuthResource {
  type: string;
  id?: string;
  [attribute: string]: unknown;
}

const rejectedTokenErrors = [
  errors.JWTClaimValidationFailed,
  errors.JWTExpired,
  errors.JWTInvalid,
  errors.JWSInvalid,
  errors.JWSSignatureVerificationFailed,
  errors.JWKSNoMatchingKey,
  errors.JOSEAlgNotAllowed,
  errors.JOSENotSupported,
];

function isRejectedToken(error: unknown): boolean {
  return rejectedTokenErrors.some((rejected) => error instanceof rejected);
}

function toPriorActors(claims: AccessTokenClaims): string[] {
  const priorActors: string[] = [];
  let act = claims.act?.act;
  while (act !== undefined) {
    priorActors.push(act.sub);
    act = act.act;
  }
  return priorActors;
}

function toPrincipal(claims: AccessTokenClaims): Principal {
  const principal: Principal = {
    kind: claims.service === undefined ? "user" : "service",
    id: claims.service ?? claims.sub,
    roles: claims.roles,
    priorActors: toPriorActors(claims),
  };
  if (claims.name !== undefined) {
    principal.name = claims.name;
  }
  if (claims.email !== undefined) {
    principal.email = claims.email;
  }
  if (claims.actor !== undefined) {
    const { service, roles } = claims.actor;
    principal.actor = { name: service, roles };
  }
  return principal;
}

function toEntity(
  uid: CedarEntityUid,
  attrs: Record<string, unknown> = {},
  parents: CedarEntityUid[] = [],
): CedarEntity {
  return { uid, attrs: attrs as CedarEntity["attrs"], parents };
}

export class JwksCedarAuthRepo implements AuthRepo<string, AuthResource> {
  private readonly jwks: JwksSource;
  private readonly cedar: CedarSource;

  constructor({ jwks, cedar }: AuthRepoDeps) {
    this.jwks = jwks;
    this.cedar = cedar;
  }

  async findPrincipal(accessToken: string): Promise<Principal | undefined> {
    try {
      return toPrincipal(await this.jwks.verify(accessToken));
    } catch (error) {
      if (isRejectedToken(error)) {
        return undefined;
      }
      throw error;
    }
  }

  can(
    principal: Principal,
    action: string,
    { type, id = randomUUID(), ...attributes }: AuthResource,
  ): Promise<boolean> {
    const principalUid = {
      type: principal.kind === "service" ? "Client" : "User",
      id: principal.id,
    };
    const roles = principal.roles.map((role) => ({ type: "Role", id: role }));
    const resourceUid = { type, id };
    return Promise.resolve(
      this.cedar.isAuthorized({
        principal: principalUid,
        action: { type: "Action", id: action },
        resource: resourceUid,
        entities: [
          toEntity(principalUid, {}, roles),
          ...roles.map((role) => toEntity(role)),
          toEntity(resourceUid, attributes),
        ],
      }),
    );
  }
}
