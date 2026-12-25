import assert from "node:assert/strict";
import { test } from "node:test";
import { buildRepositoriesCard } from "../../src/plugins/repositories.js";
import { renderOutputs } from "../../src/render/index.js";
import { PRIVACY_SENTINELS } from "../../src/privacy/sentinels.js";
import { loadFixtureDataset } from "../helpers/pipeline.js";

test("repositories plugin output never contains private identifiers", async () => {
  const { dataset, config } = await loadFixtureDataset({
    include_private: true,
  });
  const card = buildRepositoriesCard(dataset, config);
  const json = JSON.stringify(card);
  for (const sentinel of PRIVACY_SENTINELS) {
    assert.equal(json.includes(sentinel), false);
  }
  assert.equal(
    card.cards.every((item) => item.nameWithOwner.includes("PRIV_SENTINEL") === false),
    true,
  );
});

test("rendered SVGs and snippet contain none of the sentinel strings", async () => {
  const { dataset, config } = await loadFixtureDataset({
    include_private: true,
    theme: "both",
  });
  const rendered = renderOutputs(dataset, config);
  const blob = `${JSON.stringify(rendered.files)}\n${rendered.snippet}`;
  for (const sentinel of PRIVACY_SENTINELS) {
    assert.equal(blob.includes(sentinel), false);
  }
});
