import assert from "node:assert/strict";
import { test } from "node:test";
import { filterItems } from "../../src/plugins/filter-items.js";

const CANONICAL = ["total_commits", "avg_per_day", "highest_day"] as const;

test("neither include nor exclude shows canonical order", () => {
  assert.deepEqual(filterItems(CANONICAL, undefined, undefined), [
    "total_commits",
    "avg_per_day",
    "highest_day",
  ]);
});

test("include wins over exclude and keeps include order", () => {
  assert.deepEqual(
    filterItems(CANONICAL, ["avg_per_day", "total_commits"], ["avg_per_day"]),
    ["avg_per_day", "total_commits"],
  );
});

test("exclude keeps remaining items in canonical order", () => {
  assert.deepEqual(filterItems(CANONICAL, undefined, ["highest_day"]), [
    "total_commits",
    "avg_per_day",
  ]);
});
