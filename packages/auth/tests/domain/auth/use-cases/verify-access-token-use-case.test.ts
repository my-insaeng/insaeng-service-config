import { describe, expect, it, vi } from "vitest";
import {
  Unauthenticated,
  type AuthRepo,
  type Principal,
} from "../../../../src/domain/auth/auth-entity.js";
import { verifyAccessTokenUseCase } from "../../../../src/domain/auth/use-cases/verify-access-token-use-case.js";

const principal: Principal = { kind: "user", id: "user-1", roles: ["member"] };

function authRepo(found: Principal | undefined) {
  const findPrincipal = vi.fn<AuthRepo["findPrincipal"]>(() =>
    Promise.resolve(found),
  );
  return { findPrincipal };
}

describe("verifyAccessTokenUseCase", () => {
  it("returns the principal the auth repo finds for the token", async () => {
    const repo = authRepo(principal);

    await expect(
      verifyAccessTokenUseCase({ authRepo: repo })("token-1"),
    ).resolves.toEqual(principal);
    expect(repo.findPrincipal).toHaveBeenCalledExactlyOnceWith("token-1");
  });

  it("throws Unauthenticated when the auth repo finds no principal", async () => {
    await expect(
      verifyAccessTokenUseCase({ authRepo: authRepo(undefined) })("token-1"),
    ).rejects.toBeInstanceOf(Unauthenticated);
  });

  it("throws Unauthenticated for a blank token without asking the auth repo", async () => {
    const repo = authRepo(principal);

    await expect(
      verifyAccessTokenUseCase({ authRepo: repo })("  "),
    ).rejects.toBeInstanceOf(Unauthenticated);
    expect(repo.findPrincipal).not.toHaveBeenCalled();
  });
});
