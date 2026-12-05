import { describe, expect, it, vi } from "vitest";
import {
  Forbidden,
  type AuthRepo,
  type Principal,
} from "../../../../src/domain/auth/auth-entity.js";
import { assertCan } from "../../../../src/domain/auth/use-cases/assert-can.js";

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

describe("assertCan", () => {
  it("resolves when the auth repo allows the action", async () => {
    const check = assertCan({ authRepo: authRepo(true) });

    await expect(check(principal, "notes:read", note)).resolves.toBeUndefined();
  });

  it("throws Forbidden carrying the action when the auth repo denies it", async () => {
    const check = assertCan({ authRepo: authRepo(false) });
    const result = check(principal, "notes:write", note);

    await expect(result).rejects.toBeInstanceOf(Forbidden);
    await expect(result).rejects.toMatchObject({
      name: "Forbidden",
      action: "notes:write",
    });
  });

  it("passes the principal, action and resource to the auth repo", async () => {
    const repo = authRepo(true);

    await assertCan({ authRepo: repo })(principal, "notes:read", note);

    expect(repo.can).toHaveBeenCalledExactlyOnceWith(
      principal,
      "notes:read",
      note,
    );
  });
});
