import type { UserRepo } from "../domain/user/repo.js";
import { emptyRepo } from "./empty.js";

export const pool: UserRepo = emptyRepo;
