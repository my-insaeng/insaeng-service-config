import type { UserRepo } from "../../../domain/user/user-repo.js";

export const memorySource: UserRepo = {
  find: () => Promise.resolve(undefined),
};
