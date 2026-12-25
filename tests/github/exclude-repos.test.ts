import assert from "node:assert/strict";
import { test } from "node:test";
import { loadConfigFromUnknown } from "../../src/config/load.js";
import { createGitHubClient } from "../../src/github/client.js";
import { buildPluginAggregates } from "../../src/github/aggregates.js";
import { applyExcludeRepos } from "../../src/github/exclude-repos.js";
import {
  attachStarEvents,
  fetchRawDataset,
  fetchStarEvents,
} from "../../src/github/fetch.js";
import { remainingRepositoryIdsAfterGlobalExclude } from "../../src/github/exclude-repos.js";
import { runDataPipeline } from "../../src/cli.js";
import { createLogger } from "../../src/privacy/log.js";
import { createFixtureTransport } from "../fixtures/transport.js";
import { BASE_CONFIG, writeTempConfig } from "../helpers/config.js";

async function loadRaw() {
  const client = createGitHubClient(createFixtureTransport());
  const asOf = new Date("2026-06-15T12:00:00.000Z");
  const raw = await fetchRawDataset(client, "fixture-user", asOf);
  const loaded = loadConfigFromUnknown(BASE_CONFIG);
  const ids = remainingRepositoryIdsAfterGlobalExclude(raw, loaded.config);
  const stars = await fetchStarEvents(
    client,
    raw.repositories.filter((repository) => ids.includes(repository.id)),
    new Date("2026-06-15T12:00:00.000Z"),
  );
  return {
    raw: attachStarEvents(raw, stars.events, stars.countedRepositoryIds),
    asOf,
  };
}

test("global exclude_repos removes a public scratch repo from aggregates", async () => {
  const { raw } = await loadRaw();
  const baseline = loadConfigFromUnknown({
    ...BASE_CONFIG,
    include_private: false,
  });
  const excluded = loadConfigFromUnknown({
    ...BASE_CONFIG,
    include_private: false,
    exclude_repos: ["scratch-notes"],
  });

  const before = applyExcludeRepos(raw, baseline.config);
  const after = applyExcludeRepos(raw, excluded.config);
  const beforeAgg = buildPluginAggregates(
    before.slices.global,
    false,
    "UTC",
  );
  const afterAgg = buildPluginAggregates(after.slices.global, false, "UTC");

  assert.equal(beforeAgg.commitsTotal, 11);
  assert.equal(afterAgg.commitsTotal, 4);
  assert.equal(beforeAgg.languages.Shell, 250);
  assert.equal(afterAgg.languages.Shell, undefined);
  assert.ok(beforeAgg.calendar.some((day) => day.date === "2026-06-04"));
  assert.equal(
    afterAgg.calendar.some((day) => day.date === "2026-06-04"),
    false,
  );
  assert.equal(beforeAgg.starEvents.length, 4);
  assert.equal(afterAgg.starEvents.length, 3);
  assert.equal(beforeAgg.stars, 4);
  assert.equal(afterAgg.stars, 3);
  assert.equal(beforeAgg.ownedRemaining, 3);
  assert.equal(afterAgg.ownedRemaining, 2);
  assert.equal(after.global.matchedPublic.includes("fixture-user/scratch-notes"), true);
});

test("per-plugin exclude_repos removes a repo from languages only", async () => {
  const logger = createLogger({ write: () => undefined });
  const dataset = await runDataPipeline({
    configPath: writeTempConfig({
      ...BASE_CONFIG,
      plugins: {
        languages: { exclude_repos: ["scratch-notes"] },
      },
    }),
    asOf: "2026-06-15T12:00:00.000Z",
    transport: createFixtureTransport(),
    logger,
  });

  assert.equal(dataset.plugins.languages.languages.Shell, undefined);
  assert.equal(dataset.plugins.activity.activity.commits, 11);
  assert.equal(dataset.global.languages.Shell, 250);
});

test("bare exclude name resolves to user/name", async () => {
  const dataset = await runDataPipeline({
    configPath: writeTempConfig({
      ...BASE_CONFIG,
      exclude_repos: ["scratch-notes"],
    }),
    asOf: "2026-06-15T12:00:00.000Z",
    transport: createFixtureTransport(),
    logger: createLogger({ write: () => undefined }),
  });
  assert.deepEqual(dataset.exclude.matchedPublic, ["fixture-user/scratch-notes"]);
  assert.equal(dataset.global.commits.total, 4);
});
