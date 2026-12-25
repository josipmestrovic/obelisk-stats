import type { GraphQLOperationName } from "./queries.js";
import { GRAPHQL_OPERATIONS } from "./queries.js";

export const GITHUB_GRAPHQL_URL = "https://api.github.com/graphql";

export interface GraphQLTransport {
  request<T>(
    operation: GraphQLOperationName,
    query: string,
    variables: Record<string, unknown>,
  ): Promise<T>;
}

export class GitHubClientError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GitHubClientError";
  }
}

export interface GitHubClient {
  query<T>(
    operation: GraphQLOperationName,
    variables: Record<string, unknown>,
  ): Promise<T>;
}

export function createHttpTransport(token: string): GraphQLTransport {
  return {
    async request<T>(
      _operation: GraphQLOperationName,
      query: string,
      variables: Record<string, unknown>,
    ): Promise<T> {
      const response = await fetch(GITHUB_GRAPHQL_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          "User-Agent": "obelisk-stats",
        },
        body: JSON.stringify({ query, variables }),
      });
      if (!response.ok) {
        throw new GitHubClientError("GitHub GraphQL request failed");
      }
      const payload = (await response.json()) as {
        data?: T;
        errors?: Array<{ message?: string }>;
      };
      if (payload.errors !== undefined && payload.errors.length > 0) {
        throw new GitHubClientError("GitHub GraphQL request failed");
      }
      if (payload.data === undefined) {
        throw new GitHubClientError("GitHub GraphQL request failed");
      }
      return payload.data;
    },
  };
}

export function createGitHubClient(transport: GraphQLTransport): GitHubClient {
  return {
    async query<T>(
      operation: GraphQLOperationName,
      variables: Record<string, unknown>,
    ): Promise<T> {
      const query = GRAPHQL_OPERATIONS[operation];
      return transport.request<T>(operation, query, variables);
    },
  };
}

export function operationNameFromQuery(query: string): string | undefined {
  const match = /^\s*query\s+([A-Za-z0-9_]+)/.exec(query);
  return match?.[1];
}
