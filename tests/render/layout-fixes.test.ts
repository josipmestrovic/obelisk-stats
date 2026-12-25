import assert from "node:assert/strict";
import { test } from "node:test";
import { buildAllPluginCards } from "../../src/plugins/index.js";
import { renderCalendarCard } from "../../src/render/cards/calendar.js";
import { renderLanguagesCard } from "../../src/render/cards/languages.js";
import { renderProfileCard } from "../../src/render/cards/profile.js";
import { renderRepositoriesCard } from "../../src/render/cards/repositories.js";
import { renderStargazersCard } from "../../src/render/cards/stargazers.js";
import { CARD_PADDING } from "../../src/render/layout.js";
import { loadFixtureDataset } from "../helpers/pipeline.js";
import { buildCalendarCard } from "../../src/plugins/calendar.js";

test("long language labels are truncated before the share bars", () => {
  const svg = renderLanguagesCard(
    {
      plugin: "languages",
      title: "Languages",
      empty: false,
      emptyMessage: null,
      showPercentages: true,
      items: [
        {
          rank: 1,
          label: "Very Long Group Label Name Here!!",
          size: 100,
          percent: 100,
        },
      ],
    },
    "light",
  );
  assert.equal(svg.includes("Very Long Group Label Name Here!!"), false);
  assert.equal(svg.includes("…"), true);
  assert.equal(svg.includes("share-bar"), true);
});

test("repository star and fork counts stay separated for large totals", () => {
  const svg = renderRepositoriesCard(
    {
      plugin: "repositories",
      title: "Repositories",
      empty: false,
      emptyMessage: null,
      items: [],
      cards: [
        {
          name: "big",
          nameWithOwner: "fixture-user/big",
          description: "Large counts",
          url: "https://github.com/fixture-user/big",
          stars: 1234567,
          forks: 89012,
          language: "TypeScript",
        },
      ],
    },
    "light",
  );
  const stars = /<text x="([^"]+)"[^>]*>1,234,567<\/text>/.exec(svg);
  const forks = /<text x="([^"]+)"[^>]*>89,012 forks<\/text>/.exec(svg);
  assert.ok(stars?.[1]);
  assert.ok(forks?.[1]);
  const starsRight = Number(stars[1]);
  const forksRight = Number(forks[1]);
  const forksWidth = "89,012 forks".length * 7;
  assert.equal(starsRight + 8 <= forksRight - forksWidth, true);
});

test("flat calendar stays inside the card padding on a 495-pixel card", async () => {
  const { dataset, config } = await loadFixtureDataset({
    columns: 1,
    plugins: { calendar: { style: "flat" } },
  });
  const svg = renderCalendarCard(buildCalendarCard(dataset, config), "light", 495);
  const rights = [...svg.matchAll(/<rect x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)"/g)]
    .filter((match) => Number(match[3]) < 20)
    .map((match) => Number(match[1]) + Number(match[3]));
  assert.equal(rights.length > 0, true);
  assert.equal(Math.max(...rights) <= 495 - CARD_PADDING, true);
});

test("one-column profile places the next card below the calendar", async () => {
  const { dataset, config } = await loadFixtureDataset({
    columns: 1,
    theme: "light",
  });
  const models = buildAllPluginCards(dataset, config);
  const profile = renderProfileCard(models, "light", 1);
  const calendar = renderCalendarCard(
    models.find((model) => model.plugin === "calendar")!,
    "light",
    495,
  );
  const calendarHeight = Number(/height="([^"]+)"/.exec(calendar)?.[1]);
  const embeds = [...profile.matchAll(/<svg x="[^"]+" y="([^"]+)"[^>]*aria-label="([^"]+)"/g)];
  const calendarEmbed = embeds.find((match) => match[2] === "Calendar");
  const stargazersEmbed = embeds.find((match) => match[2] === "Stargazers");
  assert.ok(calendarEmbed?.[1]);
  assert.ok(stargazersEmbed?.[1]);
  assert.equal(
    Number(stargazersEmbed[1]) >= Number(calendarEmbed[1]) + calendarHeight,
    true,
  );
  const profileHeight = Number(/height="([^"]+)"/.exec(profile)?.[1]);
  assert.equal(
    profileHeight >= Number(calendarEmbed[1]) + calendarHeight,
    true,
  );
});

test("one-month sparkline draws a visible line", () => {
  const svg = renderStargazersCard(
    {
      plugin: "stargazers",
      title: "Stargazers",
      empty: false,
      emptyMessage: null,
      showTotal: true,
      showSparkline: true,
      total: 3,
      sparkline: [3],
    },
    "light",
  );
  const points = /<polyline points="([^"]+)"/.exec(svg)?.[1] ?? "";
  assert.equal(points.trim().split(/\s+/).length >= 2, true);
});
