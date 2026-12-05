import type { OpenAPIHono } from "@hono/zod-openapi";

export type OpenAPIApp = Pick<OpenAPIHono, "getOpenAPI31Document">;

export interface RouteSecurity {
  publicRoutes: ReadonlySet<string>;
  undeclaredRoutes: readonly string[];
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

export function routeKey(method: string, honoPath: string): string {
  return `${method.toUpperCase()} ${honoPath}`;
}

export function readRouteSecurity(app: OpenAPIApp): RouteSecurity {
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
  return { publicRoutes, undeclaredRoutes };
}

export function assertRouteSecurity(app: OpenAPIApp): void {
  const { undeclaredRoutes } = readRouteSecurity(app);
  if (undeclaredRoutes.length > 0) {
    throw new Error(
      `Every route must declare security; missing on ${undeclaredRoutes.join(", ")}`,
    );
  }
}
