import { describe, expect, it, vi } from "vitest";
import {
  Forbidden,
  type AuthRepo,
  type Principal,
} from "../../../../src/domain/auth/auth-entity.js";
import { AssertCanUseCaseImpl } from "../../../../src/domain/auth/use-cases/assert-can-use-case.js";

type Action = "notes:read" | "notes:write";
interface Note {
  ownerId: string;
}

const principal: Principal = {
  kind: "user",
  id: "user-1",
  roles: ["member"],
  priorActors: [],
};
const note: Note = { ownerId: "user-1" };

function authRepo(allowed: boolean) {
  const can = vi.fn<AuthRepo<Action, Note>["can"]>(() =>
    Promise.resolve(allowed),
  );
  return { can };
}

describe("AssertCanUseCaseImpl", () => {
  it("resolves when the auth repo allows the action", async () => {
    const assertCan = new AssertCanUseCaseImpl(authRepo(true));

    await expect(
      assertCan.execute({ principal, action: "notes:read", resource: note }),
    ).resolves.toBeUndefined();
  });

  it("throws Forbidden carrying the action when the auth repo denies it", async () => {
    const assertCan = new AssertCanUseCaseImpl(authRepo(false));
    const result = assertCan.execute({
      principal,
      action: "notes:write",
      resource: note,
    });

    await expect(result).rejects.toBeInstanceOf(Forbidden);
    await expect(result).rejects.toMatchObject({
      name: "Forbidden",
      action: "notes:write",
    });
  });

  it("passes the principal, action and resource to the auth repo", async () => {
    const repo = authRepo(true);

    await new AssertCanUseCaseImpl(repo).execute({
      principal,
      action: "notes:read",
      resource: note,
    });

    expect(repo.can).toHaveBeenCalledExactlyOnceWith(
      principal,
      "notes:read",
      note,
    );
  });
});
