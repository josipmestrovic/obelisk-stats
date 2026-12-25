import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

function read(relativePath: string): string {
  return readFileSync(join(root, relativePath), "utf8");
}

test("schema stub parses as JSON and has $id", () => {
  const schema = JSON.parse(read("schema/obelisk.schema.json")) as {
    $id?: unknown;
  };
  assert.equal(typeof schema.$id, "string");
  assert.ok(String(schema.$id).length > 0);
});

test("schema stub names the Phase 1 config fields", () => {
  const raw = read("schema/obelisk.schema.json");
  for (const field of [
    "include",
    "exclude",
    "show_percentages",
    "groups",
    "exclude_repos",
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

test("CI workflow has no tag, release, or contents write", () => {
  const workflow = read(".github/workflows/ci.yml");
  assert.doesNotMatch(workflow, /git\s+tag/);
  assert.doesNotMatch(workflow, /gh\s+release/);
  assert.doesNotMatch(workflow, /contents:\s*write/);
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

test("Phase 1 sources contain no fetch, GraphQL, render, or commit logic", () => {
  const sources = [
    "src/cli.ts",
    "src/action.ts",
    "src/github/queries.ts",
    "src/github/index.ts",
    "src/privacy/index.ts",
    "src/plugins/index.ts",
    "src/render/index.ts",
  ]
    .map(read)
    .join("\n");
  assert.doesNotMatch(sources, /\bfetch\s*\(/);
  assert.doesNotMatch(sources, /api\.github\.com/);
  assert.doesNotMatch(sources, /\bquery\s+[A-Za-z]/);
  assert.doesNotMatch(sources, /<svg[\s>]/);
  assert.doesNotMatch(sources, /git\s+commit/);
});
