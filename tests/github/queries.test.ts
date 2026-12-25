import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { GRAPHQL_OPERATIONS } from "../../src/github/queries.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

test("every query string is a constant without template interpolation of config values", () => {
  const source = readFileSync(join(root, "src", "github", "queries.ts"), "utf8");
  assert.doesNotMatch(source, /\$\{/);
  assert.doesNotMatch(source, /config\./);
  assert.doesNotMatch(source, /\+\s*(login|user|owner|name|token)/);
  for (const [name, query] of Object.entries(GRAPHQL_OPERATIONS)) {
    assert.match(query, new RegExp(`query ${name}\\b`));
    assert.doesNotMatch(query, /\$\{/);
  }
});

test("planned operations are all present as static strings", () => {
  assert.deepEqual(Object.keys(GRAPHQL_OPERATIONS).sort(), [
    "ContributedRepositories",
    "ContributionWindow",
    "ContributionWindowPage",
    "OwnedRepositories",
    "RepositoryLanguages",
    "RepositoryStargazers",
    "ViewerAndUser",
  ]);
});
