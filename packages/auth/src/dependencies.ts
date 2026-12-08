import { JwksCedarAuthRepo, type AuthResource } from "./data/auth/auth-repo.js";
import { WasmCedarSource } from "./data/sources/cedar/cedar-source.js";
import {
  JoseJwksSource,
  type JwksSourceOptions,
} from "./data/sources/jwks/jwks-source.js";
import type { AuthRepo } from "./domain/auth/auth-repo.js";
import {
  AssertCanUseCaseImpl,
  type AssertCanUseCase,
} from "./domain/auth/use-cases/assert-can-use-case.js";
import {
  VerifyAccessTokenUseCaseImpl,
  type VerifyAccessTokenUseCase,
} from "./domain/auth/use-cases/verify-access-token-use-case.js";

export type { AuthResource, JwksSourceOptions };
export { AssertCanUseCaseImpl, VerifyAccessTokenUseCaseImpl };

export type AuthOptions = JwksSourceOptions & { authzDir: string };

export interface Auth {
  authRepo: AuthRepo<string, AuthResource>;
  verifyAccessToken: VerifyAccessTokenUseCase;
  assertCan: AssertCanUseCase<string, AuthResource>;
}

export function createAuth({ authzDir, ...options }: AuthOptions): Auth {
  const jwks = new JoseJwksSource(options);
  const cedar = new WasmCedarSource({ dir: authzDir });
  const authRepo = new JwksCedarAuthRepo({ jwks, cedar });
  return {
    authRepo,
    verifyAccessToken: new VerifyAccessTokenUseCaseImpl(authRepo),
    assertCan: new AssertCanUseCaseImpl(authRepo),
  };
}
