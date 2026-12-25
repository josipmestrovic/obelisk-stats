import assert from "node:assert/strict";
import { test } from "node:test";
import { runDataPipeline } from "../../src/cli.js";
import { createLogger } from "../../src/privacy/log.js";
import { PRIVACY_SENTINELS, scanUnknown } from "../../src/privacy/sentinels.js";
import { createFixtureTransport } from "../fixtures/transport.js";
import { BASE_CONFIG, writeTempConfig } from "../helpers/config.js";

test("excluded private repo reduces numbers when include_private is true and never appears as a label", async () => {
  const logger = createLogger({ write: () => undefined });
  const included = await runDataPipeline({
    configPath: writeTempConfig({ ...BASE_CONFIG, include_private: true }),
    asOf: "2026-06-15T12:00:00.000Z",
    transport: createFixtureTransport(),
    logger: createLogger({ write: () => undefined }),
  });
  const excluded = await runDataPipeline({
    configPath: writeTempConfig({
      ...BASE_CONFIG,
      include_private: true,
      exclude_repos: [
        "PRIV_SENTINEL_OWNER_9f3a/PRIV_SENTINEL_REPO_9f3a",
      ],
    }),
    asOf: "2026-06-15T12:00:00.000Z",
    transport: createFixtureTransport(),
    logger,
  });

  assert.equal(included.global.commits.total, 15);
  assert.equal(excluded.global.commits.total, 11);
  assert.equal(excluded.exclude.matchedPrivateCount, 1);
  assert.deepEqual(excluded.exclude.matchedPublic, []);
  scanUnknown(excluded, "excluded private dataset", PRIVACY_SENTINELS);
  scanUnknown(logger.buffer, "exclude logs", PRIVACY_SENTINELS);
});

test("unmatched exclude_repos entries are reported as a count only", async () => {
  const logger = createLogger({ write: () => undefined });
  const dataset = await runDataPipeline({
    configPath: writeTempConfig({
      ...BASE_CONFIG,
      exclude_repos: ["PRIV_SENTINEL_OWNER_9f3a/does-not-exist"],
    }),
    asOf: "2026-06-15T12:00:00.000Z",
    transport: createFixtureTransport(),
    logger,
  });
  assert.equal(dataset.exclude.unmatchedCount, 1);
  scanUnknown(dataset, "unmatched exclude dataset", PRIVACY_SENTINELS);
  scanUnknown(logger.buffer, "unmatched exclude logs", PRIVACY_SENTINELS);
});
