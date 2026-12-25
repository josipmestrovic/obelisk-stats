import assert from "node:assert/strict";
import { test } from "node:test";
import { buildLanguagesCard } from "../../src/plugins/languages.js";
import { loadFixtureDataset } from "../helpers/pipeline.js";

test("languages groups sum sizes and disappear as separate rows", async () => {
  const { dataset, config } = await loadFixtureDataset({
    plugins: {
      languages: {
        groups: { "JS / TS": ["JavaScript", "TypeScript"] },
      },
    },
  });
  const card = buildLanguagesCard(dataset, config);
  const labels = card.items.map((item) => item.label);
  assert.equal(labels.includes("JS / TS"), true);
  assert.equal(labels.includes("JavaScript"), false);
  assert.equal(labels.includes("TypeScript"), false);
  const grouped = card.items.find((item) => item.label === "JS / TS");
  assert.equal(grouped?.size, 1600);
});

test("languages show_percentages false model has labels and ranks and no percent field", async () => {
  const { dataset, config } = await loadFixtureDataset({
    plugins: { languages: { show_percentages: false } },
  });
  const card = buildLanguagesCard(dataset, config);
  assert.equal(card.showPercentages, false);
  assert.equal(card.items.length > 0, true);
  for (const item of card.items) {
    assert.equal(typeof item.rank, "number");
    assert.equal(typeof item.label, "string");
    assert.equal("percent" in item, false);
  }
});

test("exclude_repos changes languages ranking", async () => {
  const baseline = await loadFixtureDataset();
  const excluded = await loadFixtureDataset({
    exclude_repos: ["scratch-notes"],
  });
  const before = buildLanguagesCard(baseline.dataset, baseline.config);
  const after = buildLanguagesCard(excluded.dataset, excluded.config);
  assert.equal(
    before.items.some((item) => item.label === "Shell"),
    true,
  );
  assert.equal(
    after.items.some((item) => item.label === "Shell"),
    false,
  );
});
