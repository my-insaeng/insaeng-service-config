export interface Principal {
  kind: "user" | "client";
  id: string;
  roles: readonly string[];
  email?: string;
  name?: string;
}

export interface Authorizer<Action extends string, Resource> {
  can(
    principal: Principal,
    action: Action,
    resource: Resource,
  ): Promise<boolean>;
}

export class Forbidden<Action extends string = string> extends Error {
  override readonly name = "Forbidden";
  readonly action: Action;

  constructor(action: Action) {
    super(`Forbidden: ${action}`);
    this.action = action;
  }
}

export async function assertCan<Action extends string, Resource>(
  authorizer: Authorizer<Action, Resource>,
  principal: Principal,
  action: Action,
  resource: Resource,
): Promise<void> {
  if (!(await authorizer.can(principal, action, resource))) {
    throw new Forbidden(action);
  }
}
