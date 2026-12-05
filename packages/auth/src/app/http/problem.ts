import { STATUS_CODES } from "node:http";
import type { Context } from "hono";
import type { ContentfulStatusCode } from "hono/utils/http-status";

export const problemContentType = "application/problem+json";

export interface ProblemInput {
  status: ContentfulStatusCode;
  detail: string;
  headers?: Record<string, string>;
}

export function problem(c: Context, input: ProblemInput): Response {
  const body = {
    type: "about:blank",
    title: STATUS_CODES[input.status] ?? "Error",
    status: input.status,
    detail: input.detail,
    instance: c.req.path,
  };
  return c.body(JSON.stringify(body), input.status, {
    ...input.headers,
    "Content-Type": problemContentType,
  });
}
