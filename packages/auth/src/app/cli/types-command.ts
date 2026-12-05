import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { parseArgs } from "node:util";
import type { AuthzSchema } from "../../domain/authz-types/authz-types-entity.js";
import type { GenerateAuthzTypes } from "../../domain/authz-types/use-cases/generate-authz-types-use-case.js";

export interface TypesCommandDeps {
  readAuthzSchema(dir: string): AuthzSchema;
  generateAuthzTypes: GenerateAuthzTypes;
  cwd: string;
  log(message: string): void;
  error(message: string): void;
}

const usage =
  "Usage: insaeng-auth types [--dir authz] [--out src/domain/authz/authz-entity.ts] [--check]";

function parse(argv: string[]) {
  try {
    const { positionals, values } = parseArgs({
      args: argv,
      allowPositionals: true,
      options: {
        dir: { type: "string", default: "authz" },
        out: { type: "string", default: "src/domain/authz/authz-entity.ts" },
        check: { type: "boolean", default: false },
      },
    });
    return positionals.length === 1 && positionals[0] === "types"
      ? values
      : undefined;
  } catch {
    return undefined;
  }
}

export function typesCommand(argv: string[], deps: TypesCommandDeps): number {
  const options = parse(argv);
  if (options === undefined) {
    deps.error(usage);
    return 2;
  }
  const { dir, out, check } = options;
  const path = resolve(deps.cwd, out);
  const text = deps.generateAuthzTypes(
    deps.readAuthzSchema(resolve(deps.cwd, dir)),
  );
  if (check) {
    if (!existsSync(path) || readFileSync(path, "utf8") !== text) {
      deps.error(
        `${out} is stale; run insaeng-auth types to regenerate it from ${dir}/schema.cedarschema.`,
      );
      return 1;
    }
    deps.log(`${out} is up to date.`);
    return 0;
  }
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
  deps.log(`Wrote ${out}.`);
  return 0;
}
