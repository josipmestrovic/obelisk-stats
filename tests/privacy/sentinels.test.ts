import assert from "node:assert/strict";
import { test } from "node:test";
import { main, runDataPipeline } from "../../src/cli.js";
import { GitHubClientError } from "../../src/github/client.js";
import { createLogger } from "../../src/privacy/log.js";
import {
  PRIVACY_SENTINELS,
  scanUnknown,
} from "../../src/privacy/sentinels.js";
import { createFixtureTransport } from "../fixtures/transport.js";
import { BASE_CONFIG, writeTempConfig } from "../helpers/config.js";

test("redacted dataset JSON contains none of the sentinel strings", async () => {
  const dataset = await runDataPipeline({
    configPath: writeTempConfig({ ...BASE_CONFIG, include_private: true }),
    asOf: "2026-06-15T12:00:00.000Z",
    transport: createFixtureTransport(),
    logger: createLogger({ write: () => undefined }),
  });
  const json = JSON.stringify(dataset);
  for (const sentinel of PRIVACY_SENTINELS) {
    assert.equal(json.includes(sentinel), false);
  }
});

test("logger buffer contains none of the sentinel strings", async () => {
  const logger = createLogger({ write: () => undefined });
  await runDataPipeline({
    configPath: writeTempConfig({ ...BASE_CONFIG, include_private: true }),
    asOf: "2026-06-15T12:00:00.000Z",
    transport: createFixtureTransport(),
    logger,
  });
  scanUnknown(logger.buffer, "logger buffer", PRIVACY_SENTINELS);
});

test("GraphQL failure error path contains none of the sentinel strings", async () => {
  const logger = createLogger({
    write: () => undefined,
    forbidden: [...PRIVACY_SENTINELS],
  });
  await assert.rejects(
    () =>
      runDataPipeline({
        configPath: writeTempConfig({ ...BASE_CONFIG, include_private: true }),
        asOf: "2026-06-15T12:00:00.000Z",
        transport: createFixtureTransport({
          failWith:
            "upstream failed for PRIV_SENTINEL_OWNER_9f3a/PRIV_SENTINEL_REPO_9f3a PRIV_SENTINEL_DESC_9f3a",
        }),
        logger,
      }),
    (error: unknown) => {
      assert.ok(error instanceof GitHubClientError);
      const message = error instanceof Error ? error.message : String(error);
      for (const sentinel of PRIVACY_SENTINELS) {
        assert.equal(message.includes(sentinel), false);
      }
      return true;
    },
  );
  scanUnknown(logger.buffer, "graphql failure logs", PRIVACY_SENTINELS);
});

test("missing --as-of value is rejected", async () => {
  await assert.rejects(
    () => main(["--internal-fetch-redact", "--as-of"]),
    /Missing --as-of value/,
  );
});

test("logger redacts sentinel strings even if a caller passes them", () => {
  const logger = createLogger({
    write: () => undefined,
    forbidden: [...PRIVACY_SENTINELS],
  });
  logger.info("debug PRIV_SENTINEL_REPO_9f3a");
  scanUnknown(logger.buffer, "forced logger", PRIVACY_SENTINELS);
});
