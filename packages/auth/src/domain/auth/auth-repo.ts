import type { Principal } from "./auth-entity.js";

export interface AuthRepo<Action extends string = string, Resource = unknown> {
  findPrincipal(accessToken: string): Promise<Principal | undefined>;
  can(
    principal: Principal,
    action: Action,
    resource: Resource,
  ): Promise<boolean>;
}
