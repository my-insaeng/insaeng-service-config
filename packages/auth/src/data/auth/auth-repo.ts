import { errors } from "jose";
import type { Principal } from "../../domain/auth/auth-entity.js";
import type { AuthRepo } from "../../domain/auth/auth-repo.js";
import type {
  AccessTokenClaims,
  JwksSource,
} from "../sources/jwks/jwks-source.js";

export interface AuthRepoDeps {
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

export function createAuthRepo({
  jwks,
}: AuthRepoDeps): Pick<AuthRepo, "findPrincipal"> {
  return {
    async findPrincipal(accessToken) {
      try {
        return toPrincipal(await jwks.verify(accessToken));
      } catch (error) {
        if (isRejectedToken(error)) {
          return undefined;
        }
        throw error;
      }
    },
  };
}
