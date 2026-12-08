import type { Principal } from "./principal-entity.js";

export interface PrincipalRepo {
  findPrincipal(accessToken: string): Promise<Principal | undefined>;
}
