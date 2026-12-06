import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { parseArgs } from "node:util";
import type { AuthzSchema } from "../../domain/authz-types/authz-types-entity.js";
import type { GenerateAuthzTypesUseCase } from "../../domain/authz-types/use-cases/generate-authz-types-use-case.js";

export interface Command {
  run(argv: string[]): number;
}

export interface AuthzSchemaReader {
  read(dir: string): AuthzSchema;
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

export class TypesCommand implements Command {
  private readonly schemaReader: AuthzSchemaReader;
  private readonly generateAuthzTypes: GenerateAuthzTypesUseCase;
  private readonly cwd: string;
  private readonly log: (message: string) => void;
  private readonly error: (message: string) => void;

  constructor(options: {
    schemaReader: AuthzSchemaReader;
    generateAuthzTypes: GenerateAuthzTypesUseCase;
    cwd: string;
    log: (message: string) => void;
    error: (message: string) => void;
  }) {
    this.schemaReader = options.schemaReader;
    this.generateAuthzTypes = options.generateAuthzTypes;
    this.cwd = options.cwd;
    this.log = options.log;
    this.error = options.error;
  }

  run(argv: string[]): number {
    const options = parse(argv);
    if (options === undefined) {
      this.error(usage);
      return 2;
    }
    const { dir, out, check } = options;
    const path = resolve(this.cwd, out);
    const text = this.generateAuthzTypes.execute(
      this.schemaReader.read(resolve(this.cwd, dir)),
    );
    if (check) {
      if (!existsSync(path) || readFileSync(path, "utf8") !== text) {
        this.error(
          `${out} is stale; run insaeng-auth types to regenerate it from ${dir}/schema.cedarschema.`,
        );
        return 1;
      }
      this.log(`${out} is up to date.`);
      return 0;
    }
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, text);
    this.log(`Wrote ${out}.`);
    return 0;
  }
}
