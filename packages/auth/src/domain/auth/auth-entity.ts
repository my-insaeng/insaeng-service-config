export type { AuthRepo } from "./auth-repo.js";
export type { AssertCan } from "./use-cases/assert-can.js";
export type { VerifyAccessToken } from "./use-cases/verify-access-token.js";

export interface Principal {
  kind: "user" | "client";
  id: string;
  roles: readonly string[];
  email?: string;
  name?: string;
}

export class Unauthenticated extends Error {
  override readonly name = "Unauthenticated";

  constructor() {
    super("Unauthenticated");
  }
}

export class Forbidden<Action extends string = string> extends Error {
  override readonly name = "Forbidden";
  readonly action: Action;

  constructor(action: Action) {
    super(`Forbidden: ${action}`);
    this.action = action;
  }
}
