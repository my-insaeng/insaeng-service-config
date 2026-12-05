import type { findUserUseCase } from "../../../domain/user/use-cases/find-user-use-case.js";

export interface UsersRouteDeps {
  findUserUseCase: typeof findUserUseCase;
}

export function usersRoute(deps: UsersRouteDeps) {
  return deps;
}

export const users = usersRoute;
