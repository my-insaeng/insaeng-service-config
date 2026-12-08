export type { Principal } from "../principal/principal-entity.js";
export type { AuthzRepo } from "./authz-repo.js";
export type {
  AssertCanInput,
  AssertCanUseCase,
} from "./use-cases/assert-can-use-case.js";

export class Forbidden<Action extends string = string> extends Error {
  override readonly name = "Forbidden";
  readonly action: Action;

  constructor(action: Action) {
    super(`Forbidden: ${action}`);
    this.action = action;
  }
}
