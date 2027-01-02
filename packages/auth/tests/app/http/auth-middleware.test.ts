import { createRoute, OpenAPIHono, z } from "@hono/zod-openapi";
import { describe, expect, it, vi } from "vitest";
import {
  authErrorHandler,
  createAuthMiddleware,
  type AuthEnv,
} from "../../../src/app/http/auth-middleware.js";
import {
  Unauthenticated,
  type Principal,
  type VerifyAccessTokenUseCase,
} from "../../../src/domain/auth/auth-entity.js";

const principal: Principal = {
  kind: "user",
  id: "user-1",
  roles: ["member"],
  priorActors: [],
};
const bearer = [{ bearer: [] }];
const ok = {
  200: {
    description: "OK",
    content: { "application/json": { schema: z.object({ id: z.string() }) } },
  },
};
const params = z.object({ id: z.string() });

function createRoutes() {
  const routes = new OpenAPIHono<AuthEnv>();
  routes.openapi(
    createRoute({
      method: "get",
      path: "/me",
      security: bearer,
      responses: ok,
    }),
    (c) => c.json({ id: c.get("principal").id }, 200),
  );
  routes.openapi(
    createRoute({
      method: "get",
      path: "/notes/{id}",
      security: [],
      request: { params },
      responses: ok,
    }),
    (c) => c.json({ id: c.req.valid("param").id }, 200),
  );
  routes.openapi(
    createRoute({
      method: "delete",
      path: "/notes/{id}",
      security: bearer,
      request: { params },
      responses: ok,
    }),
    (c) => c.json({ id: c.req.valid("param").id }, 200),
  );
  return routes;
}

function createApp(routes = createRoutes()) {
  const execute = vi.fn<VerifyAccessTokenUseCase["execute"]>((token) =>
    token === "good-token"
      ? Promise.resolve(principal)
      : Promise.reject(new Unauthenticated()),
  );
  const verifyAccessToken: VerifyAccessTokenUseCase = { execute };
  const app = new OpenAPIHono<AuthEnv>();
  app.use(createAuthMiddleware({ app: routes, verifyAccessToken }));
  app.onError(authErrorHandler);
  app.route("/", routes);
  return { app, execute };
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

describe("createAuthMiddleware", () => {
  it("answers 401 when the Authorization header is missing", async () => {
    const { app, execute } = createApp();

    await expectUnauthenticated(await get(app, "/me"));
    expect(execute).not.toHaveBeenCalled();
  });

  it("answers 401 when the header is not a bearer token", async () => {
    const { app } = createApp();

    await expectUnauthenticated(
      await app.request("/me", { headers: { Authorization: "Basic abc" } }),
    );
  });

  it("answers 401 when the access token is rejected", async () => {
    const { app, execute } = createApp();

    await expectUnauthenticated(await get(app, "/me", "bad-token"));
    expect(execute).toHaveBeenCalledExactlyOnceWith("bad-token");
  });

  it("passes the verified principal to the handler", async () => {
    const { app } = createApp();
    const response = await get(app, "/me", "good-token");

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ id: "user-1" });
  });

  it("skips authentication on routes declared public", async () => {
    const { app, execute } = createApp();
    const response = await get(app, "/notes/note-1");

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ id: "note-1" });
    expect(execute).not.toHaveBeenCalled();
  });

  it("still requires a token for other methods on a public path", async () => {
    const { app } = createApp();
    const response = await app.request("/notes/note-1", { method: "DELETE" });

    expect(response.status).toBe(401);
  });

  it("throws at creation naming each route that does not declare security", () => {
    const routes = createRoutes();
    routes.openapi(
      createRoute({ method: "post", path: "/notes", responses: ok }),
      (c) => c.json({ id: "note-2" }, 200),
    );

    expect(() => createApp(routes)).toThrow(
      "Every route must declare security; missing on POST /notes",
    );
  });
});
