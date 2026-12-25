import { isAbsolute, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { loadConfigFile } from "./config/load.js";
import type { GraphQLTransport } from "./github/client.js";
import { generateObelisk } from "./generate.js";
import {
  assertCommitMessageSafe,
  commitMessageDataset,
} from "./output/commit-message.js";
import { filteredItemIds } from "./output/dry-run.js";
import {
  commitGeneratedFiles,
  createProcessGitRunner,
} from "./output/commit.js";
import type { GitRunner } from "./output/commit.js";
import {
  formatActionOutputs,
  writeGitHubOutputs,
} from "./output/github-output.js";
import type { ActionOutputs } from "./output/github-output.js";
import { resolveWorkspaceOutputDir } from "./output/paths.js";
import {
  defaultStagingDir,
  defaultStatePath,
  readActionState,
  writeActionState,
} from "./output/state.js";
import { writeOutputs } from "./output/write.js";
import { createLogger, publicErrorMessage } from "./privacy/log.js";
import type { Logger } from "./privacy/log.js";
import { scanUnknown } from "./privacy/sentinels.js";

export interface ActionRuntime {
  env?: NodeJS.ProcessEnv;
  transport?: GraphQLTransport;
  logger?: Logger;
  runner?: GitRunner;
  stdout?: { write(chunk: string): void };
  stderr?: { write(chunk: string): void };
}

export interface ActionInputs {
  configPath: string;
  dryRun: boolean;
  asOf: string | undefined;
  workspace: string;
}

function truthy(value: string | undefined): boolean {
  return value === "true" || value === "1";
}

function workspaceRoot(env: NodeJS.ProcessEnv): string {
  return env.GITHUB_WORKSPACE !== undefined && env.GITHUB_WORKSPACE.length > 0
    ? env.GITHUB_WORKSPACE
    : process.cwd();
}

function resolveFromWorkspace(workspace: string, value: string): string {
  return isAbsolute(value) ? value : resolve(workspace, value);
}

export function readActionInputs(env: NodeJS.ProcessEnv = process.env): ActionInputs {
  const workspace = workspaceRoot(env);
  const config = env.OBELISK_CONFIG !== undefined && env.OBELISK_CONFIG.length > 0
    ? env.OBELISK_CONFIG
    : ".github/obelisk.yml";
  const asOf =
    env.OBELISK_AS_OF !== undefined && env.OBELISK_AS_OF.length > 0
      ? env.OBELISK_AS_OF
      : undefined;
  return {
    configPath: resolveFromWorkspace(workspace, config),
    dryRun: truthy(env.OBELISK_DRY_RUN),
    asOf,
    workspace,
  };
}

export function dataTokenFromEnv(env: NodeJS.ProcessEnv = process.env): string {
  return env.OBELISK_TOKEN ?? "";
}

async function runGenerateStep(runtime: ActionRuntime): Promise<ActionOutputs> {
  const env = runtime.env ?? process.env;
  const inputs = readActionInputs(env);
  const logger =
    runtime.logger ??
    createLogger({
      write: (line) => {
        (runtime.stderr ?? process.stderr).write(`${line}\n`);
      },
    });

  if (runtime.transport === undefined && dataTokenFromEnv(env).length === 0) {
    throw new Error("Missing GitHub token");
  }

  const generated = await generateObelisk({
    configPath: inputs.configPath,
    asOf: inputs.asOf,
    token: dataTokenFromEnv(env),
    transport: runtime.transport,
    logger,
    dryRun: inputs.dryRun,
  });

  const filtered = filteredItemIds(
    generated.dataset,
    generated.config,
    generated.cards,
  );
  const files =
    generated.rendered === null
      ? []
      : Object.keys(generated.rendered.files).sort();

  if (inputs.dryRun) {
    (runtime.stdout ?? process.stdout).write(generated.report);
    const outputs = formatActionOutputs({
      changed: false,
      files,
      excludedPublicRepos: generated.exclude.global.matchedPublic.length,
      excludedPrivateRepos: generated.exclude.global.matchedPrivateCount,
      filteredItems: filtered,
    });
    scanUnknown(outputs, "action outputs");
    scanUnknown(generated.report, "dry-run report");
    writeGitHubOutputs(outputs, env);
    writeActionState(defaultStatePath(env), {
      dryRun: true,
      files,
      outputDir: resolveWorkspaceOutputDir(
        inputs.workspace,
        generated.config.output.dir,
        { rejectSymlinks: false },
      ),
      stagingDir: defaultStagingDir(env),
      branch: generated.config.output.branch,
      commitMessage: generated.config.output.commitMessage,
      excludedPublicRepos: generated.exclude.global.matchedPublic.length,
      excludedPrivateRepos: generated.exclude.global.matchedPrivateCount,
      filteredItems: filtered.join(","),
    });
    return outputs;
  }

  if (generated.rendered === null) {
    throw new Error("Obelisk render produced no output");
  }

  assertCommitMessageSafe(
    generated.config.output.commitMessage,
    commitMessageDataset(generated.dataset, generated.forbidden),
  );

  const stagingDir = defaultStagingDir(env);
  const written = writeOutputs(stagingDir, generated.rendered);
  const outputDir = resolveWorkspaceOutputDir(
    inputs.workspace,
    generated.config.output.dir,
    { rejectSymlinks: false },
  );
  const outputs = formatActionOutputs({
    changed: written.svgChanged,
    files: written.files,
    excludedPublicRepos: generated.exclude.global.matchedPublic.length,
    excludedPrivateRepos: generated.exclude.global.matchedPrivateCount,
    filteredItems: filtered,
  });
  scanUnknown(outputs, "action outputs");
  writeGitHubOutputs(outputs, env);
  writeActionState(defaultStatePath(env), {
    dryRun: false,
    files: written.files,
    outputDir,
    stagingDir,
    branch: generated.config.output.branch,
    commitMessage: generated.config.output.commitMessage,
    excludedPublicRepos: generated.exclude.global.matchedPublic.length,
    excludedPrivateRepos: generated.exclude.global.matchedPrivateCount,
    filteredItems: filtered.join(","),
  });
  logger.info(
    `generated files=${written.files.length} excluded_public=${generated.exclude.global.matchedPublic.length} excluded_private=${generated.exclude.global.matchedPrivateCount}`,
  );
  return outputs;
}

async function runCommitStep(runtime: ActionRuntime): Promise<ActionOutputs> {
  const env = runtime.env ?? process.env;
  const inputs = readActionInputs(env);
  const state = readActionState(defaultStatePath(env));
  const loaded = loadConfigFile(inputs.configPath);
  const runner = runtime.runner ?? createProcessGitRunner(inputs.workspace);
  const result = await commitGeneratedFiles({
    runner,
    dryRun: state.dryRun || inputs.dryRun,
    stagingDir: state.stagingDir,
    outputDir: state.outputDir,
    files: state.files,
    branch: state.branch || loaded.config.output.branch,
    commitMessage: state.commitMessage || loaded.config.output.commitMessage,
    githubToken: env.GITHUB_TOKEN,
    workspace: inputs.workspace,
    requirePush: true,
  });
  const outputs = formatActionOutputs({
    changed: result.changed,
    files: state.files,
    excludedPublicRepos: state.excludedPublicRepos,
    excludedPrivateRepos: state.excludedPrivateRepos,
    filteredItems: state.filteredItems.length === 0
      ? []
      : state.filteredItems.split(","),
  });
  scanUnknown(outputs, "commit outputs");
  writeGitHubOutputs(outputs, env);
  return outputs;
}

export { runCommitStep };

export async function runAction(
  runtime: ActionRuntime = {},
): Promise<ActionOutputs> {
  const env = runtime.env ?? process.env;
  if (env.OBELISK_COMMIT_STEP === "true") {
    return runCommitStep(runtime);
  }
  return runGenerateStep(runtime);
}

async function main(): Promise<void> {
  await runAction();
}

const invokedDirectly =
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(process.argv[1]).href;
if (invokedDirectly) {
  void main().catch((error: unknown) => {
    const message =
      error instanceof Error ? error.message : "Obelisk action failed";
    process.stderr.write(`${publicErrorMessage(message, [])}\n`);
    process.exitCode = 1;
  });
}
