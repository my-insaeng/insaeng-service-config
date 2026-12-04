import type { User } from "./user-entity.js";

export interface UserRepo {
  find(id: string): Promise<User | undefined>;
}
