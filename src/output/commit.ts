import { spawn } from "node:child_process";
import { copyFileSync, existsSync, lstatSync, mkdirSync, unlinkSync } from "node:fs";
import { realpathSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";
import {
  relativePathInsideWorkspace,
  resolveWorkspaceOutputDir,
} from "./paths.js";
import {
  readGeneratedSvgMap,
  removeStaleGeneratedFiles,
  staleGeneratedFiles,
  svgBytesChanged,
  svgFileNames,
} from "./write.js";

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
  requirePush?: boolean;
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

async function remoteBranchExists(
  runner: GitRunner,
  branch: string,
  token: string | undefined,
): Promise<boolean> {
  const listed = await runner.run(
    ["ls-remote", "--exit-code", "--heads", "origin", `refs/heads/${branch}`],
    tokenEnv(token),
  );
  if (listed.code === 0) {
    return true;
  }
  if (listed.code === 2) {
    return false;
  }
  throw new Error("Git command failed");
}

async function checkoutOutputBranch(
  runner: GitRunner,
  branch: string,
  token: string | undefined,
): Promise<void> {
  const env = tokenEnv(token);
  const exists = await remoteBranchExists(runner, branch, token);
  if (!exists) {
    await requireOk(runner, ["checkout", "-B", branch]);
    return;
  }
  await requireOk(
    runner,
    ["fetch", "origin", `+refs/heads/${branch}:refs/remotes/origin/${branch}`],
    env,
  );
  await requireOk(runner, ["checkout", "-B", branch, "FETCH_HEAD"]);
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
    try {
      if (lstatSync(to).isSymbolicLink()) {
        unlinkSync(to);
      }
    } catch {
      // Destination is absent; copyFileSync will create a regular file.
    }
    copyFileSync(from, to);
  }
}

function generatedPathIsSymlink(
  outputDir: string,
  files: readonly string[],
): boolean {
  for (const name of files) {
    try {
      if (lstatSync(join(outputDir, name)).isSymbolicLink()) {
        return true;
      }
    } catch {
      // Missing generated files are handled by the byte comparison.
    }
  }
  return false;
}

function relativeOutputPath(
  workspace: string,
  outputDir: string,
  name: string,
): string {
  const workspaceRoot = realpathSync(resolve(workspace));
  const absolute = join(outputDir, name);
  const rel = relative(workspaceRoot, absolute);
  if (rel.startsWith("..") || rel.length === 0 || isAbsolute(rel)) {
    throw new Error("Output directory must stay inside the workspace");
  }
  return rel;
}

export async function commitGeneratedFiles(
  options: CommitOptions,
): Promise<CommitResult> {
  if (options.dryRun) {
    return { changed: false, committed: false };
  }

  await checkoutOutputBranch(options.runner, options.branch, options.githubToken);
  const storedRelative = relativePathInsideWorkspace(
    options.workspace,
    options.outputDir,
  );
  const outputDir = resolveWorkspaceOutputDir(
    options.workspace,
    storedRelative.length === 0 ? "." : storedRelative,
  );

  const svgNames = svgFileNames(options.files);
  const stagedSvgs = readGeneratedSvgMap(options.stagingDir, svgNames);
  const stale = staleGeneratedFiles(outputDir, options.files);
  const changed =
    svgBytesChanged(outputDir, stagedSvgs) ||
    stale.length > 0 ||
    generatedPathIsSymlink(outputDir, options.files);
  if (!changed) {
    return { changed: false, committed: false };
  }

  if (
    options.requirePush === true &&
    (options.githubToken === undefined || options.githubToken.length === 0)
  ) {
    throw new Error("Missing commit token");
  }

  copyGeneratedFiles(options.stagingDir, outputDir, options.files);
  const removed = removeStaleGeneratedFiles(outputDir, options.files);
  await ensureIdentity(options.runner);

  const relativeFiles = options.files.map((name) =>
    relativeOutputPath(options.workspace, outputDir, name),
  );
  await requireOk(options.runner, ["add", "--", ...relativeFiles]);
  for (const name of removed) {
    const rel = relativeOutputPath(options.workspace, outputDir, name);
    const tracked = await options.runner.run([
      "ls-files",
      "--error-unmatch",
      "--",
      rel,
    ]);
    if (tracked.code === 0) {
      await requireOk(options.runner, ["add", "--", rel]);
    }
  }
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
  } else if (options.requirePush === true) {
    throw new Error("Missing commit token");
  }

  return { changed: true, committed: true };
}
