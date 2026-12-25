import assert from "node:assert/strict";
import { test } from "node:test";
import { renderOutputs } from "../../src/render/index.js";
import { loadFixtureDataset } from "../helpers/pipeline.js";

test("two renders of the same fixture are byte-identical", async () => {
  const { dataset, config } = await loadFixtureDataset({ theme: "both" });
  const first = renderOutputs(dataset, config);
  const second = renderOutputs(dataset, config);
  assert.equal(JSON.stringify(first), JSON.stringify(second));
});

test("host TZ does not change snapshots because timezone comes from config", async () => {
  const previous = process.env.TZ;
  try {
    process.env.TZ = "America/Los_Angeles";
    const west = await loadFixtureDataset({
      timezone: "Europe/Zagreb",
      theme: "light",
    });
    const westSvg = renderOutputs(west.dataset, west.config).files[
      "calendar.light.svg"
    ];
    process.env.TZ = "UTC";
    const utc = await loadFixtureDataset({
      timezone: "Europe/Zagreb",
      theme: "light",
    });
    const utcSvg = renderOutputs(utc.dataset, utc.config).files[
      "calendar.light.svg"
    ];
    assert.equal(westSvg, utcSvg);
  } finally {
    if (previous === undefined) {
      delete process.env.TZ;
    } else {
      process.env.TZ = previous;
    }
  }
});
