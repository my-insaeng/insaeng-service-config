import type { UserRepo } from "../../domain/user/user-repo.js";
import { memorySource } from "../sources/memory/memory-source.js";

export const userRepo: UserRepo = memorySource;
