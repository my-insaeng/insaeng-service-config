import { Unauthenticated, type Principal } from "../principal-entity.js";
import type { PrincipalRepo } from "../principal-repo.js";

export interface VerifyAccessTokenUseCase {
  execute(accessToken: string): Promise<Principal>;
}

export class VerifyAccessTokenUseCaseImpl implements VerifyAccessTokenUseCase {
  private readonly principalRepo: PrincipalRepo;

  constructor(principalRepo: PrincipalRepo) {
    this.principalRepo = principalRepo;
  }

  async execute(accessToken: string): Promise<Principal> {
    if (accessToken.trim() === "") {
      throw new Unauthenticated();
    }
    const principal = await this.principalRepo.findPrincipal(accessToken);
    if (principal === undefined) {
      throw new Unauthenticated();
    }
    return principal;
  }
}
