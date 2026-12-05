import { Forbidden, type Principal } from "../auth-entity.js";
import type { AuthRepo } from "../auth-repo.js";

export type AssertCan<Action extends string, Resource> = (
  principal: Principal,
  action: Action,
  resource: Resource,
) => Promise<void>;

export interface AssertCanDeps<Action extends string, Resource> {
  authRepo: Pick<AuthRepo<Action, Resource>, "can">;
}

export function assertCanUseCase<Action extends string, Resource>({
  authRepo,
}: AssertCanDeps<Action, Resource>): AssertCan<Action, Resource> {
  return async (principal, action, resource) => {
    if (!(await authRepo.can(principal, action, resource))) {
      throw new Forbidden(action);
    }
  };
}
