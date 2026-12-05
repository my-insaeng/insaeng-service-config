import { Unauthenticated, type Principal } from "../auth-entity.js";
import type { AuthRepo } from "../auth-repo.js";

export type VerifyAccessToken = (accessToken: string) => Promise<Principal>;

export interface VerifyAccessTokenDeps {
  authRepo: Pick<AuthRepo, "findPrincipal">;
}

export function verifyAccessTokenUseCase({
  authRepo,
}: VerifyAccessTokenDeps): VerifyAccessToken {
  return async (accessToken) => {
    if (accessToken.trim() === "") {
      throw new Unauthenticated();
    }
    const principal = await authRepo.findPrincipal(accessToken);
    if (principal === undefined) {
      throw new Unauthenticated();
    }
    return principal;
  };
}
