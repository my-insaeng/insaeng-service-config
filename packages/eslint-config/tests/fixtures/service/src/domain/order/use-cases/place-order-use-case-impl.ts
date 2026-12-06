import type { findUserUseCase } from "../../user/use-cases/find-user-use-case.js";
import type { User } from "../../user/user-entity.js";
import type { UserRepo } from "../../user/user-repo.js";

export class PlaceOrderUseCaseImpl {
  readonly #userRepo: UserRepo;
  readonly #findUser: typeof findUserUseCase;

  constructor(userRepo: UserRepo, findUser: typeof findUserUseCase) {
    this.#userRepo = userRepo;
    this.#findUser = findUser;
  }

  async execute(id: string): Promise<User | undefined> {
    return this.#findUser(this.#userRepo, id);
  }
}
