import assert from "node:assert/strict";
import { test } from "node:test";
import { buildRepositoriesCard } from "../../src/plugins/repositories.js";
import { buildStargazersCard } from "../../src/plugins/stargazers.js";
import { createGitHubClient } from "../../src/github/client.js";
import { fetchRawDataset } from "../../src/github/fetch.js";
import { repositoryCountsTowardStars } from "../../src/github/star-scope.js";
import { createFixtureTransport, type RecordedCall } from "../fixtures/transport.js";
import { loadFixtureDataset } from "../helpers/pipeline.js";

test("owned non-fork repositories count toward stars and forks", () => {
  assert.equal(
    repositoryCountsTowardStars({ owned: true, isFork: false }, true),
    true,
  );
  assert.equal(
    repositoryCountsTowardStars({ owned: true, isFork: true }, true),
    false,
  );
  assert.equal(
    repositoryCountsTowardStars({ owned: true, isFork: true }, false),
    true,
  );
  assert.equal(
    repositoryCountsTowardStars({ owned: false, isFork: false }, false),
    false,
  );
});

test("default exclude_forks omits owned forks and contributed high-star repositories", async () => {
  const { dataset, config } = await loadFixtureDataset();
  const repositories = buildRepositoriesCard(dataset, config);
  const stars = repositories.items.find((item) => item.id === "stars");
  const forks = repositories.items.find((item) => item.id === "forks");
  const ownedPublic = repositories.items.find((item) => item.id === "owned_public");
  const stargazers = buildStargazersCard(dataset, config);
  assert.equal(ownedPublic?.value, 3);
  assert.equal(stars?.value, 4);
  assert.equal(forks?.value, 1);
  assert.equal(stargazers.total, 4);
  assert.equal(dataset.plugins.achievements.achievements.stars, 4);
  assert.equal(
    dataset.global.repositories.some(
      (repository) =>
        repository.visibility === "public" &&
        repository.nameWithOwner === "fixture-user/forked-hello",
    ),
    true,
  );
  assert.equal(
    dataset.global.repositories.some(
      (repository) =>
        repository.visibility === "public" &&
        repository.nameWithOwner === "other-org/advisory-fixture",
    ),
    true,
  );
});

test("exclude_forks false counts owned fork stars and forks but still ignores contributed repositories", async () => {
  const { dataset, config } = await loadFixtureDataset({
    exclude_forks: false,
  });
  const repositories = buildRepositoriesCard(dataset, config);
  const stars = repositories.items.find((item) => item.id === "stars");
  const forks = repositories.items.find((item) => item.id === "forks");
  const ownedPublic = repositories.items.find((item) => item.id === "owned_public");
  const stargazers = buildStargazersCard(dataset, config);

  assert.equal(ownedPublic?.value, 3);
  assert.equal(stars?.value, 11);
  assert.equal(forks?.value, 3);
  assert.equal(stargazers.total, 11);
});

test("star-event fetch skips contributed repositories and owned forks by default", async () => {
  const calls: RecordedCall[] = [];
  const { runDataPipeline } = await import("../../src/cli.js");
  const { writeTempConfig, BASE_CONFIG } = await import("../helpers/config.js");
  const { createLogger } = await import("../../src/privacy/log.js");
  await runDataPipeline({
    configPath: writeTempConfig(BASE_CONFIG),
    asOf: "2026-06-15T12:00:00.000Z",
    transport: createFixtureTransport({ calls }),
    logger: createLogger({ write: () => undefined }),
  });
  const starIds = calls
    .filter((call) => call.operation === "RepositoryStargazers")
    .map((call) => call.variables.id);
  assert.equal(starIds.includes("R_public_hello"), true);
  assert.equal(starIds.includes("R_scratch"), true);
  assert.equal(starIds.includes("R_owned_fork"), false);
  assert.equal(starIds.includes("R_public_lib"), false);
  assert.equal(starIds.includes("R_advisory_fixture"), false);
});

test("include_private lets a private owned non-fork change star totals only", async () => {
  const publicOnly = await loadFixtureDataset({ include_private: false });
  const withPrivate = await loadFixtureDataset({ include_private: true });
  assert.equal(publicOnly.dataset.plugins.repositories.repositoriesSummary.stars, 4);
  assert.equal(withPrivate.dataset.plugins.repositories.repositoriesSummary.stars, 6);
  const json = JSON.stringify(withPrivate.dataset);
  assert.equal(json.includes("PRIV_SENTINEL"), false);
});

test("contributed fixture repository is present in the raw dataset", async () => {
  const client = createGitHubClient(createFixtureTransport());
  const raw = await fetchRawDataset(
    client,
    "fixture-user",
    new Date("2026-06-15T12:00:00.000Z"),
  );
  const advisory = raw.repositories.find(
    (repository) => repository.id === "R_advisory_fixture",
  );
  const fork = raw.repositories.find(
    (repository) => repository.id === "R_owned_fork",
  );
  assert.equal(advisory?.owned, false);
  assert.equal(advisory?.stargazerCount, 2500);
  assert.equal(advisory?.forkCount, 900);
  assert.equal(fork?.owned, true);
  assert.equal(fork?.isFork, true);
});
