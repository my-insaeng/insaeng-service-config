import { errors } from "jose";
import type { Principal } from "../../domain/principal/principal-entity.js";
import type { PrincipalRepo } from "../../domain/principal/principal-repo.js";
import type {
  AccessTokenClaims,
  JwksSource,
} from "../sources/jwks/jwks-source.js";

export interface PrincipalRepoDeps {
  jwks: JwksSource;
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

function toPrincipal(claims: AccessTokenClaims): Principal {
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

export class JwksPrincipalRepo implements PrincipalRepo {
  private readonly jwks: JwksSource;

  constructor({ jwks }: PrincipalRepoDeps) {
    this.jwks = jwks;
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
}
