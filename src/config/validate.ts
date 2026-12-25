import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import Ajv2020Module from "ajv/dist/2020.js";
import type { ErrorObject, Options, ValidateFunction } from "ajv";
import type { RawObeliskConfig } from "./types.js";

const Ajv2020 = Ajv2020Module as unknown as new (options?: Options) => {
  compile(schema: object): ValidateFunction;
};

const schemaPath = join(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "..",
  "schema",
  "obelisk.schema.json",
);

const schema = JSON.parse(readFileSync(schemaPath, "utf8")) as object;

const ajv = new Ajv2020({
  allErrors: true,
  strict: true,
  allowUnionTypes: true,
});

const validateSchema = ajv.compile(schema);

export class ConfigValidationError extends Error {
  readonly issues: string[];

  constructor(issues: string[]) {
    super(`Invalid Obelisk config: ${issues.join("; ")}`);
    this.name = "ConfigValidationError";
    this.issues = issues;
  }
}

function formatIssue(error: ErrorObject): string {
  const path = error.instancePath.length > 0 ? error.instancePath : "/";
  return `${path} ${error.message ?? "is invalid"}`;
}

export function validateConfig(value: unknown): RawObeliskConfig {
  const valid = validateSchema(value);
  if (!valid) {
    const issues = (validateSchema.errors ?? []).map(formatIssue);
    throw new ConfigValidationError(issues);
  }
  return value as RawObeliskConfig;
}

export function loadSchema(): object {
  return schema;
}
