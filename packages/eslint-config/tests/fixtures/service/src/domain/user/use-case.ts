import type { UserRepo } from "./repo.js";
import type { User } from "./entity.js";

export async function findUser(
  repo: UserRepo,
  id: string,
): Promise<User | undefined> {
  return repo.find(id);
}
