import { CedarAuthzRepo, type AuthResource } from "./data/authz/authz-repo.js";
import { JwksPrincipalRepo } from "./data/principal/principal-repo.js";
import { WasmCedarSource } from "./data/sources/cedar/cedar-source.js";
import {
  JoseJwksSource,
  type JwksSourceOptions,
} from "./data/sources/jwks/jwks-source.js";
import type { AuthzRepo } from "./domain/authz/authz-repo.js";
import {
  AssertCanUseCaseImpl,
  type AssertCanUseCase,
} from "./domain/authz/use-cases/assert-can-use-case.js";
import {
  VerifyAccessTokenUseCaseImpl,
  type VerifyAccessTokenUseCase,
} from "./domain/principal/use-cases/verify-access-token-use-case.js";

export type { AuthResource, JwksSourceOptions };
export { AssertCanUseCaseImpl, VerifyAccessTokenUseCaseImpl };

export interface AuthzOptions {
  authzDir: string;
}

export function createAuthz<
  Action extends string = string,
  Resource extends AuthResource = AuthResource,
>({
  authzDir,
}: AuthzOptions): { assertCan: AssertCanUseCase<Action, Resource> } {
  const cedar = new WasmCedarSource({ dir: authzDir });
  const authzRepo: AuthzRepo<Action, Resource> = new CedarAuthzRepo({ cedar });
  return { assertCan: new AssertCanUseCaseImpl(authzRepo) };
}

export function createPrincipal(options: JwksSourceOptions): {
  verifyAccessToken: VerifyAccessTokenUseCase;
} {
  const jwks = new JoseJwksSource(options);
  const principalRepo = new JwksPrincipalRepo({ jwks });
  return { verifyAccessToken: new VerifyAccessTokenUseCaseImpl(principalRepo) };
}
