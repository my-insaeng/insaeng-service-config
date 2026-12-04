import type { User } from "../user/entity.js";
import { findUser } from "../user/use-case.js";

export type Payer = User;
export { findUser };
