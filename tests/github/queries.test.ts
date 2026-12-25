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
    "CommitContributionsByRepositoryPage",
    "ContributedRepositories",
    "ContributedRepositoriesPublic",
    "ContributionWindow",
    "IssueContributionsPage",
    "OwnedRepositories",
    "OwnedRepositoriesPublic",
    "PullRequestContributionsPage",
    "PullRequestReviewContributionsPage",
    "RepositoryLanguages",
    "RepositoryStargazers",
    "UserProfile",
    "UserProfileWithoutOrganizations",
    "ViewerAndUser",
  ]);
});

test("public profile and repository queries omit viewer and request public privacy", () => {
  assert.doesNotMatch(GRAPHQL_OPERATIONS.UserProfile, /\bviewer\b/);
  assert.doesNotMatch(
    GRAPHQL_OPERATIONS.UserProfileWithoutOrganizations,
    /\bviewer\b/,
  );
  assert.match(GRAPHQL_OPERATIONS.ViewerAndUser, /\bviewer\b/);
  assert.match(GRAPHQL_OPERATIONS.OwnedRepositoriesPublic, /privacy: PUBLIC/);
  assert.match(
    GRAPHQL_OPERATIONS.ContributedRepositoriesPublic,
    /privacy: PUBLIC/,
  );
  assert.doesNotMatch(GRAPHQL_OPERATIONS.OwnedRepositories, /privacy: PUBLIC/);
  assert.doesNotMatch(
    GRAPHQL_OPERATIONS.ContributedRepositories,
    /privacy: PUBLIC/,
  );
});

test("no query selects commitContributions as a direct ContributionsCollection field", () => {
  for (const [name, query] of Object.entries(GRAPHQL_OPERATIONS)) {
    const withoutByRepository = query.replaceAll(
      "commitContributionsByRepository",
      "",
    );
    assert.equal(
      withoutByRepository.includes("commitContributions"),
      false,
      `${name} must not select ContributionsCollection.commitContributions`,
    );
  }
  assert.match(
    GRAPHQL_OPERATIONS.ContributionWindow,
    /commitContributionsByRepository/,
  );
  assert.match(
    GRAPHQL_OPERATIONS.CommitContributionsByRepositoryPage,
    /commitContributionsByRepository/,
  );
  assert.match(
    GRAPHQL_OPERATIONS.CommitContributionsByRepositoryPage,
    /contributions\(first: 100, after: \$after\)/,
  );
});

test("per-kind contribution page queries declare only the variables they use", () => {
  assert.match(GRAPHQL_OPERATIONS.IssueContributionsPage, /\$after: String/);
  assert.doesNotMatch(
    GRAPHQL_OPERATIONS.IssueContributionsPage,
    /commitContributions|pullRequestContributions|pullRequestReviewContributions|\$commitAfter|\$issueAfter|\$pullRequestAfter|\$reviewAfter/,
  );
  assert.match(
    GRAPHQL_OPERATIONS.PullRequestContributionsPage,
    /pullRequestContributions\(first: 100, after: \$after\)/,
  );
  assert.doesNotMatch(
    GRAPHQL_OPERATIONS.PullRequestContributionsPage,
    /issueContributions|pullRequestReviewContributions|\$commitAfter|\$issueAfter|\$pullRequestAfter|\$reviewAfter/,
  );
  assert.match(
    GRAPHQL_OPERATIONS.PullRequestReviewContributionsPage,
    /pullRequestReviewContributions\(first: 100, after: \$after\)/,
  );
  assert.doesNotMatch(
    GRAPHQL_OPERATIONS.PullRequestReviewContributionsPage,
    /issueContributions\(|pullRequestContributions\(|\$commitAfter|\$issueAfter|\$pullRequestAfter|\$reviewAfter/,
  );
});
