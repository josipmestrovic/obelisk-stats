import assert from "node:assert/strict";
import { test } from "node:test";
import { buildCommitsCard } from "../../src/plugins/commits.js";
import { loadFixtureDataset } from "../helpers/pipeline.js";

test("commits include-only avg_per_day hides the other rows", async () => {
  const { dataset, config } = await loadFixtureDataset({
    plugins: { commits: { include: ["avg_per_day"] } },
  });
  const card = buildCommitsCard(dataset, config);
  assert.equal(card.empty, false);
  assert.deepEqual(
    card.items.map((item) => item.id),
    ["avg_per_day"],
  );
});

test("default commits card shows three canonical rows", async () => {
  const { dataset, config } = await loadFixtureDataset();
  const card = buildCommitsCard(dataset, config);
  assert.deepEqual(
    card.items.map((item) => item.id),
    ["total_commits", "avg_per_day", "highest_day"],
  );
  assert.equal(card.items[0]?.value, 11);
  assert.equal(card.items[2]?.value, 7);
});
