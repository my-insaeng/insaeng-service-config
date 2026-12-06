import { createAuthRepo, type AuthResource } from "./data/auth/auth-repo.js";
import { createCedarSource } from "./data/sources/cedar/cedar-source.js";
import {
  JoseJwksSource,
  type JwksSourceOptions,
} from "./data/sources/jwks/jwks-source.js";
import type { AuthRepo } from "./domain/auth/auth-repo.js";
import {
  assertCanUseCase,
  type AssertCan,
} from "./domain/auth/use-cases/assert-can-use-case.js";
import {
  verifyAccessTokenUseCase,
  type VerifyAccessToken,
} from "./domain/auth/use-cases/verify-access-token-use-case.js";

export type { AuthResource, JwksSourceOptions };
export { assertCanUseCase, verifyAccessTokenUseCase };

export type AuthOptions = JwksSourceOptions & { authzDir: string };

export interface Auth {
  authRepo: AuthRepo<string, AuthResource>;
  verifyAccessToken: VerifyAccessToken;
  assertCan: AssertCan<string, AuthResource>;
}

export function createAuth({ authzDir, ...options }: AuthOptions): Auth {
  const jwks = new JoseJwksSource(options);
  const cedar = createCedarSource({ dir: authzDir });
  const authRepo = createAuthRepo({ jwks, cedar });
  return {
    authRepo,
    verifyAccessToken: verifyAccessTokenUseCase({ authRepo }),
    assertCan: assertCanUseCase({ authRepo }),
  };
}
