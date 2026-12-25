import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { runAction } from "../../src/action.js";
import {
  commitGeneratedFiles,
  type GitRunner,
} from "../../src/output/commit.js";
import { writeOutputs } from "../../src/output/write.js";
import { generateObelisk } from "../../src/generate.js";
import { createLogger } from "../../src/privacy/log.js";
import {
  PRIVACY_SENTINELS,
  scanUnknown,
} from "../../src/privacy/sentinels.js";
import { createFixtureTransport } from "../fixtures/transport.js";
import { BASE_CONFIG, writeTempConfig } from "../helpers/config.js";
import { FIXTURE_AS_OF } from "../helpers/pipeline.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

function assertNoSentinels(text: string): void {
  for (const sentinel of PRIVACY_SENTINELS) {
    assert.equal(text.includes(sentinel), false);
  }
}

function recordingRunner(log: string[][]): GitRunner {
  return {
    async run(args) {
      log.push([...args]);
      if (args[0] === "config" && args[1] === "user.name") {
        return { code: 0, stdout: "github-actions[bot]\n", stderr: "" };
      }
      if (args[0] === "config" && args[1] === "user.email") {
        return {
          code: 0,
          stdout: "41898282+github-actions[bot]@users.noreply.github.com\n",
          stderr: "",
        };
      }
      if (args[0] === "ls-remote") {
        return { code: 2, stdout: "", stderr: "" };
      }
      return { code: 0, stdout: "", stderr: "" };
    },
  };
}

test("action.yml defaults build_from_source to true", () => {
  const action = readFileSync(join(root, "action.yml"), "utf8");
  assert.match(action, /build_from_source:[\s\S]*default: "true"/);
});

test("action maps token to OBELISK_TOKEN and does not use GITHUB_TOKEN for GraphQL", () => {
  const action = readFileSync(join(root, "action.yml"), "utf8");
  const source = readFileSync(join(root, "src/action.ts"), "utf8");
  assert.match(action, /OBELISK_TOKEN: \$\{\{ inputs\.token \}\}/);
  const generateBlock = action.slice(
    action.indexOf("Generate Obelisk outputs"),
    action.indexOf("Commit generated files"),
  );
  assert.equal(generateBlock.includes("GITHUB_TOKEN"), false);
  assert.match(action, /GITHUB_TOKEN: \$\{\{ inputs\.github_token \}\}/);
  assert.match(source, /OBELISK_TOKEN/);
  assert.equal(source.includes("createHttpTransport(env.GITHUB_TOKEN"), false);
  assert.match(source, /dataTokenFromEnv/);
});

test("action outputs and dry-run contain no privacy sentinel strings", async () => {
  const workspace = mkdtempSync(join(tmpdir(), "obelisk-action-"));
  const configPath = writeTempConfig({
    ...BASE_CONFIG,
    include_private: true,
    exclude_repos: [
      "PRIV_SENTINEL_OWNER_9f3a/PRIV_SENTINEL_REPO_9f3a",
      "scratch-notes",
    ],
    plugins: {
      commits: { include: ["avg_per_day"] },
    },
  });
  const outputFile = join(workspace, "github-output.txt");
  writeFileSync(outputFile, "", "utf8");
  let stdout = "";
  const logger = createLogger({ write: () => undefined });
  const outputs = await runAction({
    env: {
      GITHUB_WORKSPACE: workspace,
      GITHUB_OUTPUT: outputFile,
      OBELISK_CONFIG: configPath,
      OBELISK_DRY_RUN: "true",
      OBELISK_AS_OF: FIXTURE_AS_OF,
      OBELISK_STATE_PATH: join(workspace, "state.json"),
      OBELISK_STAGING_DIR: join(workspace, "staging"),
      GITHUB_TOKEN: "ghp_action_commit_token_should_not_fetch",
    },
    transport: createFixtureTransport(),
    logger,
    stdout: {
      write(chunk: string): void {
        stdout += chunk;
      },
    },
  });
  scanUnknown(outputs, "action outputs", PRIVACY_SENTINELS);
  assertNoSentinels(stdout);
  assertNoSentinels(readFileSync(outputFile, "utf8"));
  assertNoSentinels(logger.buffer.join("\n"));
  assert.equal(outputs.excluded_private_repos, "1");
  assert.equal(outputs.excluded_public_repos, "1");
  assert.match(outputs.filtered_items, /commits\.total_commits/);
  assert.match(outputs.filtered_items, /commits\.highest_day/);
  assert.match(stdout, /matched_private: 1/);
});

test("action generate does not reject a source-branch output directory symlink", async () => {
  const workspace = mkdtempSync(join(tmpdir(), "obelisk-action-src-link-"));
  mkdirSync(join(workspace, "assets"));
  symlinkSync(join(workspace, "assets"), join(workspace, "metrics"));
  const configPath = writeTempConfig({
    ...BASE_CONFIG,
    output: { dir: "metrics", branch: "metrics" },
  });
  const outputs = await runAction({
    env: {
      GITHUB_WORKSPACE: workspace,
      GITHUB_OUTPUT: join(workspace, "github-output.txt"),
      OBELISK_CONFIG: configPath,
      OBELISK_AS_OF: FIXTURE_AS_OF,
      OBELISK_STATE_PATH: join(workspace, "state.json"),
      OBELISK_STAGING_DIR: join(workspace, "staging"),
      OBELISK_TOKEN: "ghp_action_data_token",
    },
    transport: createFixtureTransport(),
    logger: createLogger({ write: () => undefined }),
  });
  assert.equal(outputs.files.includes("profile.light.svg"), true);
});

test("commit helper uses a fake git runner and scans the commit message", async () => {
  const workspace = mkdtempSync(join(tmpdir(), "obelisk-commit-"));
  const stagingDir = join(workspace, "staging");
  const outputDir = join(workspace, "metrics");
  const generated = await generateObelisk({
    configPath: writeTempConfig({
      ...BASE_CONFIG,
      include_private: true,
      exclude_repos: ["PRIV_SENTINEL_OWNER_9f3a/PRIV_SENTINEL_REPO_9f3a"],
    }),
    asOf: FIXTURE_AS_OF,
    transport: createFixtureTransport(),
    logger: createLogger({ write: () => undefined }),
  });
  assert.ok(generated.rendered);
  writeOutputs(stagingDir, generated.rendered);
  const log: string[][] = [];
  const result = await commitGeneratedFiles({
    runner: recordingRunner(log),
    dryRun: false,
    stagingDir,
    outputDir,
    files: generated.rendered
      ? [...Object.keys(generated.rendered.files), "snippet.md"]
      : [],
    branch: "metrics",
    commitMessage: generated.config.output.commitMessage,
    githubToken: "ghp_fake_commit_token",
    workspace,
  });
  assert.equal(result.changed, true);
  assert.equal(result.committed, true);
  const commitCall = log.find((args) => args[0] === "commit");
  assert.ok(commitCall);
  const message = commitCall[2] ?? "";
  assert.equal(message, "Update Obelisk stats");
  assertNoSentinels(message);
  scanUnknown(log, "git runner log", PRIVACY_SENTINELS);
  assert.equal(
    log.some((args) => args.includes("ghp_fake_commit_token")),
    false,
  );
});

test("unchanged SVG outputs produce changed=false and skip commit", async () => {
  const workspace = mkdtempSync(join(tmpdir(), "obelisk-unchanged-"));
  const stagingDir = join(workspace, "staging");
  const outputDir = join(workspace, "out");
  const generated = await generateObelisk({
    configPath: writeTempConfig(BASE_CONFIG),
    asOf: FIXTURE_AS_OF,
    transport: createFixtureTransport(),
    logger: createLogger({ write: () => undefined }),
  });
  assert.ok(generated.rendered);
  writeOutputs(stagingDir, generated.rendered);
  writeOutputs(outputDir, generated.rendered);
  const log: string[][] = [];
  const result = await commitGeneratedFiles({
    runner: recordingRunner(log),
    dryRun: false,
    stagingDir,
    outputDir,
    files: [...Object.keys(generated.rendered.files), "snippet.md"],
    branch: "metrics",
    commitMessage: "Update Obelisk stats",
    workspace,
  });
  assert.equal(result.changed, false);
  assert.equal(result.committed, false);
  assert.equal(
    log.some((args) => args[0] === "commit"),
    false,
  );
});

test("dist execution path runs the built CLI help", () => {
  const build = spawnSync("npm", ["run", "build"], {
    cwd: root,
    encoding: "utf8",
  });
  assert.equal(build.status, 0, build.stderr);
  const help = spawnSync("node", ["dist/cli.js", "--help"], {
    cwd: root,
    encoding: "utf8",
  });
  assert.equal(help.status, 0, help.stderr);
  assert.match(help.stdout, /--dry-run/);
  const action = spawnSync("node", ["dist/action.js"], {
    cwd: root,
    encoding: "utf8",
    env: {
      ...process.env,
      OBELISK_TOKEN: "",
      GITHUB_TOKEN: "ghp_dist_action_token_should_not_print",
    },
  });
  assert.notEqual(action.status, 0);
  assert.equal(
    `${action.stdout}${action.stderr}`.includes(
      "ghp_dist_action_token_should_not_print",
    ),
    false,
  );
});
