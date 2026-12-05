#!/usr/bin/env node
import { typesCommand } from "./app/cli/types-command.js";
import { readCedarSchemaSource } from "./data/sources/cedar/cedar-schema-source.js";
import { generateAuthzTypesUseCase } from "./domain/authz-types/use-cases/generate-authz-types-use-case.js";

process.exitCode = typesCommand(process.argv.slice(2), {
  readAuthzSchema: readCedarSchemaSource,
  generateAuthzTypes: generateAuthzTypesUseCase,
  cwd: process.cwd(),
  log: console.log,
  error: console.error,
});
