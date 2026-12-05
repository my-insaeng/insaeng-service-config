import { createRoute, OpenAPIHono, z } from "@hono/zod-openapi";
import { describe, expect, it, vi } from "vitest";
import {
  assertRouteSecurity,
  authenticate,
  getPrincipal,
  onAuthError,
  type AuthEnv,
} from "../../../src/app/http/auth.js";
import {
  Forbidden,
  Unauthenticated,
  type Principal,
  type VerifyAccessToken,
} from "../../../src/domain/auth/auth-entity.js";

const principal: Principal = { kind: "user", id: "user-1", roles: ["member"] };
const bearer = [{ bearer: [] }];
const ok = {
  200: {
    description: "OK",
    content: { "application/json": { schema: z.object({ id: z.string() }) } },
  },
};
const params = z.object({ id: z.string() });

function createApp() {
  const verifyAccessToken = vi.fn<VerifyAccessToken>((token) =>
    token === "good-token"
      ? Promise.resolve(principal)
      : Promise.reject(new Unauthenticated()),
  );
  const app = new OpenAPIHono<AuthEnv>();
  app.use(authenticate({ app, verifyAccessToken }));
  app.onError(onAuthError);
  app.openapi(
    createRoute({
      method: "get",
      path: "/me",
      security: bearer,
      responses: ok,
    }),
    (c) => c.json({ id: getPrincipal(c).id }, 200),
  );
  app.openapi(
    createRoute({
      method: "get",
      path: "/notes/{id}",
      security: [],
      request: { params },
      responses: ok,
    }),
    (c) => c.json({ id: c.req.valid("param").id }, 200),
  );
  app.openapi(
    createRoute({
      method: "delete",
      path: "/notes/{id}",
      security: bearer,
      request: { params },
      responses: ok,
    }),
    () => {
      throw new Forbidden("notes:delete");
    },
  );
  return { app, verifyAccessToken };
}

function get(app: OpenAPIHono<AuthEnv>, path: string, token?: string) {
  return app.request(path, {
    headers: token === undefined ? {} : { Authorization: `Bearer ${token}` },
  });
}

async function expectUnauthenticated(response: Response) {
  expect(response.status).toBe(401);
  expect(response.headers.get("WWW-Authenticate")).toBe("Bearer");
  expect(response.headers.get("Content-Type")).toBe("application/problem+json");
  expect(await response.json()).toEqual({
    type: "about:blank",
    title: "Unauthorized",
    status: 401,
    detail: "A valid bearer access token is required",
    instance: "/me",
  });
}

describe("authenticate", () => {
  it("answers 401 when the Authorization header is missing", async () => {
    const { app, verifyAccessToken } = createApp();

    await expectUnauthenticated(await get(app, "/me"));
    expect(verifyAccessToken).not.toHaveBeenCalled();
  });

  it("answers 401 when the header is not a bearer token", async () => {
    const { app } = createApp();

    await expectUnauthenticated(
      await app.request("/me", { headers: { Authorization: "Basic abc" } }),
    );
  });

  it("answers 401 when the access token is rejected", async () => {
    const { app, verifyAccessToken } = createApp();

    await expectUnauthenticated(await get(app, "/me", "bad-token"));
    expect(verifyAccessToken).toHaveBeenCalledExactlyOnceWith("bad-token");
  });

  it("passes the verified principal to the handler", async () => {
    const { app } = createApp();
    const response = await get(app, "/me", "good-token");

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ id: "user-1" });
  });

  it("skips authentication on routes declared public", async () => {
    const { app, verifyAccessToken } = createApp();
    const response = await get(app, "/notes/note-1");

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ id: "note-1" });
    expect(verifyAccessToken).not.toHaveBeenCalled();
  });

  it("still requires a token for other methods on a public path", async () => {
    const { app } = createApp();
    const response = await app.request("/notes/note-1", { method: "DELETE" });

    expect(response.status).toBe(401);
  });
});

describe("onAuthError", () => {
  it("maps Forbidden to a 403 problem naming the action", async () => {
    const { app } = createApp();
    const response = await app.request("/notes/note-1", {
      method: "DELETE",
      headers: { Authorization: "Bearer good-token" },
    });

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

  it("rethrows errors that are not auth errors", async () => {
    const app = new OpenAPIHono();
    app.onError(onAuthError);
    app.get("/boom", () => Promise.reject(new Error("boom")));

    await expect(app.request("/boom")).rejects.toThrow("boom");
  });
});

describe("assertRouteSecurity", () => {
  it("accepts an app whose routes all declare security", () => {
    expect(() => {
      assertRouteSecurity(createApp().app);
    }).not.toThrow();
  });

  it("names each route that does not declare security", () => {
    const { app } = createApp();
    app.openapi(
      createRoute({ method: "post", path: "/notes", responses: ok }),
      (c) => c.json({ id: "note-2" }, 200),
    );

    expect(() => {
      assertRouteSecurity(app);
    }).toThrow("Every route must declare security; missing on POST /notes");
  });
});
