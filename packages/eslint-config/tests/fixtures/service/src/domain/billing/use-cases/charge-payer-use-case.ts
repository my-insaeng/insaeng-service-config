import type { User } from "../../user/user-entity.js";
import { findUserUseCase } from "../../user/use-cases/find-user-use-case.js";

export type Payer = User;
export { findUserUseCase };
