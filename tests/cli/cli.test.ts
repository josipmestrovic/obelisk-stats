import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { main } from "../../src/cli.js";
import { createLogger } from "../../src/privacy/log.js";
import { PRIVACY_SENTINELS } from "../../src/privacy/sentinels.js";
import { createFixtureTransport } from "../fixtures/transport.js";
import { BASE_CONFIG, writeTempConfig } from "../helpers/config.js";
import { FIXTURE_AS_OF } from "../helpers/pipeline.js";

function capture(): {
  stdout: string;
  stderr: string;
  runtime: {
    stdout: { write(chunk: string): void };
    stderr: { write(chunk: string): void };
  };
} {
  const state = { stdout: "", stderr: "" };
  return {
    get stdout() {
      return state.stdout;
    },
    get stderr() {
      return state.stderr;
    },
    runtime: {
      stdout: {
        write(chunk: string): void {
          state.stdout += chunk;
        },
      },
      stderr: {
        write(chunk: string): void {
          state.stderr += chunk;
        },
      },
    },
  };
}

function assertNoToken(text: string, token: string): void {
  assert.equal(text.includes(token), false);
}

function assertNoSentinels(text: string): void {
  for (const sentinel of PRIVACY_SENTINELS) {
    assert.equal(text.includes(sentinel), false);
  }
}

test("CLI --help does not print a token", async () => {
  const token = "ghp_cli_help_secret_token_value";
  const captured = capture();
  await main(["--help", "--token", token], {
    ...captured.runtime,
    env: { OBELISK_TOKEN: token },
  });
  assert.match(captured.stdout, /--dry-run/);
  assert.match(captured.stdout, /--config/);
  assert.match(captured.stdout, /--out/);
  assert.match(captured.stdout, /--as-of/);
  assert.match(captured.stdout, /--theme/);
  assertNoToken(captured.stdout, token);
  assertNoToken(captured.stderr, token);
});

test("missing token error does not print a token", async () => {
  const token = "ghp_cli_missing_should_not_appear";
  const captured = capture();
  await assert.rejects(
    () =>
      main(["--config", writeTempConfig(BASE_CONFIG)], {
        ...captured.runtime,
        env: {},
      }),
    (error: unknown) => {
      const message = error instanceof Error ? error.message : String(error);
      assert.equal(message, "Missing GitHub token");
      assertNoToken(message, token);
      return true;
    },
  );
});

test("dry-run writes no files", async () => {
  const outDir = mkdtempSync(join(tmpdir(), "obelisk-dry-run-"));
  const captured = capture();
  await main(
    [
      "--config",
      writeTempConfig(BASE_CONFIG),
      "--out",
      outDir,
      "--as-of",
      FIXTURE_AS_OF,
      "--dry-run",
    ],
    {
      ...captured.runtime,
      transport: createFixtureTransport(),
      logger: createLogger({ write: () => undefined }),
      env: {},
    },
  );
  assert.equal(existsSync(join(outDir, "profile.light.svg")), false);
  assert.deepEqual(readdirSync(outDir), []);
  assert.match(captured.stdout, /Obelisk dry-run/);
});

test("dry-run with private excluded sentinel prints matched_private and hides the name", async () => {
  const captured = capture();
  const logger = createLogger({ write: () => undefined });
  await main(
    [
      "--config",
      writeTempConfig({
        ...BASE_CONFIG,
        include_private: true,
        exclude_repos: [
          "PRIV_SENTINEL_OWNER_9f3a/PRIV_SENTINEL_REPO_9f3a",
          "scratch-notes",
          "unmatched-exclude-name",
        ],
      }),
      "--as-of",
      FIXTURE_AS_OF,
      "--dry-run",
    ],
    {
      ...captured.runtime,
      transport: createFixtureTransport(),
      logger,
      env: {},
    },
  );
  assert.match(captured.stdout, /matched_private: 1/);
  assert.match(captured.stdout, /fixture-user\/scratch-notes/);
  assert.match(captured.stdout, /unmatched: 1/);
  assert.equal(captured.stdout.includes("unmatched-exclude-name"), false);
  assertNoSentinels(captured.stdout);
  assertNoSentinels(captured.stderr);
  assertNoSentinels(logger.buffer.join("\n"));
});

test("dry-run lists hidden commits items when include is avg_per_day", async () => {
  const captured = capture();
  await main(
    [
      "--config",
      writeTempConfig({
        ...BASE_CONFIG,
        plugins: {
          commits: { include: ["avg_per_day"] },
        },
      }),
      "--as-of",
      FIXTURE_AS_OF,
      "--dry-run",
    ],
    {
      ...captured.runtime,
      transport: createFixtureTransport(),
      logger: createLogger({ write: () => undefined }),
      env: {},
    },
  );
  assert.match(captured.stdout, /shown: \[avg_per_day\]/);
  assert.match(captured.stdout, /hidden: \[total_commits, highest_day\]/);
  assertNoSentinels(captured.stdout);
});

test("CLI generates fixture SVGs locally", async () => {
  const outDir = mkdtempSync(join(tmpdir(), "obelisk-cli-out-"));
  const captured = capture();
  await main(
    [
      "--config",
      writeTempConfig({ ...BASE_CONFIG, theme: "both" }),
      "--out",
      outDir,
      "--as-of",
      FIXTURE_AS_OF,
      "--theme",
      "light",
    ],
    {
      ...captured.runtime,
      transport: createFixtureTransport(),
      logger: createLogger({ write: () => undefined }),
      env: {},
    },
  );
  const profile = readFileSync(join(outDir, "profile.light.svg"), "utf8");
  assert.match(profile, /made with Obelisk/);
  assert.equal(existsSync(join(outDir, "profile.dark.svg")), false);
  assert.equal(existsSync(join(outDir, "snippet.md")), true);
  assertNoSentinels(profile);
  assertNoSentinels(readFileSync(join(outDir, "snippet.md"), "utf8"));
});
