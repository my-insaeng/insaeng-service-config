import type { AuthzRepo } from "./authz-repo.js";
import type { PrincipalRepo } from "./principal-repo.js";

export interface AuthRepo<Action extends string = string, Resource = unknown>
  extends PrincipalRepo, AuthzRepo<Action, Resource> {}
