import { createAuthRepo } from "./data/auth/auth-repo.js";
import {
  createJwksSource,
  type JwksSourceOptions,
} from "./data/sources/jwks/jwks-source.js";
import type { AuthRepo } from "./domain/auth/auth-repo.js";
import {
  verifyAccessTokenUseCase,
  type VerifyAccessToken,
} from "./domain/auth/use-cases/verify-access-token-use-case.js";

export type { JwksSourceOptions };
export { assertCanUseCase } from "./domain/auth/use-cases/assert-can-use-case.js";
export { verifyAccessTokenUseCase };

export interface Auth {
  authRepo: Pick<AuthRepo, "findPrincipal">;
  verifyAccessToken: VerifyAccessToken;
}

export function createAuth(options: JwksSourceOptions): Auth {
  const jwks = createJwksSource(options);
  const authRepo = createAuthRepo({ jwks });
  return {
    authRepo,
    verifyAccessToken: verifyAccessTokenUseCase({ authRepo }),
  };
}
