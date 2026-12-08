import { CedarAuthzRepo, type AuthResource } from "./data/authz/authz-repo.js";
import { JwksPrincipalRepo } from "./data/principal/principal-repo.js";
import { WasmCedarSource } from "./data/sources/cedar/cedar-source.js";
import {
  JoseJwksSource,
  type JwksSourceOptions,
} from "./data/sources/jwks/jwks-source.js";
import type { AuthzRepo } from "./domain/authz/authz-repo.js";
import type { PrincipalRepo } from "./domain/principal/principal-repo.js";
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

export interface Authz<
  Action extends string = string,
  Resource extends AuthResource = AuthResource,
> {
  authzRepo: AuthzRepo<Action, Resource>;
  assertCan: AssertCanUseCase<Action, Resource>;
}

export function createAuthz<
  Action extends string = string,
  Resource extends AuthResource = AuthResource,
>({ authzDir }: AuthzOptions): Authz<Action, Resource> {
  const cedar = new WasmCedarSource({ dir: authzDir });
  const authzRepo: AuthzRepo<Action, Resource> = new CedarAuthzRepo({ cedar });
  return {
    authzRepo,
    assertCan: new AssertCanUseCaseImpl(authzRepo),
  };
}

export type AuthOptions = JwksSourceOptions & AuthzOptions;

export interface Auth<
  Action extends string = string,
  Resource extends AuthResource = AuthResource,
> extends Authz<Action, Resource> {
  principalRepo: PrincipalRepo;
  verifyAccessToken: VerifyAccessTokenUseCase;
}

export function createAuth<
  Action extends string = string,
  Resource extends AuthResource = AuthResource,
>({ authzDir, ...options }: AuthOptions): Auth<Action, Resource> {
  const jwks = new JoseJwksSource(options);
  const authz = createAuthz<Action, Resource>({ authzDir });
  const principalRepo: PrincipalRepo = new JwksPrincipalRepo({ jwks });
  return {
    ...authz,
    principalRepo,
    verifyAccessToken: new VerifyAccessTokenUseCaseImpl(principalRepo),
  };
}
