import assert from "node:assert/strict";
import {
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { generateObelisk } from "../../src/generate.js";
import {
  assertCommitMessageSafe,
  commitMessageDataset,
} from "../../src/output/commit-message.js";
import {
  commitGeneratedFiles,
  type GitRunner,
} from "../../src/output/commit.js";
import { resolveWorkspaceOutputDir } from "../../src/output/paths.js";
import { writeOutputs } from "../../src/output/write.js";
import { renderOutputs } from "../../src/render/index.js";
import { createLogger } from "../../src/privacy/log.js";
import { createFixtureTransport } from "../fixtures/transport.js";
import { BASE_CONFIG, writeTempConfig } from "../helpers/config.js";
import { FIXTURE_AS_OF, loadFixtureDataset } from "../helpers/pipeline.js";

function runnerWith(
  handler: (args: readonly string[]) => { code: number; stdout?: string },
  log: string[][] = [],
): GitRunner {
  return {
    async run(args) {
      log.push([...args]);
      const result = handler(args);
      return { code: result.code, stdout: result.stdout ?? "", stderr: "" };
    },
  };
}

test("default commit message is allowed when a public repo name is only a substring", async () => {
  const { dataset } = await loadFixtureDataset();
  const values = commitMessageDataset(dataset, []);
  values.publicNames.push("stat");
  assert.doesNotThrow(() => {
    assertCommitMessageSafe("Update Obelisk stats", values);
  });
});

test("commit message rejects a public repo name followed by a period", async () => {
  const { dataset } = await loadFixtureDataset();
  const values = commitMessageDataset(dataset, []);
  assert.throws(
    () => assertCommitMessageSafe("Updated public-hello.", values),
    /Commit message must not contain repository data/,
  );
});

test("commit message allows dotted filenames that only contain a repo name as a segment", async () => {
  const { dataset } = await loadFixtureDataset();
  const values = commitMessageDataset(dataset, []);
  values.publicNames.push("profile", "light", "svg");
  assert.doesNotThrow(() => {
    assertCommitMessageSafe("Refresh profile.light.svg", values);
  });
});

test("commit message rejects a dotted public repo name next to another dotted segment", async () => {
  const { dataset } = await loadFixtureDataset();
  const values = commitMessageDataset(dataset, []);
  values.publicNames.push("chart.js");
  assert.throws(
    () => assertCommitMessageSafe("Update chart.js.bak", values),
    /Commit message must not contain repository data/,
  );
  assert.throws(
    () => assertCommitMessageSafe("Refresh foo.chart.js", values),
    /Commit message must not contain repository data/,
  );
});

test("commit message rejects a public nameWithOwner and a private sentinel", async () => {
  const { dataset } = await loadFixtureDataset({ include_private: true });
  const values = commitMessageDataset(dataset, ["PRIV_SENTINEL_REPO_9f3a"]);
  assert.throws(
    () => assertCommitMessageSafe("Update fixture-user/public-hello", values),
    /Commit message must not contain repository data/,
  );
  assert.throws(
    () => assertCommitMessageSafe("Update PRIV_SENTINEL_REPO_9f3a", values),
    /Commit message must not contain repository data/,
  );
});

test("dry-run still succeeds when the default commit message contains a public repo token", async () => {
  const generated = await generateObelisk({
    configPath: writeTempConfig({
      ...BASE_CONFIG,
      output: { commit_message: "Update Obelisk stats" },
    }),
    asOf: FIXTURE_AS_OF,
    transport: createFixtureTransport(),
    logger: createLogger({ write: () => undefined }),
    dryRun: true,
  });
  assert.match(generated.report, /Obelisk dry-run/);
});

test("output directory cannot escape the workspace", () => {
  const workspace = mkdtempSync(join(tmpdir(), "obelisk-workspace-"));
  assert.throws(
    () => resolveWorkspaceOutputDir(workspace, "../outside"),
    /Output directory must stay inside the workspace/,
  );
  assert.throws(
    () => resolveWorkspaceOutputDir(workspace, "/tmp/obelisk-escape"),
    /Output directory must stay inside the workspace/,
  );
  assert.equal(
    resolveWorkspaceOutputDir(workspace, "assets"),
    join(workspace, "assets"),
  );
});

test("symlinked workspace path still resolves output files for commit", () => {
  const real = mkdtempSync(join(tmpdir(), "obelisk-real-ws-"));
  const parent = mkdtempSync(join(tmpdir(), "obelisk-link-parent-"));
  const link = join(parent, "workspace-link");
  symlinkSync(real, link);
  assert.equal(resolveWorkspaceOutputDir(link, "."), real);
});

test("output directory symlink cannot escape the workspace", () => {
  const workspace = mkdtempSync(join(tmpdir(), "obelisk-symlink-ws-"));
  const outside = mkdtempSync(join(tmpdir(), "obelisk-symlink-out-"));
  symlinkSync(outside, join(workspace, "assets"));
  assert.throws(
    () => resolveWorkspaceOutputDir(workspace, "assets"),
    /Output directory must stay inside the workspace/,
  );
});

test("snippet URLs include a non-default output directory", async () => {
  const { dataset, config } = await loadFixtureDataset({
    output: { dir: "assets", branch: "metrics" },
  });
  const snippet = renderOutputs(dataset, config).snippet;
  assert.match(
    snippet,
    /https:\/\/raw\.githubusercontent\.com\/fixture-user\/fixture-user\/metrics\/assets\/profile\.light\.svg/,
  );
});

test("languages include dry-run does not mark top-truncated labels as excluded", async () => {
  const generated = await generateObelisk({
    configPath: writeTempConfig({
      ...BASE_CONFIG,
      plugins: {
        languages: {
          include: ["TypeScript", "JavaScript", "Shell", "Go"],
          top: 1,
        },
      },
    }),
    asOf: FIXTURE_AS_OF,
    transport: createFixtureTransport(),
    logger: createLogger({ write: () => undefined }),
    dryRun: true,
  });
  const languages = generated.report.split("  languages:")[1] ?? "";
  assert.match(languages, /excluded_labels: \[\]/);
  assert.equal(languages.includes("excluded_labels: [JavaScript"), false);
});

test("fetch auth failure does not create the output branch from HEAD", async () => {
  const workspace = mkdtempSync(join(tmpdir(), "obelisk-fetch-fail-"));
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
  const log: string[][] = [];
  await assert.rejects(
    () =>
      commitGeneratedFiles({
        runner: runnerWith((args) => {
          if (args[0] === "ls-remote") {
            return { code: 128 };
          }
          return { code: 0 };
        }, log),
        dryRun: false,
        stagingDir,
        outputDir,
        files: [...Object.keys(generated.rendered.files), "snippet.md"],
        branch: "metrics",
        commitMessage: "Update Obelisk stats",
        githubToken: "ghp_fake_commit_token",
        workspace,
        requirePush: true,
      }),
    /Git command failed/,
  );
  assert.equal(
    log.some((args) => args[0] === "checkout"),
    false,
  );
});

test("existing output branch is checked out from FETCH_HEAD", async () => {
  const workspace = mkdtempSync(join(tmpdir(), "obelisk-fetch-head-"));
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
  const log: string[][] = [];
  await commitGeneratedFiles({
    runner: runnerWith((args) => {
      if (args[0] === "config") {
        return { code: 0, stdout: "set\n" };
      }
      return { code: 0 };
    }, log),
    dryRun: false,
    stagingDir,
    outputDir,
    files: [...Object.keys(generated.rendered.files), "snippet.md"],
    branch: "metrics",
    commitMessage: "Update Obelisk stats",
    githubToken: "ghp_fake_commit_token",
    workspace,
    requirePush: true,
  });
  assert.equal(
    log.some(
      (args) =>
        args[0] === "ls-remote" && args.includes("refs/heads/metrics"),
    ),
    true,
  );
  assert.equal(
    log.some(
      (args) =>
        args[0] === "fetch" &&
        args.includes("+refs/heads/metrics:refs/remotes/origin/metrics"),
    ),
    true,
  );
  assert.equal(
    log.some(
      (args) =>
        args[0] === "checkout" && args.includes("FETCH_HEAD"),
    ),
    true,
  );
});

test("theme change deletes leftover generated SVGs", async () => {
  const workspace = mkdtempSync(join(tmpdir(), "obelisk-stale-"));
  const stagingDir = join(workspace, "staging");
  const outputDir = join(workspace, "out");
  const both = await generateObelisk({
    configPath: writeTempConfig({ ...BASE_CONFIG, theme: "both" }),
    asOf: FIXTURE_AS_OF,
    transport: createFixtureTransport(),
    logger: createLogger({ write: () => undefined }),
  });
  const light = await generateObelisk({
    configPath: writeTempConfig({ ...BASE_CONFIG, theme: "light" }),
    asOf: FIXTURE_AS_OF,
    transport: createFixtureTransport(),
    logger: createLogger({ write: () => undefined }),
  });
  assert.ok(both.rendered);
  assert.ok(light.rendered);
  writeOutputs(outputDir, both.rendered);
  writeOutputs(stagingDir, light.rendered);
  const log: string[][] = [];
  const result = await commitGeneratedFiles({
    runner: runnerWith((args) => {
      if (args[0] === "config") {
        return { code: 0, stdout: "set\n" };
      }
      if (args[0] === "ls-remote") {
        return { code: 2 };
      }
      if (args[0] === "ls-files") {
        return { code: 0 };
      }
      return { code: 0 };
    }, log),
    dryRun: false,
    stagingDir,
    outputDir,
    files: [...Object.keys(light.rendered.files), "snippet.md"],
    branch: "metrics",
    commitMessage: "Update Obelisk stats",
    githubToken: "ghp_fake_commit_token",
    workspace,
    requirePush: true,
  });
  assert.equal(result.changed, true);
  assert.equal(result.committed, true);
  assert.equal(
    log.some((args) => args[0] === "add" && args.includes("out/profile.dark.svg")),
    true,
  );
});

test("untracked stale generated files are deleted without git add", async () => {
  const workspace = mkdtempSync(join(tmpdir(), "obelisk-untracked-stale-"));
  const stagingDir = join(workspace, "staging");
  const outputDir = join(workspace, "out");
  const both = await generateObelisk({
    configPath: writeTempConfig({ ...BASE_CONFIG, theme: "both" }),
    asOf: FIXTURE_AS_OF,
    transport: createFixtureTransport(),
    logger: createLogger({ write: () => undefined }),
  });
  const light = await generateObelisk({
    configPath: writeTempConfig({ ...BASE_CONFIG, theme: "light" }),
    asOf: FIXTURE_AS_OF,
    transport: createFixtureTransport(),
    logger: createLogger({ write: () => undefined }),
  });
  assert.ok(both.rendered);
  assert.ok(light.rendered);
  writeOutputs(outputDir, both.rendered);
  writeOutputs(stagingDir, light.rendered);
  const log: string[][] = [];
  const result = await commitGeneratedFiles({
    runner: runnerWith((args) => {
      if (args[0] === "config") {
        return { code: 0, stdout: "set\n" };
      }
      if (args[0] === "ls-remote") {
        return { code: 2 };
      }
      if (args[0] === "ls-files") {
        return { code: 1 };
      }
      return { code: 0 };
    }, log),
    dryRun: false,
    stagingDir,
    outputDir,
    files: [...Object.keys(light.rendered.files), "snippet.md"],
    branch: "metrics",
    commitMessage: "Update Obelisk stats",
    githubToken: "ghp_fake_commit_token",
    workspace,
    requirePush: true,
  });
  assert.equal(result.changed, true);
  assert.equal(result.committed, true);
  assert.equal(
    log.some((args) => args[0] === "add" && args.includes("out/profile.dark.svg")),
    false,
  );
});

test("commit rejects an output directory that is an in-workspace symlink", async () => {
  const workspace = mkdtempSync(join(tmpdir(), "obelisk-inws-dirlink-"));
  const stagingDir = join(workspace, "staging");
  mkdirSync(join(workspace, "assets"));
  symlinkSync(join(workspace, "assets"), join(workspace, "out"));
  const generated = await generateObelisk({
    configPath: writeTempConfig(BASE_CONFIG),
    asOf: FIXTURE_AS_OF,
    transport: createFixtureTransport(),
    logger: createLogger({ write: () => undefined }),
  });
  assert.ok(generated.rendered);
  writeOutputs(stagingDir, generated.rendered);
  const log: string[][] = [];
  await assert.rejects(
    () =>
      commitGeneratedFiles({
        runner: runnerWith((args) => {
          if (args[0] === "config") {
            return { code: 0, stdout: "set\n" };
          }
          if (args[0] === "ls-remote") {
            return { code: 2 };
          }
          return { code: 0 };
        }, log),
        dryRun: false,
        stagingDir,
        outputDir: join(workspace, "out"),
        files: [...Object.keys(generated.rendered.files), "snippet.md"],
        branch: "metrics",
        commitMessage: "Update Obelisk stats",
        githubToken: "ghp_fake_commit_token",
        workspace,
        requirePush: true,
      }),
    /Output directory must not contain symbolic links/,
  );
  assert.equal(existsSync(join(workspace, "assets", "profile.light.svg")), false);
  assert.equal(
    log.some((args) => args[0] === "add"),
    false,
  );
});

test("commit replaces a generated file symlink even when the target bytes already match", async () => {
  const workspace = mkdtempSync(join(tmpdir(), "obelisk-match-filelink-"));
  const stagingDir = join(workspace, "staging");
  const outputDir = join(workspace, "out");
  mkdirSync(outputDir);
  const generated = await generateObelisk({
    configPath: writeTempConfig(BASE_CONFIG),
    asOf: FIXTURE_AS_OF,
    transport: createFixtureTransport(),
    logger: createLogger({ write: () => undefined }),
  });
  assert.ok(generated.rendered);
  writeOutputs(stagingDir, generated.rendered);
  writeOutputs(outputDir, generated.rendered);
  const published = join(workspace, "published.svg");
  writeFileSync(published, readFileSync(join(outputDir, "profile.light.svg")));
  rmSync(join(outputDir, "profile.light.svg"));
  symlinkSync(published, join(outputDir, "profile.light.svg"));
  const log: string[][] = [];
  const result = await commitGeneratedFiles({
    runner: runnerWith((args) => {
      if (args[0] === "config") {
        return { code: 0, stdout: "set\n" };
      }
      if (args[0] === "ls-remote") {
        return { code: 2 };
      }
      return { code: 0 };
    }, log),
    dryRun: false,
    stagingDir,
    outputDir,
    files: [...Object.keys(generated.rendered.files), "snippet.md"],
    branch: "metrics",
    commitMessage: "Update Obelisk stats",
    githubToken: "ghp_fake_commit_token",
    workspace,
    requirePush: true,
  });
  assert.equal(result.changed, true);
  assert.equal(result.committed, true);
  assert.equal(lstatSync(join(outputDir, "profile.light.svg")).isSymbolicLink(), false);
  assert.equal(
    log.some((args) => args[0] === "add" && args.includes("out/profile.light.svg")),
    true,
  );
});

test("commit stages a generated filename instead of its in-workspace symlink target", async () => {
  const workspace = mkdtempSync(join(tmpdir(), "obelisk-inws-filelink-"));
  const stagingDir = join(workspace, "staging");
  const outputDir = join(workspace, "out");
  mkdirSync(outputDir);
  writeFileSync(join(workspace, "README.md"), "keep me\n", "utf8");
  symlinkSync(join(workspace, "README.md"), join(outputDir, "profile.light.svg"));
  const generated = await generateObelisk({
    configPath: writeTempConfig(BASE_CONFIG),
    asOf: FIXTURE_AS_OF,
    transport: createFixtureTransport(),
    logger: createLogger({ write: () => undefined }),
  });
  assert.ok(generated.rendered);
  writeOutputs(stagingDir, generated.rendered);
  const log: string[][] = [];
  const result = await commitGeneratedFiles({
    runner: runnerWith((args) => {
      if (args[0] === "config") {
        return { code: 0, stdout: "set\n" };
      }
      if (args[0] === "ls-remote") {
        return { code: 2 };
      }
      return { code: 0 };
    }, log),
    dryRun: false,
    stagingDir,
    outputDir,
    files: [...Object.keys(generated.rendered.files), "snippet.md"],
    branch: "metrics",
    commitMessage: "Update Obelisk stats",
    githubToken: "ghp_fake_commit_token",
    workspace,
    requirePush: true,
  });
  assert.equal(result.committed, true);
  assert.equal(
    log.some((args) => args[0] === "add" && args.includes("out/profile.light.svg")),
    true,
  );
  assert.equal(
    log.some((args) => args[0] === "add" && args.includes("README.md")),
    false,
  );
  assert.equal(readFileSync(join(workspace, "README.md"), "utf8"), "keep me\n");
});

test("commit succeeds when outputDir is spelled through a symlinked workspace", async () => {
  const real = mkdtempSync(join(tmpdir(), "obelisk-commit-spell-real-"));
  const parent = mkdtempSync(join(tmpdir(), "obelisk-commit-spell-link-"));
  const workspace = join(parent, "workspace-link");
  symlinkSync(real, workspace);
  const stagingDir = join(real, "staging");
  const outputDir = join(workspace, "out");
  const generated = await generateObelisk({
    configPath: writeTempConfig(BASE_CONFIG),
    asOf: FIXTURE_AS_OF,
    transport: createFixtureTransport(),
    logger: createLogger({ write: () => undefined }),
  });
  assert.ok(generated.rendered);
  writeOutputs(stagingDir, generated.rendered);
  const log: string[][] = [];
  const result = await commitGeneratedFiles({
    runner: runnerWith((args) => {
      if (args[0] === "config") {
        return { code: 0, stdout: "set\n" };
      }
      if (args[0] === "ls-remote") {
        return { code: 2 };
      }
      return { code: 0 };
    }, log),
    dryRun: false,
    stagingDir,
    outputDir,
    files: [...Object.keys(generated.rendered.files), "snippet.md"],
    branch: "metrics",
    commitMessage: "Update Obelisk stats",
    githubToken: "ghp_fake_commit_token",
    workspace,
    requirePush: true,
  });
  assert.equal(result.committed, true);
  assert.equal(
    log.some((args) => args[0] === "add" && args.includes("out/profile.light.svg")),
    true,
  );
});

test("commit succeeds when the workspace path is a symlink", async () => {
  const real = mkdtempSync(join(tmpdir(), "obelisk-commit-real-"));
  const parent = mkdtempSync(join(tmpdir(), "obelisk-commit-link-"));
  const workspace = join(parent, "workspace-link");
  symlinkSync(real, workspace);
  const stagingDir = join(real, "staging");
  const outputDir = resolveWorkspaceOutputDir(workspace, ".");
  const generated = await generateObelisk({
    configPath: writeTempConfig(BASE_CONFIG),
    asOf: FIXTURE_AS_OF,
    transport: createFixtureTransport(),
    logger: createLogger({ write: () => undefined }),
  });
  assert.ok(generated.rendered);
  writeOutputs(stagingDir, generated.rendered);
  const log: string[][] = [];
  const result = await commitGeneratedFiles({
    runner: runnerWith((args) => {
      if (args[0] === "config") {
        return { code: 0, stdout: "set\n" };
      }
      if (args[0] === "ls-remote") {
        return { code: 2 };
      }
      return { code: 0 };
    }, log),
    dryRun: false,
    stagingDir,
    outputDir,
    files: [...Object.keys(generated.rendered.files), "snippet.md"],
    branch: "metrics",
    commitMessage: "Update Obelisk stats",
    githubToken: "ghp_fake_commit_token",
    workspace,
    requirePush: true,
  });
  assert.equal(result.committed, true);
  assert.equal(
    log.some((args) => args[0] === "add" && args.includes("profile.light.svg")),
    true,
  );
});

test("empty commit token fails instead of reporting a published commit", async () => {
  const workspace = mkdtempSync(join(tmpdir(), "obelisk-empty-token-"));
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
  await assert.rejects(
    () =>
      commitGeneratedFiles({
        runner: runnerWith((args) => {
          if (args[0] === "ls-remote") {
            return { code: 2 };
          }
          return { code: 0, stdout: "set\n" };
        }),
        dryRun: false,
        stagingDir,
        outputDir,
        files: [...Object.keys(generated.rendered.files), "snippet.md"],
        branch: "metrics",
        commitMessage: "Update Obelisk stats",
        githubToken: "",
        workspace,
        requirePush: true,
      }),
    /Missing commit token/,
  );
});

test("writeOutputs removes leftover generated files", async () => {
  const outDir = mkdtempSync(join(tmpdir(), "obelisk-write-stale-"));
  writeFileSync(join(outDir, "profile.dark.svg"), "<svg></svg>", "utf8");
  const generated = await generateObelisk({
    configPath: writeTempConfig({ ...BASE_CONFIG, theme: "light" }),
    asOf: FIXTURE_AS_OF,
    transport: createFixtureTransport(),
    logger: createLogger({ write: () => undefined }),
  });
  assert.ok(generated.rendered);
  const written = writeOutputs(outDir, generated.rendered);
  assert.equal(written.svgChanged, true);
});
