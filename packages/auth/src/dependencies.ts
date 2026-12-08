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

export type AuthDataOptions = JwksSourceOptions & { authzDir: string };

export interface AuthData {
  authRepo: AuthRepo<string, AuthResource>;
}

export interface AuthDomain {
  verifyAccessToken: VerifyAccessTokenUseCase;
  assertCan: AssertCanUseCase<string, AuthResource>;
}

export function createAuthData({
  authzDir,
  ...options
}: AuthDataOptions): AuthData {
  const jwks = new JoseJwksSource(options);
  const cedar = new WasmCedarSource({ dir: authzDir });
  return { authRepo: new JwksCedarAuthRepo({ jwks, cedar }) };
}

export function createAuthDomain({ authRepo }: AuthData): AuthDomain {
  return {
    verifyAccessToken: new VerifyAccessTokenUseCaseImpl(authRepo),
    assertCan: new AssertCanUseCaseImpl(authRepo),
  };
}
