import { describe, expect, it, vi } from "vitest";
import {
  Unauthenticated,
  type PrincipalRepo,
  type Principal,
} from "../../../../src/domain/principal/principal-entity.js";
import { VerifyAccessTokenUseCaseImpl } from "../../../../src/domain/principal/use-cases/verify-access-token-use-case.js";

const principal: Principal = { kind: "user", id: "user-1", roles: ["member"] };

function authRepo(found: Principal | undefined) {
  const findPrincipal = vi.fn<PrincipalRepo["findPrincipal"]>(() =>
    Promise.resolve(found),
  );
  return { findPrincipal };
}

describe("VerifyAccessTokenUseCaseImpl", () => {
  it("returns the principal the auth repo finds for the token", async () => {
    const repo = authRepo(principal);

    await expect(
      new VerifyAccessTokenUseCaseImpl(repo).execute("token-1"),
    ).resolves.toEqual(principal);
    expect(repo.findPrincipal).toHaveBeenCalledExactlyOnceWith("token-1");
  });

  it("throws Unauthenticated when the auth repo finds no principal", async () => {
    await expect(
      new VerifyAccessTokenUseCaseImpl(authRepo(undefined)).execute("token-1"),
    ).rejects.toBeInstanceOf(Unauthenticated);
  });

  it("throws Unauthenticated for a blank token without asking the auth repo", async () => {
    const repo = authRepo(principal);

    await expect(
      new VerifyAccessTokenUseCaseImpl(repo).execute("  "),
    ).rejects.toBeInstanceOf(Unauthenticated);
    expect(repo.findPrincipal).not.toHaveBeenCalled();
  });
});
