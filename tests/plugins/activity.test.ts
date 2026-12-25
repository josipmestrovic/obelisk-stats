import assert from "node:assert/strict";
import { test } from "node:test";
import { buildActivityCard } from "../../src/plugins/activity.js";
import { loadFixtureDataset } from "../helpers/pipeline.js";

test("activity exclude contributed_to keeps the first three rows", async () => {
  const { dataset, config } = await loadFixtureDataset({
    plugins: { activity: { exclude: ["contributed_to"] } },
  });
  const card = buildActivityCard(dataset, config);
  assert.deepEqual(
    card.items.map((item) => item.id),
    ["commits", "prs_opened", "issues_opened"],
  );
});

test("activity contributed_to is a count and never a repository name", async () => {
  const { dataset, config } = await loadFixtureDataset({
    include_private: true,
  });
  const card = buildActivityCard(dataset, config);
  const contributed = card.items.find((item) => item.id === "contributed_to");
  assert.equal(contributed?.value, 4);
  assert.equal(JSON.stringify(card).includes("PRIV_SENTINEL"), false);
});
