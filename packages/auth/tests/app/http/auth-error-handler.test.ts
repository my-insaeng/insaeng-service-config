import { Hono } from "hono";
import { describe, expect, it } from "vitest";
import { authErrorHandler } from "../../../src/app/http/auth-error-handler.js";
import { Forbidden } from "../../../src/domain/authz/authz-entity.js";
import { Unauthenticated } from "../../../src/domain/principal/principal-entity.js";

function createApp(error: Error) {
  const app = new Hono();
  app.onError(authErrorHandler);
  app.get("/notes/note-1", () => Promise.reject(error));
  return app;
}

describe("authErrorHandler", () => {
  it("maps Forbidden to a 403 problem naming the action", async () => {
    const response = await createApp(new Forbidden("notes:delete")).request(
      "/notes/note-1",
    );

    expect(response.status).toBe(403);
    expect(response.headers.get("Content-Type")).toBe(
      "application/problem+json",
    );
    expect(await response.json()).toEqual({
      type: "about:blank",
      title: "Forbidden",
      status: 403,
      detail: "The caller may not notes:delete",
      instance: "/notes/note-1",
    });
  });

  it("maps Unauthenticated to a 401 bearer challenge", async () => {
    const response = await createApp(new Unauthenticated()).request(
      "/notes/note-1",
    );

    expect(response.status).toBe(401);
    expect(response.headers.get("WWW-Authenticate")).toBe("Bearer");
    expect(await response.json()).toEqual({
      type: "about:blank",
      title: "Unauthorized",
      status: 401,
      detail: "A valid bearer access token is required",
      instance: "/notes/note-1",
    });
  });

  it("rethrows errors that are not auth errors", async () => {
    await expect(
      createApp(new Error("boom")).request("/notes/note-1"),
    ).rejects.toThrow("boom");
  });
});
