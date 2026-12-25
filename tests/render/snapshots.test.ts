import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { renderOutputs } from "../../src/render/index.js";
import { CARD_WIDTH, profileWidth } from "../../src/render/layout.js";
import { FOOTER_TEXT } from "../../src/render/footer.js";
import {
  PRIVACY_SENTINELS,
  assertNoSentinels,
} from "../../src/privacy/sentinels.js";
import { loadFixtureDataset } from "../helpers/pipeline.js";

const snapshotDir = join(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "snapshots",
);

function snapshotPath(name: string): string {
  return join(snapshotDir, name);
}

function assertSnapshot(name: string, content: string): void {
  mkdirSync(snapshotDir, { recursive: true });
  const path = snapshotPath(name);
  if (process.env.UPDATE_SNAPSHOTS === "1") {
    writeFileSync(path, content, "utf8");
  }
  assert.equal(existsSync(path), true, `missing snapshot ${name}`);
  const expected = readFileSync(path, "utf8");
  assert.equal(content, expected);
  assertNoSentinels(content, name, PRIVACY_SENTINELS);
}

function svgWidth(svg: string): number {
  const match = /<svg[^>]*\swidth="(\d+)"/.exec(svg);
  assert.ok(match?.[1]);
  return Number(match[1]);
}

test("default full cards, light and dark", async () => {
  const { dataset, config } = await loadFixtureDataset({
    theme: "both",
    columns: 2,
  });
  const rendered = renderOutputs(dataset, config);
  for (const theme of ["light", "dark"] as const) {
    for (const plugin of [
      "commits",
      "activity",
      "repositories",
      "community",
      "streaks",
      "achievements",
      "languages",
      "stargazers",
    ]) {
      const svg = rendered.files[`${plugin}.${theme}.svg`];
      assert.ok(svg);
      assert.equal(svgWidth(svg), CARD_WIDTH);
      assert.equal(svg.includes(FOOTER_TEXT), false);
      assertSnapshot(`${plugin}.${theme}.svg`, svg);
    }
    const calendar = rendered.files[`calendar.${theme}.svg`];
    assert.ok(calendar);
    assert.equal(svgWidth(calendar), profileWidth(2));
    assert.equal(calendar.includes(FOOTER_TEXT), false);
    assertSnapshot(`calendar.${theme}.svg`, calendar);
    const profile = rendered.files[`profile.${theme}.svg`];
    assert.ok(profile);
    assert.equal(profile.split(FOOTER_TEXT).length - 1, 1);
    assertSnapshot(`profile.${theme}.svg`, profile);
  }
});

test("commits filtered to avg_per_day", async () => {
  const { dataset, config } = await loadFixtureDataset({
    theme: "light",
    plugins: { commits: { include: ["avg_per_day"] } },
  });
  const svg = renderOutputs(dataset, config).files["commits.light.svg"];
  assert.ok(svg);
  assert.equal(svg.includes("Average per day"), true);
  assert.equal(svg.includes("Total commits"), false);
  assert.equal(svg.includes("Highest day"), false);
  assertSnapshot("commits.avg_per_day.light.svg", svg);
});

test("activity without contributed_to", async () => {
  const { dataset, config } = await loadFixtureDataset({
    theme: "light",
    plugins: { activity: { exclude: ["contributed_to"] } },
  });
  const svg = renderOutputs(dataset, config).files["activity.light.svg"];
  assert.ok(svg);
  assert.equal(svg.includes("Contributed to"), false);
  assertSnapshot("activity.no_contributed_to.light.svg", svg);
});

test("languages with percentages and bars", async () => {
  const { dataset, config } = await loadFixtureDataset({ theme: "light" });
  const svg = renderOutputs(dataset, config).files["languages.light.svg"];
  assert.ok(svg);
  assert.equal(svg.includes("%"), true);
  assert.equal(svg.includes("share-bar"), true);
  assertSnapshot("languages.percentages.light.svg", svg);
});

test("languages with show_percentages false has no percent character and still draws color bars", async () => {
  const { dataset, config } = await loadFixtureDataset({
    theme: "light",
    plugins: { languages: { show_percentages: false } },
  });
  const svg = renderOutputs(dataset, config).files["languages.light.svg"];
  assert.ok(svg);
  assert.equal(svg.includes("%"), false);
  assert.equal(svg.includes("share-bar"), true);
  assert.equal(svg.includes("1. "), false);
  assertSnapshot("languages.no_percentages.light.svg", svg);
});

test("languages with JS / TS group", async () => {
  const { dataset, config } = await loadFixtureDataset({
    theme: "light",
    plugins: {
      languages: { groups: { "JS / TS": ["JavaScript", "TypeScript"] } },
    },
  });
  const svg = renderOutputs(dataset, config).files["languages.light.svg"];
  assert.ok(svg);
  assert.equal(svg.includes("JS / TS"), true);
  assert.equal(svg.includes("JavaScript"), false);
  assert.equal(svg.includes("TypeScript"), false);
  assertSnapshot("languages.grouped.light.svg", svg);
});

test("languages grouped and no percentages", async () => {
  const { dataset, config } = await loadFixtureDataset({
    theme: "light",
    plugins: {
      languages: {
        show_percentages: false,
        groups: { "JS / TS": ["JavaScript", "TypeScript"] },
      },
    },
  });
  const svg = renderOutputs(dataset, config).files["languages.light.svg"];
  assert.ok(svg);
  assert.equal(svg.includes("JS / TS"), true);
  assert.equal(svg.includes("%"), false);
  assert.equal(svg.includes("share-bar"), true);
  assertSnapshot("languages.grouped_no_percentages.light.svg", svg);
});

test("calendar isometric", async () => {
  const { dataset, config } = await loadFixtureDataset({
    theme: "light",
    plugins: { calendar: { style: "isometric" } },
  });
  const svg = renderOutputs(dataset, config).files["calendar.light.svg"];
  assert.ok(svg);
  assert.equal(svg.includes("<polygon "), true);
  const polygons = [...svg.matchAll(/<polygon /g)];
  assert.equal(polygons.length, 53 * 7 * 3);
  const sideSpans = [...svg.matchAll(/<polygon points="([^"]+)"/g)].map((match) => {
    const ys = (match[1] ?? "")
      .split(" ")
      .map((pair) => Number(pair.split(",")[1]));
    return Math.max(...ys) - Math.min(...ys);
  });
  assert.equal(Math.max(...sideSpans) > 16, true);
  assertSnapshot("calendar.isometric.light.svg", svg);
});

test("repositories cards with a public repo and a private sentinel repo that must not appear", async () => {
  const { dataset, config } = await loadFixtureDataset({
    include_private: true,
    theme: "light",
  });
  const svg = renderOutputs(dataset, config).files["repositories.light.svg"];
  assert.ok(svg);
  assert.equal(svg.includes("fixture-user/public-hello"), true);
  for (const sentinel of PRIVACY_SENTINELS) {
    assert.equal(svg.includes(sentinel), false);
  }
  assertSnapshot("repositories.private_sentinel.light.svg", svg);
});

test("combined profile snippet markdown", async () => {
  const { dataset, config } = await loadFixtureDataset({
    user: "fixture-user",
    theme: "both",
  });
  const snippet = renderOutputs(dataset, config).snippet;
  assert.equal(snippet.includes("<!-- OBELISK:START -->"), true);
  assert.equal(snippet.includes("<!-- OBELISK:END -->"), true);
  assert.equal(
    snippet.includes(
      "https://raw.githubusercontent.com/fixture-user/fixture-user/metrics/profile.light.svg",
    ),
    true,
  );
  assertSnapshot("profile.snippet.md", snippet);
});
