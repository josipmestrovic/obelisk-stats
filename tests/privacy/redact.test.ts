import assert from "node:assert/strict";
import { test } from "node:test";
import { runDataPipeline } from "../../src/cli.js";
import { createLogger } from "../../src/privacy/log.js";
import { PRIVACY_SENTINELS, scanUnknown } from "../../src/privacy/sentinels.js";
import { createFixtureTransport } from "../fixtures/transport.js";
import { BASE_CONFIG, writeTempConfig } from "../helpers/config.js";

test("include_private false drops private numeric contribution as well", async () => {
  const dataset = await runDataPipeline({
    configPath: writeTempConfig({ ...BASE_CONFIG, include_private: false }),
    asOf: "2026-06-15T12:00:00.000Z",
    transport: createFixtureTransport(),
    logger: createLogger({ write: () => undefined }),
  });
  assert.equal(dataset.global.commits.total, 11);
  assert.equal(dataset.global.languages.Python, undefined);
  assert.equal(
    dataset.global.repositories.some(
      (repository) => repository.visibility === "private",
    ),
    false,
  );
  scanUnknown(dataset, "redacted dataset", PRIVACY_SENTINELS);
});

test("include_private false ignores private-only languages in group collision checks", async () => {
  const dataset = await runDataPipeline({
    configPath: writeTempConfig({
      ...BASE_CONFIG,
      include_private: false,
      plugins: {
        languages: {
          groups: { Python: ["Rust"] },
        },
      },
    }),
    asOf: "2026-06-15T12:00:00.000Z",
    transport: createFixtureTransport(),
    logger: createLogger({ write: () => undefined }),
  });
  assert.equal(dataset.global.languages.Python, undefined);
});

test("include_private true keeps private numeric contribution and still drops identifiers", async () => {
  const dataset = await runDataPipeline({
    configPath: writeTempConfig({ ...BASE_CONFIG, include_private: true }),
    asOf: "2026-06-15T12:00:00.000Z",
    transport: createFixtureTransport(),
    logger: createLogger({ write: () => undefined }),
  });
  assert.equal(dataset.global.commits.total, 15);
  assert.equal(dataset.global.languages.Python, 800);
  const privateRepos = dataset.global.repositories.filter(
    (repository) => repository.visibility === "private",
  );
  assert.equal(privateRepos.length, 1);
  assert.equal(privateRepos[0]?.visibility, "private");
  assert.equal(
    "nameWithOwner" in (privateRepos[0] ?? {}),
    false,
  );
  scanUnknown(dataset, "redacted dataset", PRIVACY_SENTINELS);
});
