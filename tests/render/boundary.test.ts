import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const renderRoot = join(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "..",
  "src",
  "render",
);

function walk(dir: string): string[] {
  const entries = readdirSync(dir);
  const files: string[] = [];
  for (const entry of entries) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) {
      files.push(...walk(path));
    } else if (path.endsWith(".ts")) {
      files.push(path);
    }
  }
  return files;
}

test("renderers cannot import raw GitHub types", () => {
  for (const file of walk(renderRoot)) {
    const source = readFileSync(file, "utf8");
    assert.equal(
      source.includes("github/types"),
      false,
      `${file} imports raw GitHub types`,
    );
    assert.equal(
      /from ["'].*\/github\//.test(source),
      false,
      `${file} imports from src/github`,
    );
  }
});

test("render code does not use clocks, randomness, or locale formatters", () => {
  for (const file of walk(renderRoot)) {
    const source = readFileSync(file, "utf8");
    assert.equal(source.includes("Date.now"), false, file);
    assert.equal(source.includes("Math.random"), false, file);
    assert.equal(source.includes("toLocaleString"), false, file);
    assert.equal(source.includes("new Date("), false, file);
  }
});
