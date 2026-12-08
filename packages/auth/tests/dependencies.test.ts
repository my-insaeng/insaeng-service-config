import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import {
  TestIssuerSource,
  type TestIssuer,
} from "../src/data/sources/jwks/test-issuer-source.js";
import { createAuthz, createPrincipal } from "../src/dependencies.js";
import { Forbidden, type Principal } from "../src/domain/authz/authz-entity.js";
import { Unauthenticated } from "../src/domain/principal/principal-entity.js";

const authzDir = join(import.meta.dirname, "fixtures/authz");
let issuer: TestIssuer;

beforeAll(async () => {
  issuer = await TestIssuerSource.create();
});

function principal() {
  return createPrincipal({
    keys: issuer.keys,
    issuer: issuer.issuer,
    audience: issuer.audience,
  });
}

describe("createPrincipal", () => {
  it("verifies a caller's access token", async () => {
    const { verifyAccessToken } = principal();

    await expect(
      verifyAccessToken.execute(
        await issuer.signAccessToken({
          sub: "user-1",
          roles: ["viewer"],
          client_id: "web",
        }),
      ),
    ).resolves.toEqual({ kind: "user", id: "user-1", roles: ["viewer"] });
    await expect(
      verifyAccessToken.execute("not-a-token"),
    ).rejects.toBeInstanceOf(Unauthenticated);
  });

  it("composes with createAuthz to check a verified caller", async () => {
    const { verifyAccessToken } = principal();
    const { assertCan } = createAuthz({ authzDir });
    const caller = await verifyAccessToken.execute(
      await issuer.signAccessToken({
        sub: "user-1",
        roles: ["viewer"],
        client_id: "web",
      }),
    );
    const note = {
      type: "Note",
      id: "note-1",
      owner: { type: "User", id: "owner" },
    };

    await expect(
      assertCan.execute({
        principal: caller,
        action: "notes:read",
        resource: note,
      }),
    ).resolves.toBeUndefined();
    await expect(
      assertCan.execute({
        principal: caller,
        action: "notes:write",
        resource: note,
      }),
    ).rejects.toBeInstanceOf(Forbidden);
  });
});

describe("createAuthz", () => {
  type Action = "notes:read" | "notes:write";
  type NoteResource = {
    type: "Note";
    id?: string;
  } & Pick<{ owner: { type: "User"; id: string } }, "owner">;

  const note: NoteResource = {
    type: "Note",
    id: "note-1",
    owner: { type: "User", id: "owner" },
  };
  const caller: Principal = {
    kind: "user",
    id: "user-1",
    roles: ["viewer"],
  };

  it("checks a caller against the service's policies with no token options", async () => {
    const { assertCan } = createAuthz<Action, NoteResource>({ authzDir });

    await expect(
      assertCan.execute({
        principal: caller,
        action: "notes:read",
        resource: note,
      }),
    ).resolves.toBeUndefined();
    await expect(
      assertCan.execute({
        principal: caller,
        action: "notes:write",
        resource: note,
      }),
    ).rejects.toBeInstanceOf(Forbidden);
  });

  it("throws when the policy folder cannot be loaded", () => {
    expect(() =>
      createAuthz({ authzDir: join(import.meta.dirname, "fixtures") }),
    ).toThrow();
  });
});
