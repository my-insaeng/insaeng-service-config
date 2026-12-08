import type { Principal } from "../principal/principal-entity.js";

export interface AuthzRepo<Action extends string = string, Resource = unknown> {
  can(
    principal: Principal,
    action: Action,
    resource: Resource,
  ): Promise<boolean>;
}
