import type { Context, ErrorHandler, MiddlewareHandler } from "hono";
import { createMiddleware } from "hono/factory";
import { matchedRoutes } from "hono/route";
import {
  Forbidden,
  Unauthenticated,
  type Principal,
  type VerifyAccessToken,
} from "../../domain/auth/auth-entity.js";
import { problem } from "./problem.js";
import {
  readRouteSecurity,
  routeKey,
  type OpenAPIApp,
} from "./route-security.js";

export { assertRouteSecurity, type OpenAPIApp } from "./route-security.js";

export interface AuthEnv {
  Variables: { principal: Principal };
}

export interface AuthenticateOptions {
  app: OpenAPIApp;
  verifyAccessToken: VerifyAccessToken;
}

const bearerToken = /^Bearer +(\S+)$/i;

function unauthenticated(c: Context): Response {
  return problem(c, {
    status: 401,
    detail: "A valid bearer access token is required",
    headers: { "WWW-Authenticate": "Bearer" },
  });
}

function isPublic(c: Context, publicRoutes: ReadonlySet<string>): boolean {
  const route = matchedRoutes(c).find(({ method }) => method !== "ALL");
  return (
    route !== undefined && publicRoutes.has(routeKey(route.method, route.path))
  );
}

export function authenticate({
  app,
  verifyAccessToken,
}: AuthenticateOptions): MiddlewareHandler<AuthEnv> {
  let publicRoutes: ReadonlySet<string> | undefined;
  return createMiddleware<AuthEnv>(async (c, next) => {
    publicRoutes ??= readRouteSecurity(app).publicRoutes;
    if (isPublic(c, publicRoutes)) {
      await next();
      return undefined;
    }
    const token = bearerToken.exec(c.req.header("Authorization") ?? "")?.[1];
    if (token === undefined) {
      return unauthenticated(c);
    }
    try {
      c.set("principal", await verifyAccessToken(token));
    } catch (error) {
      if (error instanceof Unauthenticated) {
        return unauthenticated(c);
      }
      throw error;
    }
    await next();
    return undefined;
  });
}

export function getPrincipal<E extends AuthEnv>(c: Context<E>): Principal {
  const principal: Principal | undefined = c.get("principal");
  if (principal === undefined) {
    throw new Unauthenticated();
  }
  return principal;
}

export const onAuthError: ErrorHandler = (error, c) => {
  if (error instanceof Forbidden) {
    const action = String(error.action);
    return problem(c, { status: 403, detail: `The caller may not ${action}` });
  }
  if (error instanceof Unauthenticated) {
    return unauthenticated(c);
  }
  throw error;
};
