export type { AuthRepo } from "./auth-repo.js";
export type {
  AssertCanInput,
  AssertCanUseCase,
} from "./use-cases/assert-can-use-case.js";
export type { VerifyAccessTokenUseCase } from "./use-cases/verify-access-token-use-case.js";

export interface Actor {
  name: string;
  roles: readonly string[];
}

export interface Principal {
  kind: "user" | "service";
  id: string;
  roles: readonly string[];
  name?: string;
  email?: string;
  actor?: Actor;
  priorActors: readonly string[];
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

export class CrossSiteRequest extends Error {
  override readonly name = "CrossSiteRequest";

  constructor() {
    super("Cross-site request");
  }
}

export class TokenRequestError extends Error {
  override readonly name = "TokenRequestError";
  readonly status: number;
  readonly error: string | undefined;

  constructor(status: number, error: string | undefined) {
    super(
      `Token request failed with status ${String(status)}` +
        (error === undefined ? "" : `: ${error}`),
    );
    this.status = status;
    this.error = error;
  }
}
