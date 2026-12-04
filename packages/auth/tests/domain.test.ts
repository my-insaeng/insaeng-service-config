import { describe, expect, it, vi } from "vitest";
import {
  assertCan,
  Forbidden,
  type Authorizer,
  type Principal,
} from "../src/domain.js";
import { toPrincipal } from "../src/verify.js";

type Action = "notes:read" | "notes:write";
interface Note {
  ownerId: string;
}

const principal: Principal = { kind: "user", id: "user-1", roles: ["member"] };
const note: Note = { ownerId: "user-1" };

function authorizer(allowed: boolean) {
  const can = vi.fn<Authorizer<Action, Note>["can"]>(() =>
    Promise.resolve(allowed),
  );
  return { can };
}

describe("assertCan", () => {
  it("resolves when the authorizer allows the action", async () => {
    await expect(
      assertCan(authorizer(true), principal, "notes:read", note),
    ).resolves.toBeUndefined();
  });

  it("throws Forbidden carrying the action when the authorizer denies it", async () => {
    const result = assertCan(authorizer(false), principal, "notes:write", note);

    await expect(result).rejects.toBeInstanceOf(Forbidden);
    await expect(result).rejects.toMatchObject({
      name: "Forbidden",
      action: "notes:write",
    });
  });

  it("passes the principal, action and resource to the authorizer", async () => {
    const checker = authorizer(true);

    await assertCan(checker, principal, "notes:read", note);

    expect(checker.can).toHaveBeenCalledExactlyOnceWith(
      principal,
      "notes:read",
      note,
    );
  });
});

describe("toPrincipal", () => {
  it("makes a user principal from user claims", () => {
    expect(
      toPrincipal({
        sub: "user-1",
        roles: ["admin"],
        client_id: "web",
        email: "user@insaeng.test",
        name: "User One",
      }),
    ).toEqual({
      kind: "user",
      id: "user-1",
      roles: ["admin"],
      email: "user@insaeng.test",
      name: "User One",
    });
  });

  it("makes a client principal when the client is the subject", () => {
    expect(
      toPrincipal({ sub: "billing", roles: ["service"], client_id: "billing" }),
    ).toEqual({ kind: "client", id: "billing", roles: ["service"] });
  });
});
