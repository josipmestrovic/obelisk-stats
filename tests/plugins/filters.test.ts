import assert from "node:assert/strict";
import { test } from "node:test";
import { buildAchievementsCard } from "../../src/plugins/achievements.js";
import { buildCommunityCard } from "../../src/plugins/community.js";
import { buildRepositoriesCard } from "../../src/plugins/repositories.js";
import { buildStargazersCard } from "../../src/plugins/stargazers.js";
import { buildStreaksCard } from "../../src/plugins/streaks.js";
import { loadFixtureDataset } from "../helpers/pipeline.js";

test("repositories include/exclude selects summary rows and cards", async () => {
  const included = await loadFixtureDataset({
    plugins: { repositories: { include: ["stars", "cards"] } },
  });
  const includedCard = buildRepositoriesCard(included.dataset, included.config);
  assert.deepEqual(
    includedCard.items.map((item) => item.id),
    ["stars"],
  );
  assert.equal(includedCard.cards.length > 0, true);

  const excluded = await loadFixtureDataset({
    plugins: { repositories: { exclude: ["cards"] } },
  });
  const excludedCard = buildRepositoriesCard(excluded.dataset, excluded.config);
  assert.deepEqual(
    excludedCard.items.map((item) => item.id),
    ["owned_public", "stars", "forks"],
  );
  assert.equal(excludedCard.cards.length, 0);
});

test("community include/exclude selects rows", async () => {
  const { dataset, config } = await loadFixtureDataset({
    plugins: { community: { include: ["followers"] } },
  });
  const card = buildCommunityCard(dataset, config);
  assert.deepEqual(
    card.items.map((item) => item.id),
    ["followers"],
  );
});

test("streaks include/exclude selects rows", async () => {
  const { dataset, config } = await loadFixtureDataset({
    plugins: { streaks: { exclude: ["active_days"] } },
  });
  const card = buildStreaksCard(dataset, config);
  assert.deepEqual(
    card.items.map((item) => item.id),
    ["current_streak", "longest_streak"],
  );
});

test("achievements include/exclude selects badges", async () => {
  const { dataset, config } = await loadFixtureDataset({
    plugins: { achievements: { include: ["followers", "languages"] } },
  });
  const card = buildAchievementsCard(dataset, config);
  assert.deepEqual(
    card.items.map((item) => item.id),
    ["followers", "languages"],
  );
});

test("stargazers include/exclude selects total and sparkline", async () => {
  const { dataset, config } = await loadFixtureDataset({
    plugins: { stargazers: { include: ["total"] } },
  });
  const card = buildStargazersCard(dataset, config);
  assert.equal(card.showTotal, true);
  assert.equal(card.showSparkline, false);
});

test("community totals stay independent of exclude_repos", async () => {
  const baseline = await loadFixtureDataset();
  const excluded = await loadFixtureDataset({
    exclude_repos: ["scratch-notes"],
  });
  assert.deepEqual(
    buildCommunityCard(baseline.dataset, baseline.config).items,
    buildCommunityCard(excluded.dataset, excluded.config).items,
  );
});
