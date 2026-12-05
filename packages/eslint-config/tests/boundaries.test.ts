import { join } from "node:path";
import { ESLint } from "eslint";
import { beforeAll, describe, expect, it } from "vitest";
import { insaeng } from "../src/index.js";

const serviceDir = join(import.meta.dirname, "fixtures", "service");

let results: Map<string, (string | null)[]>;

beforeAll(async () => {
  const eslint = new ESLint({
    cwd: serviceDir,
    overrideConfigFile: true,
    overrideConfig: insaeng({ tsconfigRootDir: serviceDir }),
  });
  const lintResults = await eslint.lintFiles(["src"]);
  results = new Map(
    lintResults.map((result) => [
      result.filePath.slice(serviceDir.length + 1),
      result.messages.map((message) => message.ruleId),
    ]),
  );
}, 60_000);

function ruleIds(file: string) {
  const ids = results.get(file);
  if (ids === undefined) {
    throw new Error(`${file} was not linted`);
  }
  return ids;
}

describe("boundaries/dependencies", () => {
  it.each([
    "src/domain/user/user-repo.ts",
    "src/domain/user/use-cases/find-user.ts",
    "src/domain/billing/use-cases/charge-payer.ts",
    "src/data/pool.ts",
    "src/app/server.ts",
    "src/dependencies.ts",
    "src/main.ts",
  ])("allows the imports in %s", (file) => {
    expect(ruleIds(file)).toEqual([]);
  });

  it.each([
    "src/domain/order/use-cases/place-order.ts",
    "src/data/routes.ts",
    "src/app/db.ts",
    "src/app/start.ts",
    "src/app/user-lookup.ts",
    "src/data/wiring.ts",
  ])("rejects the import in %s", (file) => {
    expect(ruleIds(file)).toEqual(["boundaries/dependencies"]);
  });
});

describe("boundaries/no-unknown-files", () => {
  it.each([
    "src/domain/user/user-entity.ts",
    "src/domain/user/user-repo.ts",
    "src/domain/user/use-cases/find-user.ts",
    "src/data/empty.ts",
    "src/dependencies.ts",
    "src/main.ts",
  ])("accepts %s", (file) => {
    expect(ruleIds(file)).toEqual([]);
  });

  it.each([
    "src/stray.ts",
    "src/domain/user/helper.ts",
    "src/domain/user/entity.ts",
    "src/domain/user/use-cases/deep/x.ts",
  ])("rejects %s", (file) => {
    expect(ruleIds(file)).toEqual(["boundaries/no-unknown-files"]);
  });
});

describe("no-restricted-imports in the domain", () => {
  it("allows zod", () => {
    expect(ruleIds("src/domain/user/user-entity.ts")).toEqual([]);
  });

  it("rejects framework and I/O libraries", () => {
    expect(ruleIds("src/domain/order/order-entity.ts")).toEqual(
      Array.from({ length: 5 }, () => "no-restricted-imports"),
    );
  });

  it("rejects node I/O modules", () => {
    expect(ruleIds("src/domain/order/order-repo.ts")).toEqual(
      Array.from({ length: 3 }, () => "no-restricted-imports"),
    );
  });

  it("allows the @insaeng/auth domain entry point", () => {
    expect(ruleIds("src/domain/user/use-cases/identify-caller.ts")).toEqual([]);
  });

  it("rejects the rest of @insaeng/auth", () => {
    expect(ruleIds("src/domain/user/use-cases/verify-caller.ts")).toEqual([
      "no-restricted-imports",
      "no-restricted-imports",
    ]);
  });
});

describe("network globals in the domain", () => {
  it("allows injected fetch and its type", () => {
    expect(ruleIds("src/domain/sync/sync-repo.ts")).toEqual([]);
  });

  it("rejects fetch, WebSocket and EventSource, including through globalThis and global", () => {
    expect(ruleIds("src/domain/sync/use-cases/pull-updates.ts")).toEqual([
      "no-restricted-globals",
      "no-restricted-properties",
      "no-restricted-properties",
      "no-restricted-globals",
      "no-restricted-globals",
    ]);
  });
});
