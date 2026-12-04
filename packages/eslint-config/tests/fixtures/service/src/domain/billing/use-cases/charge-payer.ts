import type { User } from "../../user/user-entity.js";
import { findUser } from "../../user/use-cases/find-user.js";

export type Payer = User;
export { findUser };
