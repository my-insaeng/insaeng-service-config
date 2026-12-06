#!/usr/bin/env node
import { TypesCommand, type Command } from "./app/cli/types-command.js";
import { WasmCedarSchemaSource } from "./data/sources/cedar/cedar-schema-source.js";
import { GenerateAuthzTypesUseCaseImpl } from "./domain/authz-types/use-cases/generate-authz-types-use-case.js";

const command: Command = new TypesCommand({
  schemaReader: new WasmCedarSchemaSource(),
  generateAuthzTypes: new GenerateAuthzTypesUseCaseImpl(),
  cwd: process.cwd(),
  log: console.log,
  error: console.error,
});

process.exitCode = command.run(process.argv.slice(2));
