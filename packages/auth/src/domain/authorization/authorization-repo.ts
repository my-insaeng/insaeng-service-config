import type { Principal } from "./authorization-entity.js";

export interface Authorizer<Action extends string, Resource> {
  can(
    principal: Principal,
    action: Action,
    resource: Resource,
  ): Promise<boolean>;
}
