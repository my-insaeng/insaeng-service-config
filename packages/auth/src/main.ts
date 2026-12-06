#!/usr/bin/env node
import { typesCommand } from "./app/cli/types-command.js";
import {
  WasmCedarSchemaSource,
  type CedarSchemaSource,
} from "./data/sources/cedar/cedar-schema-source.js";
import { generateAuthzTypesUseCase } from "./domain/authz-types/use-cases/generate-authz-types-use-case.js";

const schemaSource: CedarSchemaSource = new WasmCedarSchemaSource();

process.exitCode = typesCommand(process.argv.slice(2), {
  readAuthzSchema: (dir) => schemaSource.read(dir),
  generateAuthzTypes: generateAuthzTypesUseCase,
  cwd: process.cwd(),
  log: console.log,
  error: console.error,
});
