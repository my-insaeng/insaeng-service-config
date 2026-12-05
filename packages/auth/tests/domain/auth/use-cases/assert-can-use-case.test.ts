import { describe, expect, it, vi } from "vitest";
import {
  Forbidden,
  type AuthRepo,
  type Principal,
} from "../../../../src/domain/auth/auth-entity.js";
import { assertCanUseCase } from "../../../../src/domain/auth/use-cases/assert-can-use-case.js";

type Action = "notes:read" | "notes:write";
interface Note {
  ownerId: string;
}

const principal: Principal = { kind: "user", id: "user-1", roles: ["member"] };
const note: Note = { ownerId: "user-1" };

function authRepo(allowed: boolean) {
  const can = vi.fn<AuthRepo<Action, Note>["can"]>(() =>
    Promise.resolve(allowed),
  );
  return { can };
}

describe("assertCanUseCase", () => {
  it("resolves when the auth repo allows the action", async () => {
    const check = assertCanUseCase({ authRepo: authRepo(true) });

    await expect(check(principal, "notes:read", note)).resolves.toBeUndefined();
  });

  it("throws Forbidden carrying the action when the auth repo denies it", async () => {
    const check = assertCanUseCase({ authRepo: authRepo(false) });
    const result = check(principal, "notes:write", note);

    await expect(result).rejects.toBeInstanceOf(Forbidden);
    await expect(result).rejects.toMatchObject({
      name: "Forbidden",
      action: "notes:write",
    });
  });

  it("passes the principal, action and resource to the auth repo", async () => {
    const repo = authRepo(true);

    await assertCanUseCase({ authRepo: repo })(principal, "notes:read", note);

    expect(repo.can).toHaveBeenCalledExactlyOnceWith(
      principal,
      "notes:read",
      note,
    );
  });
});
