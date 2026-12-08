import type { OpenAPIHono } from "@hono/zod-openapi";
import type { Context, MiddlewareHandler } from "hono";
import { createMiddleware } from "hono/factory";
import { matchedRoutes } from "hono/route";
import {
  Unauthenticated,
  type Principal,
  type VerifyAccessTokenUseCase,
} from "../../domain/principal/principal-entity.js";
import { authErrorHandler } from "./auth-error-handler.js";

export { authErrorHandler } from "./auth-error-handler.js";

export interface AuthEnv {
  Variables: { principal: Principal };
}

export type OpenAPIApp = Pick<OpenAPIHono, "getOpenAPI31Document">;

export interface AuthMiddlewareOptions {
  app: OpenAPIApp;
  verifyAccessToken: VerifyAccessTokenUseCase;
}

const methods = [
  "get",
  "put",
  "post",
  "delete",
  "options",
  "head",
  "patch",
  "trace",
] as const;

const bearerToken = /^Bearer +(\S+)$/i;

function routeKey(method: string, path: string): string {
  return `${method.toUpperCase()} ${path}`;
}

function readPublicRoutes(app: OpenAPIApp): ReadonlySet<string> {
  const document = app.getOpenAPI31Document({
    openapi: "3.1.0",
    info: { title: "routes", version: "0.0.0" },
  });
  const publicRoutes = new Set<string>();
  const undeclaredRoutes: string[] = [];
  for (const [path, item] of Object.entries(document.paths ?? {})) {
    for (const method of methods) {
      const operation = item[method];
      if (operation === undefined) {
        continue;
      }
      if (operation.security === undefined) {
        undeclaredRoutes.push(routeKey(method, path));
      } else if (operation.security.length === 0) {
        publicRoutes.add(
          routeKey(method, path.replaceAll(/\{([^}]+)\}/g, ":$1")),
        );
      }
    }
  }
  if (undeclaredRoutes.length > 0) {
    throw new Error(
      `Every route must declare security; missing on ${undeclaredRoutes.join(", ")}`,
    );
  }
  return publicRoutes;
}

function isPublic(c: Context, publicRoutes: ReadonlySet<string>): boolean {
  const route = matchedRoutes(c).find(({ method }) => method !== "ALL");
  return (
    route !== undefined && publicRoutes.has(routeKey(route.method, route.path))
  );
}

export function createAuthMiddleware({
  app,
  verifyAccessToken,
}: AuthMiddlewareOptions): MiddlewareHandler<AuthEnv> {
  const publicRoutes = readPublicRoutes(app);
  return createMiddleware<AuthEnv>(async (c, next) => {
    if (isPublic(c, publicRoutes)) {
      await next();
      return undefined;
    }
    const token = bearerToken.exec(c.req.header("Authorization") ?? "")?.[1];
    if (token === undefined) {
      return authErrorHandler(new Unauthenticated(), c);
    }
    try {
      c.set("principal", await verifyAccessToken.execute(token));
    } catch (error) {
      if (error instanceof Unauthenticated) {
        return authErrorHandler(error, c);
      }
      throw error;
    }
    await next();
    return undefined;
  });
}
