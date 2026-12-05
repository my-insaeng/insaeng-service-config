export type { ZodType } from "zod";

export interface User {
  id: string;
}

export const userRoles = ["admin", "member"] as const;
