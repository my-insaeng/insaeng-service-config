import { Unauthenticated, type Principal } from "../auth-entity.js";
import type { AuthRepo } from "../auth-repo.js";

export interface VerifyAccessTokenUseCase {
  execute(accessToken: string): Promise<Principal>;
}

export class VerifyAccessTokenUseCaseImpl implements VerifyAccessTokenUseCase {
  private readonly authRepo: Pick<AuthRepo, "findPrincipal">;

  constructor(authRepo: Pick<AuthRepo, "findPrincipal">) {
    this.authRepo = authRepo;
  }

  async execute(accessToken: string): Promise<Principal> {
    if (accessToken.trim() === "") {
      throw new Unauthenticated();
    }
    const principal = await this.authRepo.findPrincipal(accessToken);
    if (principal === undefined) {
      throw new Unauthenticated();
    }
    return principal;
  }
}
