import { readFileSync } from "node:fs";

export interface Options {
  label?: string;
}

export function firstLine(path: string, options: Options = {}): string {
  const lines = readFileSync(path, "utf8").split("\n");
  const first = lines[0] ?? "";
  return options.label === undefined ? first : `${options.label}: ${first}`;
}
