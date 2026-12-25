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

export interface GitHubClientErrorDetails {
  operation?: string;
  status?: number;
  type?: string;
  code?: string;
  path?: string;
}

const SAFE_TOKEN = /^[A-Za-z][A-Za-z0-9_]*$/;
const SAFE_CODE = /^[A-Z][A-Z0-9_]*$/;
const SAFE_PATH_SEGMENT = /^(?:[A-Za-z_][A-Za-z0-9_]*|\d+)$/;
const SAFE_OPERATION = /^[A-Za-z][A-Za-z0-9_]*$/;

export class GitHubClientError extends Error {
  readonly details: GitHubClientErrorDetails;

  constructor(message: string, details: GitHubClientErrorDetails = {}) {
    super(message);
    this.name = "GitHubClientError";
    this.details = details;
  }
}

export interface GitHubClient {
  query<T>(
    operation: GraphQLOperationName,
    variables: Record<string, unknown>,
  ): Promise<T>;
}

interface GraphQLErrorItem {
  message?: string;
  type?: string;
  path?: unknown;
  extensions?: {
    code?: unknown;
  };
}

export function sanitizeGraphqlToken(
  value: unknown,
  pattern: RegExp,
): string | undefined {
  if (typeof value !== "string" || !pattern.test(value)) {
    return undefined;
  }
  return value;
}

export function sanitizeGraphqlPath(path: unknown): string | undefined {
  if (!Array.isArray(path) || path.length === 0) {
    return undefined;
  }
  const parts: string[] = [];
  for (const segment of path) {
    const text =
      typeof segment === "number" && Number.isInteger(segment)
        ? String(segment)
        : typeof segment === "string"
          ? segment
          : "";
    if (!SAFE_PATH_SEGMENT.test(text)) {
      return undefined;
    }
    parts.push(text);
  }
  return parts.join(".");
}

export function formatGitHubClientError(
  details: GitHubClientErrorDetails,
): string {
  const extras: string[] = [];
  const operation = sanitizeGraphqlToken(details.operation, SAFE_OPERATION);
  if (operation !== undefined) {
    extras.push(`operation=${operation}`);
  }
  if (
    typeof details.status === "number" &&
    Number.isInteger(details.status) &&
    details.status >= 100 &&
    details.status <= 599
  ) {
    extras.push(`status=${details.status}`);
  }
  const type = sanitizeGraphqlToken(details.type, SAFE_CODE);
  if (type !== undefined) {
    extras.push(`type=${type}`);
  }
  const code = sanitizeGraphqlToken(details.code, SAFE_CODE);
  if (code !== undefined) {
    extras.push(`code=${code}`);
  }
  if (details.path !== undefined && details.path.length > 0) {
    const pathOk = details.path
      .split(".")
      .every((segment) => SAFE_PATH_SEGMENT.test(segment));
    if (pathOk) {
      extras.push(`path=${details.path}`);
    }
  }
  if (extras.length === 0) {
    return "GitHub GraphQL request failed";
  }
  return `GitHub GraphQL request failed: ${extras.join(" ")}`;
}

function detailsFromGraphqlError(
  operation: GraphQLOperationName,
  status: number,
  error: GraphQLErrorItem | undefined,
): GitHubClientErrorDetails {
  const details: GitHubClientErrorDetails = {
    operation,
    status,
  };
  const type = sanitizeGraphqlToken(error?.type, SAFE_CODE);
  if (type !== undefined) {
    details.type = type;
  }
  const code = sanitizeGraphqlToken(error?.extensions?.code, SAFE_CODE);
  if (code !== undefined) {
    details.code = code;
  }
  const path = sanitizeGraphqlPath(error?.path);
  if (path !== undefined) {
    details.path = path;
  }
  return details;
}

function graphqlFailure(
  operation: GraphQLOperationName,
  status: number,
  error?: GraphQLErrorItem,
): GitHubClientError {
  const details = detailsFromGraphqlError(operation, status, error);
  return new GitHubClientError(formatGitHubClientError(details), details);
}

export function createHttpTransport(token: string): GraphQLTransport {
  return {
    async request<T>(
      operation: GraphQLOperationName,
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
        body: JSON.stringify({ query, variables, operationName: operation }),
      });
      let payload: {
        data?: T;
        errors?: GraphQLErrorItem[];
      } = {};
      try {
        payload = (await response.json()) as {
          data?: T;
          errors?: GraphQLErrorItem[];
        };
      } catch {
        throw graphqlFailure(operation, response.status);
      }
      if (!response.ok) {
        throw graphqlFailure(operation, response.status, payload.errors?.[0]);
      }
      if (payload.errors !== undefined && payload.errors.length > 0) {
        throw graphqlFailure(operation, response.status, payload.errors[0]);
      }
      if (payload.data === undefined) {
        throw graphqlFailure(operation, response.status);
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

const SAFE_CLIENT_MESSAGES = new Set([
  "GitHub GraphQL request failed",
  "GitHub user was not found",
  "GitHub GraphQL pagination cursor missing",
  "Contribution window reported more repositories than the API returned",
  "GitHub token does not match configured user",
]);

const SAFE_DIAGNOSTIC_MESSAGE =
  /^GitHub GraphQL request failed: operation=[A-Za-z][A-Za-z0-9_]*(?: status=\d{3})?(?: type=[A-Z][A-Z0-9_]*)?(?: code=[A-Z][A-Z0-9_]*)?(?: path=[A-Za-z0-9_.]+)?$/;

const SAFE_STAR_HISTORY_MESSAGE =
  /^GitHub star history request failed: status=\d{3}$/;

export function publicGitHubClientMessage(message: string): string {
  if (
    SAFE_CLIENT_MESSAGES.has(message) ||
    SAFE_DIAGNOSTIC_MESSAGE.test(message) ||
    SAFE_STAR_HISTORY_MESSAGE.test(message)
  ) {
    return message;
  }
  return "GitHub GraphQL request failed";
}

export function isPermissionDenied(error: unknown): boolean {
  if (!(error instanceof GitHubClientError)) {
    return false;
  }
  const type = error.details.type;
  const code = error.details.code;
  const status = error.details.status;
  return (
    type === "FORBIDDEN" ||
    code === "FORBIDDEN" ||
    type === "INSUFFICIENT_SCOPES" ||
    code === "INSUFFICIENT_SCOPES" ||
    status === 401 ||
    status === 403
  );
}
