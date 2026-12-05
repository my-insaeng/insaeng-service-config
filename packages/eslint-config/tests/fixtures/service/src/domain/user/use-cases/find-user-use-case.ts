import type { UserRepo } from "../user-repo.js";
import type { User } from "../user-entity.js";

export async function findUserUseCase(
  repo: UserRepo,
  id: string,
): Promise<User | undefined> {
  return repo.find(id);
}
