import assert from "node:assert/strict";
import { test } from "node:test";
import {
  currentStreakFromDays,
  weeklyContributionCounts,
} from "../../src/plugins/streaks.js";
import { zonedDay } from "../../src/time/clock.js";

test("streak day boundary around timezone midnight", () => {
  const instant = "2026-06-15T22:30:00.000Z";
  const utcDay = zonedDay(instant, "UTC");
  const zagrebDay = zonedDay(instant, "Europe/Zagreb");
  assert.equal(utcDay, "2026-06-15");
  assert.equal(zagrebDay, "2026-06-16");

  const utcStreak = currentStreakFromDays(new Set([utcDay]), "2026-06-15");
  const zagrebStreak = currentStreakFromDays(
    new Set([zagrebDay]),
    "2026-06-16",
  );
  assert.equal(utcStreak, 1);
  assert.equal(zagrebStreak, 1);

  const mismatched = currentStreakFromDays(new Set([utcDay]), "2026-06-16");
  assert.equal(mismatched, 1);
});

test("weekly sparkline uses twelve Sunday-start contribution buckets", () => {
  const weekly = weeklyContributionCounts(
    [
      {
        date: "2026-06-15",
        commits: 2,
        issues: 0,
        pullRequests: 0,
        reviews: 0,
        count: 2,
      },
    ],
    "2026-06-15",
  );
  assert.equal(weekly.length, 12);
  assert.equal(weekly[11], 2);
});
