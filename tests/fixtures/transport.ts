import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { GraphQLTransport } from "../../src/github/client.js";
import { GitHubClientError } from "../../src/github/client.js";
import type { GraphQLOperationName } from "../../src/github/queries.js";

const fixtureDir = join(dirname(fileURLToPath(import.meta.url)), "graphql");

export interface RecordedCall {
  operation: GraphQLOperationName;
  query: string;
  variables: Record<string, unknown>;
}

function readFixture(name: string): unknown {
  return JSON.parse(readFileSync(join(fixtureDir, name), "utf8")) as unknown;
}

function asString(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

export function createFixtureTransport(
  options: {
    failWith?: string;
    calls?: RecordedCall[];
  } = {},
): GraphQLTransport {
  return {
    async request<T>(
      operation: GraphQLOperationName,
      query: string,
      variables: Record<string, unknown>,
    ): Promise<T> {
      options.calls?.push({ operation, query, variables });
      if (options.failWith !== undefined) {
        throw new GitHubClientError(options.failWith);
      }

      if (
        operation === "ViewerAndUser" ||
        operation === "UserProfile" ||
        operation === "UserProfileWithoutOrganizations"
      ) {
        const fixture = readFixture("ViewerAndUser.json") as {
          viewer?: { login: string };
          user: { organizations: { totalCount: number } };
        };
        if (operation !== "ViewerAndUser") {
          delete fixture.viewer;
        }
        if (operation === "UserProfileWithoutOrganizations") {
          fixture.user.organizations.totalCount = 0;
        }
        return fixture as T;
      }
      if (
        operation === "OwnedRepositories" ||
        operation === "OwnedRepositoriesPublic"
      ) {
        const after = asString(variables.after);
        return readFixture(
          after === "owned-cursor-1"
            ? "OwnedRepositories.page2.json"
            : "OwnedRepositories.page1.json",
        ) as T;
      }
      if (
        operation === "ContributedRepositories" ||
        operation === "ContributedRepositoriesPublic"
      ) {
        return readFixture("ContributedRepositories.json") as T;
      }
      if (operation === "ContributionWindow") {
        const from = asString(variables.from) ?? "";
        return readFixture(
          from.startsWith("2025")
            ? "ContributionWindow.2025.json"
            : "ContributionWindow.2026.json",
        ) as T;
      }
      if (
        operation === "IssueContributionsPage" ||
        operation === "PullRequestContributionsPage" ||
        operation === "PullRequestReviewContributionsPage" ||
        operation === "CommitContributionsByRepositoryPage"
      ) {
        throw new GitHubClientError("Unexpected contribution page in default fixtures");
      }
      if (operation === "RepositoryStargazers") {
        const id = asString(variables.id);
        const after = asString(variables.after);
        if (id === "R_public_hello") {
          return readFixture(
            after === "star-cursor-1"
              ? "RepositoryStargazers.R_public_hello.page2.json"
              : "RepositoryStargazers.R_public_hello.page1.json",
          ) as T;
        }
        if (id === "R_scratch") {
          return readFixture("RepositoryStargazers.R_scratch.json") as T;
        }
        if (id === "R_private_sentinel") {
          return readFixture("RepositoryStargazers.R_private_sentinel.json") as T;
        }
        if (id === "R_public_lib") {
          return readFixture("RepositoryStargazers.R_public_lib.json") as T;
        }
      }
      throw new GitHubClientError("GitHub GraphQL request failed");
    },
  };
}
