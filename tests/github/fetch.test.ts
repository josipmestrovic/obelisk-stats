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
  assert.equal(dataset.repositories.length, 6);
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
    (call) => call.operation === "OwnedRepositoriesPublic",
  );
  assert.equal(ownedCalls.length, 2);
  assert.equal(ownedCalls[1]?.variables.after, "owned-cursor-1");
});

test("stargazer pagination follows endCursor and uses node ids", async () => {
  const calls: RecordedCall[] = [];
  const client = createGitHubClient(createFixtureTransport({ calls }));
  const stars = await fetchStarEvents(
    client,
    [
      {
        id: "R_public_hello",
        nameWithOwner: "fixture-user/public-hello",
        isPrivate: false,
      },
    ],
    new Date("2026-06-15T12:00:00.000Z"),
  );
  assert.equal(stars.events.length, 3);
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
      if (
        (operation === "OwnedRepositories" ||
          operation === "OwnedRepositoriesPublic") &&
        variables.after == null
      ) {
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
    [
      {
        id: "R_public_hello",
        nameWithOwner: "fixture-user/public-hello",
        isPrivate: false,
      },
    ],
    new Date("2026-06-15T12:00:00.000Z"),
  );
  assert.equal(stars.events.length, 3);
  assert.equal(
    stars.events.some((event) => event.starredAt === "2026-07-01T00:00:00Z"),
    false,
  );
});

interface ContributionWindowFixture {
  user: {
    contributionsCollection: {
      totalRepositoriesWithContributedCommits: number;
      totalRepositoriesWithContributedIssues: number;
      totalRepositoriesWithContributedPullRequests: number;
      totalRepositoriesWithContributedPullRequestReviews: number;
      commitContributionsByRepository: Array<{
        repository: { id: string; nameWithOwner: string; isPrivate: boolean };
        contributions: {
          pageInfo: { hasNextPage: boolean; endCursor: string | null };
          nodes: Array<{
            occurredAt: string;
            commitCount: number;
            isRestricted: boolean;
          }>;
        };
      }>;
      issueContributionsByRepository: Array<{
        repository: { id: string; nameWithOwner: string; isPrivate: boolean };
        contributions: {
          pageInfo: { hasNextPage: boolean; endCursor: string | null };
          nodes: Array<{ occurredAt: string; isRestricted: boolean }>;
        };
      }>;
      pullRequestContributionsByRepository: Array<{
        repository: { id: string; nameWithOwner: string; isPrivate: boolean };
        contributions: {
          pageInfo: { hasNextPage: boolean; endCursor: string | null };
          nodes: Array<{ occurredAt: string; isRestricted: boolean }>;
        };
      }>;
      pullRequestReviewContributionsByRepository: Array<{
        repository: { id: string; nameWithOwner: string; isPrivate: boolean };
        contributions: {
          pageInfo: { hasNextPage: boolean; endCursor: string | null };
          nodes: Array<{ occurredAt: string; isRestricted: boolean }>;
        };
      }>;
    };
  };
}

const helloRepo = {
  id: "R_public_hello",
  nameWithOwner: "fixture-user/public-hello",
  isPrivate: false,
};

const libRepo = {
  id: "R_public_lib",
  nameWithOwner: "other-org/public-lib",
  isPrivate: false,
};

function cloneWindow(name: string): ContributionWindowFixture {
  return structuredClone(readFixture(name)) as ContributionWindowFixture;
}

function isoDay(offset: number): string {
  const date = new Date(Date.UTC(2026, 0, 1 + offset, 0, 0, 0));
  return date.toISOString();
}

function pagedWindow(
  kind: "commits" | "issues" | "pullRequests" | "reviews",
): ContributionWindowFixture {
  const window = cloneWindow("ContributionWindow.2026.json");
  const collection = window.user.contributionsCollection;
  if (kind === "commits") {
    collection.totalRepositoriesWithContributedCommits = 2;
    collection.commitContributionsByRepository = [
      {
        repository: helloRepo,
        contributions: {
          pageInfo: { hasNextPage: true, endCursor: "commit-day-100" },
          nodes: Array.from({ length: 100 }, (_, index) => ({
            occurredAt: isoDay(index),
            commitCount: 1,
            isRestricted: false,
          })),
        },
      },
      {
        repository: libRepo,
        contributions: {
          pageInfo: { hasNextPage: false, endCursor: "lib-commit-1" },
          nodes: [
            {
              occurredAt: "2026-06-05T00:00:00Z",
              commitCount: 3,
              isRestricted: false,
            },
          ],
        },
      },
    ];
  } else if (kind === "issues") {
    collection.issueContributionsByRepository[0]!.contributions.pageInfo = {
      hasNextPage: true,
      endCursor: "issue-day-100",
    };
  } else if (kind === "pullRequests") {
    collection.pullRequestContributionsByRepository[0]!.contributions.pageInfo = {
      hasNextPage: true,
      endCursor: "pr-day-100",
    };
  } else {
    collection.pullRequestReviewContributionsByRepository[0]!.contributions.pageInfo =
      {
        hasNextPage: true,
        endCursor: "review-day-100",
      };
  }
  return window;
}

function issuePage(after: unknown): unknown {
  const start = after === "issue-page-1" ? 100 : 0;
  const count = after === "issue-page-1" ? 5 : 100;
  return {
    user: {
      contributionsCollection: {
        issueContributions: {
          pageInfo: {
            hasNextPage: after !== "issue-page-1",
            endCursor: after === "issue-page-1" ? null : "issue-page-1",
          },
          nodes: Array.from({ length: count }, (_, index) => ({
            occurredAt: isoDay(start + index),
            isRestricted: false,
            issue: { repository: helloRepo },
          })),
        },
      },
    },
  };
}

function pullRequestPage(after: unknown): unknown {
  const start = after === "pr-page-1" ? 100 : 0;
  const count = after === "pr-page-1" ? 7 : 100;
  return {
    user: {
      contributionsCollection: {
        pullRequestContributions: {
          pageInfo: {
            hasNextPage: after !== "pr-page-1",
            endCursor: after === "pr-page-1" ? null : "pr-page-1",
          },
          nodes: Array.from({ length: count }, (_, index) => ({
            occurredAt: isoDay(start + index),
            isRestricted: false,
            pullRequest: { repository: helloRepo },
          })),
        },
      },
    },
  };
}

function reviewPage(after: unknown): unknown {
  const start = after === "review-page-1" ? 100 : 0;
  const count = after === "review-page-1" ? 4 : 100;
  return {
    user: {
      contributionsCollection: {
        pullRequestReviewContributions: {
          pageInfo: {
            hasNextPage: after !== "review-page-1",
            endCursor: after === "review-page-1" ? null : "review-page-1",
          },
          nodes: Array.from({ length: count }, (_, index) => ({
            occurredAt: isoDay(start + index),
            isRestricted: false,
            repository: libRepo,
          })),
        },
      },
    },
  };
}

function commitFollowUpPage(after: unknown): unknown {
  return {
    user: {
      contributionsCollection: {
        commitContributionsByRepository: [
          {
            repository: helloRepo,
            contributions: {
              pageInfo: { hasNextPage: false, endCursor: null },
              nodes:
                after === "commit-day-100"
                  ? Array.from({ length: 5 }, (_, index) => ({
                      occurredAt: isoDay(100 + index),
                      commitCount: 2,
                      isRestricted: false,
                    }))
                  : [],
            },
          },
          {
            repository: libRepo,
            contributions: {
              pageInfo: { hasNextPage: false, endCursor: null },
              nodes: [
                {
                  occurredAt: "2026-12-31T00:00:00Z",
                  commitCount: 99,
                  isRestricted: false,
                },
              ],
            },
          },
        ],
      },
    },
  };
}

async function fetchWithPagedKind(
  kind: "commits" | "issues" | "pullRequests" | "reviews",
): Promise<{ dataset: Awaited<ReturnType<typeof fetchRawDataset>>; calls: RecordedCall[] }> {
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
        if (from.startsWith("2025")) {
          return readFixture("ContributionWindow.2025.json") as T;
        }
        return pagedWindow(kind) as T;
      }
      if (operation === "IssueContributionsPage") {
        calls.push({ operation, query, variables });
        return issuePage(variables.after) as T;
      }
      if (operation === "PullRequestContributionsPage") {
        calls.push({ operation, query, variables });
        return pullRequestPage(variables.after) as T;
      }
      if (operation === "PullRequestReviewContributionsPage") {
        calls.push({ operation, query, variables });
        return reviewPage(variables.after) as T;
      }
      if (operation === "CommitContributionsByRepositoryPage") {
        calls.push({ operation, query, variables });
        return commitFollowUpPage(variables.after) as T;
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
  return { dataset, calls };
}

test("issue pagination walks IssueContributionsPage when a repository has more than 100 issues", async () => {
  const { dataset, calls } = await fetchWithPagedKind("issues");
  assert.equal(dataset.issues.length, 105);
  const pageCalls = calls.filter(
    (call) => call.operation === "IssueContributionsPage",
  );
  assert.equal(pageCalls.length, 2);
  assert.equal(pageCalls[0]?.variables.after, null);
  assert.equal(pageCalls[1]?.variables.after, "issue-page-1");
  assert.equal(
    pageCalls.every((call) => call.query.includes("commitContributions(") === false),
    true,
  );
  assert.equal(
    calls.some((call) => call.operation === "PullRequestContributionsPage"),
    false,
  );
});

test("pull request pagination walks PullRequestContributionsPage when a repository has more than 100 pull requests", async () => {
  const { dataset, calls } = await fetchWithPagedKind("pullRequests");
  assert.equal(dataset.pullRequests.length, 107);
  const pageCalls = calls.filter(
    (call) => call.operation === "PullRequestContributionsPage",
  );
  assert.equal(pageCalls.length, 2);
  assert.equal(pageCalls[1]?.variables.after, "pr-page-1");
});

test("review pagination walks PullRequestReviewContributionsPage when a repository has more than 100 reviews", async () => {
  const { dataset, calls } = await fetchWithPagedKind("reviews");
  assert.equal(dataset.reviews.length, 104);
  const pageCalls = calls.filter(
    (call) => call.operation === "PullRequestReviewContributionsPage",
  );
  assert.equal(pageCalls.length, 2);
  assert.equal(pageCalls[1]?.variables.after, "review-page-1");
});

test("commit pagination follows per-repository contribution cursors past 100 days", async () => {
  const { dataset, calls } = await fetchWithPagedKind("commits");
  const helloDays = dataset.commits.filter(
    (row) => row.repositoryId === "R_public_hello",
  );
  const libDays = dataset.commits.filter(
    (row) => row.repositoryId === "R_public_lib",
  );
  assert.equal(helloDays.length, 105);
  assert.equal(
    helloDays.reduce((sum, row) => sum + row.count, 0),
    110,
  );
  assert.equal(libDays.length, 1);
  assert.equal(libDays[0]?.count, 3);
  assert.equal(
    dataset.commits.some((row) => row.occurredAt === "2026-12-31T00:00:00Z"),
    false,
  );
  const pageCalls = calls.filter(
    (call) => call.operation === "CommitContributionsByRepositoryPage",
  );
  assert.equal(pageCalls.length, 1);
  assert.equal(pageCalls[0]?.variables.after, "commit-day-100");
  assert.equal(pageCalls[0]?.variables.from?.toString().startsWith("2026"), true);
  assert.equal(
    pageCalls.every(
      (call) =>
        call.query.includes("commitContributionsByRepository") &&
        call.query.includes("commitContributions(") === false,
    ),
    true,
  );
});
