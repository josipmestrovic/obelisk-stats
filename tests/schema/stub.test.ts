import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

function read(relativePath: string): string {
  return readFileSync(join(root, relativePath), "utf8");
}

test("schema parses as JSON and has $id", () => {
  const schema = JSON.parse(read("schema/obelisk.schema.json")) as {
    $id?: unknown;
    additionalProperties?: unknown;
  };
  assert.equal(typeof schema.$id, "string");
  assert.ok(String(schema.$id).length > 0);
  assert.equal(schema.additionalProperties, false);
});

test("schema names the config fields", () => {
  const raw = read("schema/obelisk.schema.json");
  for (const field of [
    "include",
    "exclude",
    "show_percentages",
    "groups",
    "exclude_repos",
    "exclude_forks",
  ]) {
    assert.match(raw, new RegExp(`"${field}"`));
  }
});

test("package.json engines require Node >=20", () => {
  const pkg = JSON.parse(read("package.json")) as {
    engines?: { node?: string };
  };
  assert.equal(pkg.engines?.node, ">=20");
});

test("CI workflow has no tag, release, contents write, or live token", () => {
  const workflow = read(".github/workflows/ci.yml");
  assert.doesNotMatch(workflow, /git\s+tag/);
  assert.doesNotMatch(workflow, /gh\s+release/);
  assert.doesNotMatch(workflow, /contents:\s*write/);
  assert.doesNotMatch(workflow, /OBELISK_TOKEN/);
  assert.doesNotMatch(workflow, /secrets\./);
});

test("action source build installs the compiler even when NODE_ENV is production", () => {
  const action = read("action.yml");
  assert.match(action, /npm ci --include=dev/);
});

test("action refuses a prebuilt run when compiled output is absent", () => {
  const action = read("action.yml");
  assert.match(action, /build_from_source != 'true'/);
  assert.match(action, /dist\/action\.js is missing/);
});

test("sources contain GraphQL operations and keep commit tokens off the data path", () => {
  assert.match(read("src/github/queries.ts"), /query ViewerAndUser/);
  assert.match(read("src/output/commit.ts"), /commit/);
  assert.doesNotMatch(read("src/action.ts"), /api\.github\.com/);
  assert.doesNotMatch(read("src/cli.ts"), /GITHUB_TOKEN/);
});
