import { randomUUID } from "node:crypto";
import type { Principal } from "../../domain/principal/principal-entity.js";
import type { AuthzRepo } from "../../domain/authz/authz-repo.js";
import type {
  CedarEntity,
  CedarEntityUid,
  CedarSource,
} from "../sources/cedar/cedar-source.js";

export interface AuthzRepoDeps {
  cedar: CedarSource;
}

export interface AuthResource {
  type: string;
  id?: string;
  [attribute: string]: unknown;
}

function toEntity(
  uid: CedarEntityUid,
  attrs: Record<string, unknown> = {},
  parents: CedarEntityUid[] = [],
): CedarEntity {
  return { uid, attrs: attrs as CedarEntity["attrs"], parents };
}

export class CedarAuthzRepo implements AuthzRepo<string, AuthResource> {
  private readonly cedar: CedarSource;

  constructor({ cedar }: AuthzRepoDeps) {
    this.cedar = cedar;
  }

  can(
    principal: Principal,
    action: string,
    { type, id = randomUUID(), ...attributes }: AuthResource,
  ): Promise<boolean> {
    const principalUid = {
      type: principal.kind === "client" ? "Client" : "User",
      id: principal.id,
    };
    const roles = principal.roles.map((role) => ({ type: "Role", id: role }));
    const resourceUid = { type, id };
    return Promise.resolve(
      this.cedar.isAuthorized({
        principal: principalUid,
        action: { type: "Action", id: action },
        resource: resourceUid,
        entities: [
          toEntity(principalUid, {}, roles),
          ...roles.map((role) => toEntity(role)),
          toEntity(resourceUid, attributes),
        ],
      }),
    );
  }
}
