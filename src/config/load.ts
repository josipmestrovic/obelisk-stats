import { readFileSync } from "node:fs";
import { parse } from "yaml";
import { normalizeConfig } from "./normalize.js";
import type { LoadedConfig } from "./types.js";
import { validateConfig } from "./validate.js";

export function loadConfigFromUnknown(value: unknown): LoadedConfig {
  const raw = validateConfig(value);
  return normalizeConfig(raw);
}

export function loadConfigFromYaml(source: string): LoadedConfig {
  const parsed: unknown = parse(source);
  return loadConfigFromUnknown(parsed);
}

export function loadConfigFile(path: string): LoadedConfig {
  const source = readFileSync(path, "utf8");
  return loadConfigFromYaml(source);
}
