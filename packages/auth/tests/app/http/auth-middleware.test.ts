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

const principal: Principal = { kind: "user", id: "user-1", roles: ["member"] };
const origin = "https://notes.example.com";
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
  routes.openapi(
    createRoute({
      method: "post",
      path: "/feedback",
      security: [],
      responses: ok,
    }),
    (c) => c.json({ id: "feedback-1" }, 200),
  );
  return routes;
}

function createApp(routes = createRoutes(), serviceOrigin = origin) {
  const execute = vi.fn<VerifyAccessTokenUseCase["execute"]>((token) =>
    token === "good-token"
      ? Promise.resolve(principal)
      : Promise.reject(new Unauthenticated()),
  );
  const verifyAccessToken: VerifyAccessTokenUseCase = { execute };
  const app = new OpenAPIHono<AuthEnv>();
  app.use(
    createAuthMiddleware({
      app: routes,
      origin: serviceOrigin,
      verifyAccessToken,
    }),
  );
  app.onError(authErrorHandler);
  app.route("/", routes);
  return { app, execute };
}

function get(app: OpenAPIHono<AuthEnv>, path: string, token?: string) {
  return app.request(path, {
    headers: token === undefined ? {} : { Authorization: `Bearer ${token}` },
  });
}

function send(
  app: OpenAPIHono<AuthEnv>,
  method: string,
  path: string,
  headers: Record<string, string>,
) {
  return app.request(path, {
    method,
    headers: { Authorization: "Bearer good-token", ...headers },
  });
}

async function expectCrossSite(response: Response, instance: string) {
  expect(response.status).toBe(403);
  expect(response.headers.get("Content-Type")).toBe("application/problem+json");
  expect(await response.json()).toEqual({
    type: "about:blank",
    title: "Forbidden",
    status: 403,
    detail: "Requests that change data must come from this service's origin",
    instance,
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

  it.each([
    ["a sibling app's origin", { Origin: "https://other.example.com" }],
    ["a null origin", { Origin: "null" }],
    ["a same-site fetch", { "Sec-Fetch-Site": "same-site" }],
    ["a cross-site fetch", { "Sec-Fetch-Site": "cross-site" }],
    [
      "a matching origin with a same-site fetch",
      { Origin: origin, "Sec-Fetch-Site": "same-site" },
    ],
    [
      "a sibling app's origin with a same-origin fetch",
      { Origin: "https://other.example.com", "Sec-Fetch-Site": "same-origin" },
    ],
  ])("refuses a change from %s before verifying", async (_, headers) => {
    const { app, execute } = createApp();

    await expectCrossSite(
      await send(app, "DELETE", "/notes/note-1", headers),
      "/notes/note-1",
    );
    expect(execute).not.toHaveBeenCalled();
  });

  it("refuses a cross-site change on a public route", async () => {
    const { app } = createApp();

    await expectCrossSite(
      await send(app, "POST", "/feedback", {
        Origin: "https://other.example.com",
      }),
      "/feedback",
    );
  });

  it.each([
    ["a matching origin", { Origin: origin }],
    [
      "a matching origin with a same-origin fetch",
      { Origin: origin, "Sec-Fetch-Site": "same-origin" },
    ],
    ["a user-initiated fetch", { "Sec-Fetch-Site": "none" }],
    ["neither header", {}],
  ])("allows a change from %s", async (_, headers) => {
    const { app } = createApp();
    const response = await send(app, "DELETE", "/notes/note-1", headers);

    expect(response.status).toBe(200);
  });

  it.each(["GET", "HEAD"])("allows a cross-site %s", async (method) => {
    const { app } = createApp();
    const response = await send(app, method, "/me", {
      Origin: "https://other.example.com",
      "Sec-Fetch-Site": "cross-site",
    });

    expect(response.status).toBe(200);
  });

  it("does not refuse a cross-site OPTIONS", async () => {
    const { app } = createApp();
    const response = await send(app, "OPTIONS", "/notes/note-1", {
      Origin: "https://other.example.com",
      "Sec-Fetch-Site": "cross-site",
    });

    expect(response.status).not.toBe(403);
  });

  it.each([
    "https://notes.example.com/",
    "https://notes.example.com/app",
    "notes.example.com",
    "localhost:3000",
    "null",
  ])("throws at creation when the origin is %s", (serviceOrigin) => {
    expect(() => createApp(createRoutes(), serviceOrigin)).toThrow(
      `origin must be a bare origin such as https://notes.example.com, got ${serviceOrigin}`,
    );
  });
});
