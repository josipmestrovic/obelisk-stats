import { spawn } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { readGeneratedSvgMap, svgBytesChanged, svgFileNames } from "./write.js";

export interface GitResult {
  code: number;
  stdout: string;
  stderr: string;
}

export interface GitRunner {
  run(
    args: readonly string[],
    env?: NodeJS.ProcessEnv,
  ): Promise<GitResult>;
}

export interface CommitOptions {
  runner: GitRunner;
  dryRun: boolean;
  stagingDir: string;
  outputDir: string;
  files: readonly string[];
  branch: string;
  commitMessage: string;
  githubToken?: string;
  workspace: string;
}

export interface CommitResult {
  changed: boolean;
  committed: boolean;
}

export function createProcessGitRunner(cwd: string): GitRunner {
  return {
    run(args, extraEnv) {
      return new Promise((resolve, reject) => {
        const child = spawn("git", [...args], {
          cwd,
          env: { ...process.env, ...extraEnv },
          stdio: ["ignore", "pipe", "pipe"],
        });
        let stdout = "";
        let stderr = "";
        child.stdout.setEncoding("utf8");
        child.stderr.setEncoding("utf8");
        child.stdout.on("data", (chunk: string) => {
          stdout += chunk;
        });
        child.stderr.on("data", (chunk: string) => {
          stderr += chunk;
        });
        child.on("error", (error) => {
          reject(error);
        });
        child.on("close", (code) => {
          resolve({ code: code ?? 1, stdout, stderr });
        });
      });
    },
  };
}

function tokenEnv(token: string | undefined): NodeJS.ProcessEnv | undefined {
  if (token === undefined || token.length === 0) {
    return undefined;
  }
  return {
    GIT_CONFIG_COUNT: "1",
    GIT_CONFIG_KEY_0: "http.extraheader",
    GIT_CONFIG_VALUE_0: `AUTHORIZATION: bearer ${token}`,
  };
}

async function requireOk(
  runner: GitRunner,
  args: readonly string[],
  env?: NodeJS.ProcessEnv,
): Promise<GitResult> {
  const result = await runner.run(args, env);
  if (result.code !== 0) {
    throw new Error("Git command failed");
  }
  return result;
}

async function ensureIdentity(runner: GitRunner): Promise<void> {
  const name = await runner.run(["config", "user.name"]);
  const email = await runner.run(["config", "user.email"]);
  if (name.stdout.trim().length === 0) {
    await requireOk(runner, ["config", "user.name", "github-actions[bot]"]);
  }
  if (email.stdout.trim().length === 0) {
    await requireOk(runner, [
      "config",
      "user.email",
      "41898282+github-actions[bot]@users.noreply.github.com",
    ]);
  }
}

async function checkoutOutputBranch(
  runner: GitRunner,
  branch: string,
  token: string | undefined,
): Promise<void> {
  const env = tokenEnv(token);
  const fetched = await runner.run(["fetch", "origin", branch], env);
  if (fetched.code === 0) {
    await requireOk(runner, ["checkout", "-B", branch, `origin/${branch}`]);
    return;
  }
  await requireOk(runner, ["checkout", "-B", branch]);
}

function copyGeneratedFiles(
  stagingDir: string,
  outputDir: string,
  files: readonly string[],
): void {
  mkdirSync(outputDir, { recursive: true });
  for (const name of files) {
    const from = join(stagingDir, name);
    const to = join(outputDir, name);
    mkdirSync(dirname(to), { recursive: true });
    if (!existsSync(from)) {
      throw new Error("Generated output is missing");
    }
    copyFileSync(from, to);
  }
}

export async function commitGeneratedFiles(
  options: CommitOptions,
): Promise<CommitResult> {
  if (options.dryRun) {
    return { changed: false, committed: false };
  }

  await checkoutOutputBranch(options.runner, options.branch, options.githubToken);

  const svgNames = svgFileNames(options.files);
  const stagedSvgs = readGeneratedSvgMap(options.stagingDir, svgNames);
  const changed = svgBytesChanged(options.outputDir, stagedSvgs);
  if (!changed) {
    return { changed: false, committed: false };
  }

  copyGeneratedFiles(options.stagingDir, options.outputDir, options.files);
  await ensureIdentity(options.runner);

  const relativeFiles = options.files.map((name) => {
    const absolute = join(options.outputDir, name);
    const rel = relative(options.workspace, absolute);
    return rel.length === 0 ? name : rel;
  });
  await requireOk(options.runner, ["add", "--", ...relativeFiles]);
  await requireOk(options.runner, [
    "commit",
    "-m",
    options.commitMessage,
  ]);

  if (options.githubToken !== undefined && options.githubToken.length > 0) {
    await requireOk(
      options.runner,
      ["push", "origin", `HEAD:refs/heads/${options.branch}`],
      tokenEnv(options.githubToken),
    );
  }

  return { changed: true, committed: true };
}
