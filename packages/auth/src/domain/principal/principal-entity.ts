export type { PrincipalRepo } from "./principal-repo.js";
export type { VerifyAccessTokenUseCase } from "./use-cases/verify-access-token-use-case.js";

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
