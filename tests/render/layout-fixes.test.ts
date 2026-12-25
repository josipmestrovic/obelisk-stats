import assert from "node:assert/strict";
import { test } from "node:test";
import { buildAllPluginCards } from "../../src/plugins/index.js";
import { renderCalendarCard } from "../../src/render/cards/calendar.js";
import { renderLanguagesCard } from "../../src/render/cards/languages.js";
import { renderProfileCard } from "../../src/render/cards/profile.js";
import { renderRepositoriesCard } from "../../src/render/cards/repositories.js";
import { renderCommitsCard } from "../../src/render/cards/commits.js";
import { renderStargazersCard } from "../../src/render/cards/stargazers.js";
import { renderStreaksCard } from "../../src/render/cards/streaks.js";
import { CARD_PADDING } from "../../src/render/layout.js";
import { loadFixtureDataset } from "../helpers/pipeline.js";
import { buildCalendarCard } from "../../src/plugins/calendar.js";

test("commits strip stays balanced for one, two, and three metrics", () => {
  const items = [
    { id: "total_commits" as const, label: "Total commits", value: 1874, kind: "integer" as const },
    { id: "avg_per_day" as const, label: "Average per day", value: 3.02, kind: "average" as const },
    { id: "highest_day" as const, label: "Highest day", value: 41, kind: "integer" as const },
  ];
  for (const count of [1, 2, 3]) {
    const svg = renderCommitsCard(
      {
        plugin: "commits",
        title: "Commits",
        empty: false,
        emptyMessage: null,
        items: items.slice(0, count),
      },
      "light",
    );
    const centers = [...svg.matchAll(/text-anchor="middle">([^<]+)<\/text>/g)].map(
      (match) => match[1],
    );
    assert.equal(centers.length >= count * 2, true);
    assert.equal(svg.includes("made with Obelisk"), false);
  }
});

test("streaks card shows hero day labels and a weekly area sparkline", () => {
  const svg = renderStreaksCard(
    {
      plugin: "streaks",
      title: "Streaks",
      empty: false,
      emptyMessage: null,
      items: [
        { id: "current_streak", label: "Current streak", value: 34 },
        { id: "longest_streak", label: "Longest streak", value: 34 },
        { id: "active_days", label: "Active days", value: 85 },
      ],
      currentStreak: 34,
      longestStreak: 34,
      activeDays: 85,
      weekly: [10, 12, 9, 20, 18, 22, 30, 28, 40, 36, 44, 41],
      weekTotal: 41,
    },
    "light",
  );
  assert.equal(svg.includes("34 days"), true);
  assert.equal(svg.includes("contributions / week"), true);
  assert.equal(svg.includes("linearGradient"), true);
  assert.equal(svg.includes("made with Obelisk"), false);
});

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

test("one-column profile places the calendar after stargazers", async () => {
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
    Number(calendarEmbed[1]) >= Number(stargazersEmbed[1]),
    true,
  );
  const profileHeight = Number(/height="([^"]+)"/.exec(profile)?.[1]);
  assert.equal(
    profileHeight >= Number(calendarEmbed[1]) + calendarHeight,
    true,
  );
});

test("two-column profile pairs cards at equal height and keeps one footer", async () => {
  const { dataset, config } = await loadFixtureDataset({
    columns: 2,
    theme: "light",
  });
  const models = buildAllPluginCards(dataset, config);
  const profile = renderProfileCard(models, "light", 2);
  const embeds = [
    ...profile.matchAll(
      /<svg x="([^"]+)" y="([^"]+)"[^>]*width="([^"]+)" height="([^"]+)"[^>]*aria-label="([^"]+)"/g,
    ),
  ];
  const commits = embeds.find((match) => match[5] === "Commits");
  const activity = embeds.find((match) => match[5] === "Activity");
  const calendar = embeds.find((match) => match[5] === "Calendar");
  const stargazers = embeds.find((match) => match[5] === "Stargazers");
  assert.ok(commits?.[2] && activity?.[2] && calendar?.[2] && stargazers?.[2]);
  assert.equal(commits[2], activity[2]);
  assert.equal(commits[4], activity[4]);
  assert.equal(Number(calendar[2]) > Number(stargazers[2]), true);
  assert.equal(profile.split("made with Obelisk").length - 1, 1);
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
  assert.equal(svg.includes("linearGradient"), true);
});
