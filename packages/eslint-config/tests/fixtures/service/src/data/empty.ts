import type { UserRepo } from "../domain/user/repo.js";

export const emptyRepo: UserRepo = {
  find: () => Promise.resolve(undefined),
};
