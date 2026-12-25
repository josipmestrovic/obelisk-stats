import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import type { Theme } from "./config/types.js";
import type { GraphQLTransport } from "./github/client.js";
import { generateObelisk, runDataPipeline } from "./generate.js";
import { createLogger, publicErrorMessage } from "./privacy/log.js";
import type { Logger } from "./privacy/log.js";
import type { Clock } from "./time/clock.js";
import { writeOutputs } from "./output/write.js";

export { runDataPipeline } from "./generate.js";
export type { PipelineOptions } from "./generate.js";

const VERSION = "0.0.0";

export interface CliFlags {
  help: boolean;
  config: string;
  out: string;
  asOf: string | undefined;
  dryRun: boolean;
  theme: Theme | undefined;
  token: string | undefined;
  internalFetchRedact: boolean;
}

export interface CliRuntime {
  transport?: GraphQLTransport;
  logger?: Logger;
  clock?: Clock;
  stdout?: { write(chunk: string): void };
  stderr?: { write(chunk: string): void };
  env?: NodeJS.ProcessEnv;
  cwd?: string;
}

const HELP = `obelisk ${VERSION}

Usage:
  obelisk --config .github/obelisk.yml --out ./out --as-of 2026-12-25T00:00:00Z
  obelisk --dry-run

Flags:
  --config <path>     Config file (default: .github/obelisk.yml)
  --out <path>        Output directory (default: ./out)
  --as-of <instant>   Optional ISO-8601 freeze instant
  --dry-run           Print the filter report; write no files
  --theme <theme>     light, dark, or both
  --token <token>     GitHub token (default: OBELISK_TOKEN)
  --help              Show this help
`;

function readFlagValue(
  argv: readonly string[],
  index: number,
  flag: string,
): string {
  const value = argv[index + 1];
  if (value === undefined || value.startsWith("--")) {
    throw new Error(`Missing ${flag} value`);
  }
  return value;
}

export function parseCliArgs(argv: readonly string[]): CliFlags {
  const flags: CliFlags = {
    help: false,
    config: ".github/obelisk.yml",
    out: "./out",
    asOf: undefined,
    dryRun: false,
    theme: undefined,
    token: undefined,
    internalFetchRedact: false,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === undefined) {
      continue;
    }
    if (arg === "--help" || arg === "-h") {
      flags.help = true;
      continue;
    }
    if (arg === "--dry-run") {
      flags.dryRun = true;
      continue;
    }
    if (arg === "--internal-fetch-redact") {
      flags.internalFetchRedact = true;
      continue;
    }
    if (arg === "--config" || arg.startsWith("--config=")) {
      flags.config = arg.startsWith("--config=")
        ? arg.slice("--config=".length)
        : readFlagValue(argv, index, "--config");
      if (!arg.startsWith("--config=")) {
        index += 1;
      }
      continue;
    }
    if (arg === "--out" || arg.startsWith("--out=")) {
      flags.out = arg.startsWith("--out=")
        ? arg.slice("--out=".length)
        : readFlagValue(argv, index, "--out");
      if (!arg.startsWith("--out=")) {
        index += 1;
      }
      continue;
    }
    if (arg === "--as-of" || arg.startsWith("--as-of=")) {
      flags.asOf = arg.startsWith("--as-of=")
        ? arg.slice("--as-of=".length)
        : readFlagValue(argv, index, "--as-of");
      if (!arg.startsWith("--as-of=")) {
        index += 1;
      }
      continue;
    }
    if (arg === "--theme" || arg.startsWith("--theme=")) {
      const theme = arg.startsWith("--theme=")
        ? arg.slice("--theme=".length)
        : readFlagValue(argv, index, "--theme");
      if (!arg.startsWith("--theme=")) {
        index += 1;
      }
      if (theme !== "light" && theme !== "dark" && theme !== "both") {
        throw new Error("Theme must be light, dark, or both");
      }
      flags.theme = theme;
      continue;
    }
    if (arg === "--token" || arg.startsWith("--token=")) {
      flags.token = arg.startsWith("--token=")
        ? arg.slice("--token=".length)
        : readFlagValue(argv, index, "--token");
      if (!arg.startsWith("--token=")) {
        index += 1;
      }
      continue;
    }
    throw new Error("Unknown argument");
  }

  return flags;
}

function resolvePath(cwd: string, value: string): string {
  return resolve(cwd, value);
}

export async function main(
  argv: string[] = process.argv.slice(2),
  runtime: CliRuntime = {},
): Promise<void> {
  const stdout = runtime.stdout ?? process.stdout;
  const stderr = runtime.stderr ?? process.stderr;
  const env = runtime.env ?? process.env;
  const cwd = runtime.cwd ?? process.cwd();
  const flags = parseCliArgs(argv);

  if (flags.help) {
    stdout.write(HELP);
    return;
  }

  const logger =
    runtime.logger ??
    createLogger({
      write: (line) => {
        stderr.write(`${line}\n`);
      },
    });

  if (flags.internalFetchRedact) {
    const dataset = await runDataPipeline({
      configPath: resolvePath(cwd, flags.config),
      asOf: flags.asOf,
      clock: runtime.clock,
      token: flags.token ?? env.OBELISK_TOKEN,
      transport: runtime.transport,
      logger,
    });
    stdout.write(`${JSON.stringify(dataset)}\n`);
    return;
  }

  const token = flags.token ?? env.OBELISK_TOKEN;
  if (runtime.transport === undefined && (token === undefined || token.length === 0)) {
    throw new Error("Missing GitHub token");
  }

  const generated = await generateObelisk({
    configPath: resolvePath(cwd, flags.config),
    asOf: flags.asOf,
    clock: runtime.clock,
    token,
    transport: runtime.transport,
    logger,
    theme: flags.theme,
    dryRun: flags.dryRun,
  });

  if (flags.dryRun) {
    stdout.write(generated.report);
    return;
  }

  if (generated.rendered === null) {
    throw new Error("Obelisk render produced no output");
  }

  const outDir = resolvePath(cwd, flags.out);
  const written = writeOutputs(outDir, generated.rendered);
  logger.info(`wrote files=${written.files.length} changed=${written.svgChanged ? "true" : "false"}`);
}

const invokedDirectly =
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(process.argv[1]).href;
if (invokedDirectly) {
  void main().catch((error: unknown) => {
    const message =
      error instanceof Error ? error.message : "Obelisk data pipeline failed";
    process.stderr.write(`${publicErrorMessage(message, [])}\n`);
    process.exitCode = 1;
  });
}
