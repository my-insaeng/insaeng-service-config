import { Forbidden, type Principal } from "../auth-entity.js";
import type { AuthRepo } from "../auth-repo.js";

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
  private readonly authRepo: Pick<AuthRepo<Action, Resource>, "can">;

  constructor(authRepo: Pick<AuthRepo<Action, Resource>, "can">) {
    this.authRepo = authRepo;
  }

  async execute({
    principal,
    action,
    resource,
  }: AssertCanInput<Action, Resource>): Promise<void> {
    if (!(await this.authRepo.can(principal, action, resource))) {
      throw new Forbidden(action);
    }
  }
}
