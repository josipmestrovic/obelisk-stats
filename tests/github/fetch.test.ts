import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createGitHubClient } from "../../src/github/client.js";
import type { GraphQLTransport } from "../../src/github/client.js";
import { fetchRawDataset, fetchStarEvents } from "../../src/github/fetch.js";
import type { GraphQLOperationName } from "../../src/github/queries.js";
import {
  createFixtureTransport,
  type RecordedCall,
} from "../fixtures/transport.js";

const fixtureDir = join(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "fixtures",
  "graphql",
);

function readFixture(name: string): unknown {
  return JSON.parse(readFileSync(join(fixtureDir, name), "utf8")) as unknown;
}

test("fixture fetch walks contribution years and paginates repositories", async () => {
  const calls: RecordedCall[] = [];
  const client = createGitHubClient(createFixtureTransport({ calls }));
  const dataset = await fetchRawDataset(
    client,
    "fixture-user",
    new Date("2026-06-15T12:00:00.000Z"),
  );
  assert.equal(dataset.user.login, "fixture-user");
  assert.equal(dataset.repositories.length, 4);
  assert.ok(
    dataset.repositories.some(
      (repository) => repository.nameWithOwner === "fixture-user/public-hello",
    ),
  );
  const windowCalls = calls.filter(
    (call) => call.operation === "ContributionWindow",
  );
  assert.equal(windowCalls.length, 2);
  assert.equal(windowCalls[1]?.variables.to, "2026-06-15T12:00:00.000Z");
  const ownedCalls = calls.filter(
    (call) => call.operation === "OwnedRepositories",
  );
  assert.equal(ownedCalls.length, 2);
  assert.equal(ownedCalls[1]?.variables.after, "owned-cursor-1");
});

test("stargazer pagination follows endCursor and uses node ids", async () => {
  const calls: RecordedCall[] = [];
  const client = createGitHubClient(createFixtureTransport({ calls }));
  const stars = await fetchStarEvents(
    client,
    ["R_public_hello"],
    new Date("2026-06-15T12:00:00.000Z"),
  );
  assert.equal(stars.length, 3);
  const starCalls = calls.filter(
    (call) => call.operation === "RepositoryStargazers",
  );
  assert.equal(starCalls.length, 2);
  assert.equal(starCalls[0]?.variables.id, "R_public_hello");
  assert.equal(starCalls[1]?.variables.after, "star-cursor-1");
  assert.equal(starCalls[0]?.query.includes("PRIV_SENTINEL"), false);
});

test("language pagination follows pageInfo.endCursor", async () => {
  const base = createFixtureTransport();
  const transport: GraphQLTransport = {
    async request<T>(
      operation: GraphQLOperationName,
      query: string,
      variables: Record<string, unknown>,
    ): Promise<T> {
      if (operation === "OwnedRepositories" && variables.after == null) {
        const page = (await base.request(operation, query, variables)) as {
          user: {
            repositories: {
              nodes: Array<{
                languages: { pageInfo: { hasNextPage: boolean; endCursor: string | null } };
              }>;
            };
          };
        };
        const node = page.user.repositories.nodes[0];
        if (node !== undefined) {
          node.languages.pageInfo.hasNextPage = true;
          node.languages.pageInfo.endCursor = "lang-cursor-1";
        }
        return page as T;
      }
      if (operation === "RepositoryLanguages") {
        return readFixture("RepositoryLanguages.R_public_hello.page2.json") as T;
      }
      return base.request<T>(operation, query, variables);
    },
  };
  const client = createGitHubClient(transport);
  const dataset = await fetchRawDataset(
    client,
    "fixture-user",
    new Date("2026-06-15T12:00:00.000Z"),
  );
  const hello = dataset.repositories.find(
    (repository) => repository.id === "R_public_hello",
  );
  assert.equal(
    hello?.languages.some((language) => language.name === "Rust" && language.size === 50),
    true,
  );
});

test("star history drops events after frozen as_of", async () => {
  const base = createFixtureTransport();
  const transport: GraphQLTransport = {
    async request<T>(
      operation: GraphQLOperationName,
      query: string,
      variables: Record<string, unknown>,
    ): Promise<T> {
      if (operation === "RepositoryStargazers" && variables.id === "R_public_hello") {
        const page = (await base.request(operation, query, variables)) as {
          node: { stargazers: { edges: Array<{ starredAt: string }> } };
        };
        if (variables.after == null) {
          page.node.stargazers.edges.push({ starredAt: "2026-07-01T00:00:00Z" });
        }
        return page as T;
      }
      return base.request<T>(operation, query, variables);
    },
  };
  const client = createGitHubClient(transport);
  const stars = await fetchStarEvents(
    client,
    ["R_public_hello"],
    new Date("2026-06-15T12:00:00.000Z"),
  );
  assert.equal(stars.length, 3);
  assert.equal(
    stars.some((event) => event.starredAt === "2026-07-01T00:00:00Z"),
    false,
  );
});

test("contribution connection pagination follows pageInfo.endCursor", async () => {
  const calls: RecordedCall[] = [];
  const base = createFixtureTransport({ calls });
  const transport: GraphQLTransport = {
    async request<T>(
      operation: GraphQLOperationName,
      query: string,
      variables: Record<string, unknown>,
    ): Promise<T> {
      if (operation === "ContributionWindow") {
        calls.push({ operation, query, variables });
        const from = typeof variables.from === "string" ? variables.from : "";
        return readFixture(
          from.startsWith("2025")
            ? "ContributionWindow.2025.json"
            : "ContributionWindow.2026.paged.json",
        ) as T;
      }
      if (operation === "ContributionWindowPage") {
        calls.push({ operation, query, variables });
        return readFixture(
          variables.commitAfter === "flat-commit-1"
            ? "ContributionWindowPage.commits.page2.json"
            : "ContributionWindowPage.commits.page1.json",
        ) as T;
      }
      return base.request<T>(operation, query, variables);
    },
  };

  const client = createGitHubClient(transport);
  const dataset = await fetchRawDataset(
    client,
    "fixture-user",
    new Date("2026-06-15T12:00:00.000Z"),
  );
  assert.equal(dataset.commits.length, 2);
  const pageCalls = calls.filter(
    (call) => call.operation === "ContributionWindowPage",
  );
  assert.equal(pageCalls.length, 2);
  assert.equal(pageCalls[1]?.variables.commitAfter, "flat-commit-1");
});
