import { format } from "prettier";
import { expect, test } from "vitest";
import config from "../index.js";

const input = `const greet = (name: string) => { return 'Hello, ' + name }
export const people = {alice: greet('Alice'), bob: greet("Bob"), carol: greet('Carol'), dave: greet('Dave')}
`;

const expected = `const greet = (name: string) => {
  return "Hello, " + name;
};
export const people = {
  alice: greet("Alice"),
  bob: greet("Bob"),
  carol: greet("Carol"),
  dave: greet("Dave"),
};
`;

test("formats TypeScript with the shared options", async () => {
  const output = await format(input, { ...config, parser: "typescript" });
  expect(output).toBe(expected);
});
