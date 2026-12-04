import type { User } from "./entity.js";

export interface UserRepo {
  find(id: string): Promise<User | undefined>;
}
