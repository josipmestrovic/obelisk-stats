import assert from "node:assert/strict";
import { test } from "node:test";
import {
  ACHIEVEMENT_THRESHOLDS,
  rankForValue,
  type AchievementId,
} from "../../src/plugins/achievements-thresholds.js";

const IDS = Object.keys(ACHIEVEMENT_THRESHOLDS) as AchievementId[];

test("achievements thresholds at each boundary", () => {
  for (const id of IDS) {
    const thresholds = ACHIEVEMENT_THRESHOLDS[id];
    assert.equal(rankForValue(id, thresholds.C - 1), null);
    assert.equal(rankForValue(id, thresholds.C), "C");
    assert.equal(rankForValue(id, thresholds.B - 1), "C");
    assert.equal(rankForValue(id, thresholds.B), "B");
    assert.equal(rankForValue(id, thresholds.A - 1), "B");
    assert.equal(rankForValue(id, thresholds.A), "A");
    assert.equal(rankForValue(id, thresholds.S - 1), "A");
    assert.equal(rankForValue(id, thresholds.S), "S");
  }
});
