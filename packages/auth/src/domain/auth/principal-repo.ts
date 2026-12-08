import type { Principal } from "./auth-entity.js";

export interface PrincipalRepo {
  findPrincipal(accessToken: string): Promise<Principal | undefined>;
}
