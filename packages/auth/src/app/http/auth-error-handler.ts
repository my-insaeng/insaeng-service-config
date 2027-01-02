import { STATUS_CODES } from "node:http";
import type { Context, ErrorHandler } from "hono";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import {
  CrossSiteRequest,
  Forbidden,
  Unauthenticated,
} from "../../domain/auth/auth-entity.js";

interface ProblemInput {
  status: ContentfulStatusCode;
  detail: string;
  headers?: Record<string, string>;
}

function problem(c: Context, input: ProblemInput): Response {
  const body = {
    type: "about:blank",
    title: STATUS_CODES[input.status] ?? "Error",
    status: input.status,
    detail: input.detail,
    instance: c.req.path,
  };
  return c.body(JSON.stringify(body), input.status, {
    ...input.headers,
    "Content-Type": "application/problem+json",
  });
}

export const authErrorHandler: ErrorHandler = (error, c) => {
  if (error instanceof Forbidden) {
    const action = String(error.action);
    return problem(c, { status: 403, detail: `The caller may not ${action}` });
  }
  if (error instanceof CrossSiteRequest) {
    return problem(c, {
      status: 403,
      detail: "Requests that change data must come from this service's origin",
    });
  }
  if (error instanceof Unauthenticated) {
    return problem(c, {
      status: 401,
      detail: "A valid bearer access token is required",
      headers: { "WWW-Authenticate": "Bearer" },
    });
  }
  throw error;
};
