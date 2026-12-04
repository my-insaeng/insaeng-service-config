import { createAuthRepo } from "./data/auth/repo.js";
import {
  createJwksClient,
  type JwksClientOptions,
} from "./data/sources/jwks/client.js";
import type { AuthRepo } from "./domain/auth/auth-repo.js";
import {
  verifyAccessToken,
  type VerifyAccessToken,
} from "./domain/auth/use-cases/verify-access-token.js";

export type { JwksClientOptions };
export { assertCan } from "./domain/auth/use-cases/assert-can.js";
export { verifyAccessToken };

export interface Auth {
  authRepo: Pick<AuthRepo, "findPrincipal">;
  verifyAccessToken: VerifyAccessToken;
}

export function createAuth(options: JwksClientOptions): Auth {
  const jwks = createJwksClient(options);
  const authRepo = createAuthRepo({ jwks });
  return { authRepo, verifyAccessToken: verifyAccessToken({ authRepo }) };
}
