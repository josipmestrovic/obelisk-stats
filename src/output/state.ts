import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { tmpdir } from "node:os";

export interface ActionState {
  dryRun: boolean;
  files: string[];
  outputDir: string;
  stagingDir: string;
  branch: string;
  commitMessage: string;
  excludedPublicRepos: number;
  excludedPrivateRepos: number;
  filteredItems: string;
}

export function defaultStatePath(env: NodeJS.ProcessEnv = process.env): string {
  if (env.OBELISK_STATE_PATH !== undefined && env.OBELISK_STATE_PATH.length > 0) {
    return env.OBELISK_STATE_PATH;
  }
  const root = env.RUNNER_TEMP !== undefined && env.RUNNER_TEMP.length > 0
    ? env.RUNNER_TEMP
    : tmpdir();
  return join(root, "obelisk-state.json");
}

export function defaultStagingDir(env: NodeJS.ProcessEnv = process.env): string {
  if (env.OBELISK_STAGING_DIR !== undefined && env.OBELISK_STAGING_DIR.length > 0) {
    return env.OBELISK_STAGING_DIR;
  }
  const root = env.RUNNER_TEMP !== undefined && env.RUNNER_TEMP.length > 0
    ? env.RUNNER_TEMP
    : tmpdir();
  return join(root, "obelisk-out");
}

export function writeActionState(path: string, state: ActionState): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(state)}\n`, "utf8");
}

export function readActionState(path: string): ActionState {
  const parsed: unknown = JSON.parse(readFileSync(path, "utf8"));
  if (parsed === null || typeof parsed !== "object") {
    throw new Error("Obelisk action state is invalid");
  }
  const value = parsed as Partial<ActionState>;
  if (
    typeof value.dryRun !== "boolean" ||
    !Array.isArray(value.files) ||
    typeof value.outputDir !== "string" ||
    typeof value.stagingDir !== "string" ||
    typeof value.branch !== "string" ||
    typeof value.commitMessage !== "string" ||
    typeof value.excludedPublicRepos !== "number" ||
    typeof value.excludedPrivateRepos !== "number" ||
    typeof value.filteredItems !== "string"
  ) {
    throw new Error("Obelisk action state is invalid");
  }
  return {
    dryRun: value.dryRun,
    files: value.files.map((item) => String(item)),
    outputDir: value.outputDir,
    stagingDir: value.stagingDir,
    branch: value.branch,
    commitMessage: value.commitMessage,
    excludedPublicRepos: value.excludedPublicRepos,
    excludedPrivateRepos: value.excludedPrivateRepos,
    filteredItems: value.filteredItems,
  };
}
