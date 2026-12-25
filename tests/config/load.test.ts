import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { loadConfigFromUnknown, loadConfigFromYaml } from "../../src/config/load.js";
import { ConfigNormalizationError } from "../../src/config/normalize.js";
import { ConfigValidationError } from "../../src/config/validate.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

test("accepts the example YAML", () => {
  const yaml = readFileSync(join(root, "examples", "obelisk.yml"), "utf8");
  const loaded = loadConfigFromYaml(yaml);
  assert.equal(loaded.config.user, "josipmestrovic");
  assert.equal(loaded.config.timezone, "Europe/Zagreb");
  assert.equal(loaded.config.plugins.languages.showPercentages, false);
  assert.equal(loaded.config.excludeForks, true);
  assert.deepEqual(loaded.config.plugins.commits.include, ["avg_per_day"]);
  assert.deepEqual(loaded.config.excludeRepos, [
    "josipmestrovic/josipmestrovic",
    "josipmestrovic/obelisk-stats",
  ]);
});

test("rejects unknown plugin keys and unknown item ids", () => {
  assert.throws(
    () =>
      loadConfigFromUnknown({
        user: "fixture-user",
        plugins: { unknown_plugin: {} },
      }),
    ConfigValidationError,
  );
  assert.throws(
    () =>
      loadConfigFromUnknown({
        user: "fixture-user",
        plugins: { commits: { include: ["not_a_real_item"] } },
      }),
    ConfigValidationError,
  );
});

test("rejects empty include", () => {
  assert.throws(
    () =>
      loadConfigFromUnknown({
        user: "fixture-user",
        plugins: { commits: { include: [] } },
      }),
    ConfigValidationError,
  );
});

test("accepts both include and exclude and normalize keeps include", () => {
  const loaded = loadConfigFromUnknown({
    user: "fixture-user",
    plugins: {
      commits: {
        include: ["avg_per_day"],
        exclude: ["highest_day"],
      },
    },
  });
  assert.deepEqual(loaded.config.plugins.commits.include, ["avg_per_day"]);
  assert.equal(loaded.config.plugins.commits.exclude, undefined);
  assert.ok(
    loaded.warnings.some((warning) => warning.includes("include wins")),
  );
});

test("rejects a language listed in two groups", () => {
  assert.throws(
    () =>
      loadConfigFromUnknown({
        user: "fixture-user",
        plugins: {
          languages: {
            groups: {
              "JS / TS": ["JavaScript", "TypeScript"],
              Web: ["JavaScript"],
            },
          },
        },
      }),
    ConfigNormalizationError,
  );
});

test("defaulting: omitted filters mean show-all; omitted show_percentages means true", () => {
  const loaded = loadConfigFromUnknown({ user: "fixture-user" });
  assert.equal(loaded.config.includePrivate, false);
  assert.equal(loaded.config.timezone, "UTC");
  assert.equal(loaded.config.theme, "both");
  assert.equal(loaded.config.columns, 2);
  assert.deepEqual(loaded.config.excludeRepos, []);
  assert.equal(loaded.config.plugins.commits.include, undefined);
  assert.equal(loaded.config.plugins.commits.exclude, undefined);
  assert.equal(loaded.config.plugins.languages.showPercentages, true);
  assert.equal(loaded.config.plugins.languages.top, 8);
  assert.equal(loaded.config.plugins.calendar.style, "isometric");
  assert.equal(loaded.config.excludeForks, true);
  assert.equal(loaded.config.output.branch, "metrics");
  assert.equal(loaded.config.output.commitMessage, "Update Obelisk stats");
});

test("exclude_forks false is preserved and non-boolean values fail schema validation", () => {
  const loaded = loadConfigFromUnknown({
    user: "fixture-user",
    exclude_forks: false,
  });
  assert.equal(loaded.config.excludeForks, false);
  assert.throws(
    () =>
      loadConfigFromUnknown({
        user: "fixture-user",
        exclude_forks: "yes",
      }),
    ConfigValidationError,
  );
});

test("bare exclude_repos names normalize to user/name", () => {
  const loaded = loadConfigFromUnknown({
    user: "fixture-user",
    exclude_repos: ["scratch-notes"],
  });
  assert.deepEqual(loaded.config.excludeRepos, ["fixture-user/scratch-notes"]);
  assert.deepEqual(loaded.config.plugins.activity.excludeRepos, [
    "fixture-user/scratch-notes",
  ]);
});
