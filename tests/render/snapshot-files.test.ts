import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import {
  PRIVACY_SENTINELS,
  assertNoSentinels,
} from "../../src/privacy/sentinels.js";

const snapshotDir = join(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "snapshots",
);

test("every committed snapshot and snippet contains none of the privacy sentinel strings", () => {
  const files = readdirSync(snapshotDir).sort((left, right) =>
    left.localeCompare(right),
  );
  assert.equal(files.length > 0, true);
  for (const file of files) {
    const content = readFileSync(join(snapshotDir, file), "utf8");
    assertNoSentinels(content, file, PRIVACY_SENTINELS);
  }
});
