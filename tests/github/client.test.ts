import assert from "node:assert/strict";
import { test } from "node:test";
import { createGitHubClient } from "../../src/github/client.js";
import { contributionWindows } from "../../src/github/fetch.js";
import {
  createFixtureTransport,
  type RecordedCall,
} from "../fixtures/transport.js";

test("pagination follows pageInfo.endCursor", async () => {
  const calls: RecordedCall[] = [];
  const client = createGitHubClient(createFixtureTransport({ calls }));
  const first = await client.query<{
    user: { repositories: { pageInfo: { endCursor: string | null } } };
  }>("OwnedRepositoriesPublic", { login: "fixture-user", after: null });
  assert.equal(first.user.repositories.pageInfo.endCursor, "owned-cursor-1");
  await client.query("OwnedRepositoriesPublic", {
    login: "fixture-user",
    after: first.user.repositories.pageInfo.endCursor,
  });
  assert.equal(calls[1]?.variables.after, "owned-cursor-1");
});

test("contribution year walking uses frozen as_of", () => {
  const asOf = new Date("2026-06-15T12:00:00.000Z");
  const windows = contributionWindows(
    [2026, 2025],
    "2024-01-15T00:00:00Z",
    asOf,
  );
  assert.equal(windows.length, 2);
  assert.equal(windows[0]?.year, 2025);
  assert.equal(windows[1]?.year, 2026);
  assert.equal(windows[1]?.to, "2026-06-15T12:00:00.000Z");
  assert.ok((windows[1]?.from ?? "") <= (windows[1]?.to ?? ""));
});
