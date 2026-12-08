import { Forbidden, type Principal } from "../authz-entity.js";
import type { AuthzRepo } from "../authz-repo.js";

export interface AssertCanInput<Action extends string, Resource> {
  principal: Principal;
  action: Action;
  resource: Resource;
}

export interface AssertCanUseCase<Action extends string, Resource> {
  execute(input: AssertCanInput<Action, Resource>): Promise<void>;
}

export class AssertCanUseCaseImpl<
  Action extends string,
  Resource,
> implements AssertCanUseCase<Action, Resource> {
  private readonly authzRepo: AuthzRepo<Action, Resource>;

  constructor(authzRepo: AuthzRepo<Action, Resource>) {
    this.authzRepo = authzRepo;
  }

  async execute({
    principal,
    action,
    resource,
  }: AssertCanInput<Action, Resource>): Promise<void> {
    if (!(await this.authzRepo.can(principal, action, resource))) {
      throw new Forbidden(action);
    }
  }
}
