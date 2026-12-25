import assert from "node:assert/strict";
import { test } from "node:test";
import { createGitHubClient, createHttpTransport, GitHubClientError } from "../../src/github/client.js";
import type { GraphQLTransport } from "../../src/github/client.js";
import { fetchRawDataset, fetchStarEvents } from "../../src/github/fetch.js";
import type { GraphQLOperationName } from "../../src/github/queries.js";
import { runDataPipeline } from "../../src/cli.js";
import { createLogger } from "../../src/privacy/log.js";
import { PRIVACY_SENTINELS, scanUnknown } from "../../src/privacy/sentinels.js";
import {
  createFixtureTransport,
  type RecordedCall,
} from "../fixtures/transport.js";
import { BASE_CONFIG, writeTempConfig } from "../helpers/config.js";

test("include_private false never sends a GraphQL query containing viewer", async () => {
  const calls: RecordedCall[] = [];
  await runDataPipeline({
    configPath: writeTempConfig({ ...BASE_CONFIG, include_private: false }),
    asOf: "2026-06-15T12:00:00.000Z",
    transport: createFixtureTransport({ calls }),
    logger: createLogger({ write: () => undefined }),
  });
  assert.ok(calls.length > 0);
  for (const call of calls) {
    assert.equal(
      /\bviewer\b/.test(call.query),
      false,
      `${call.operation} queried viewer while include_private is false`,
    );
  }
  assert.equal(
    calls.some((call) => call.operation === "UserProfile"),
    true,
  );
  assert.equal(
    calls.some((call) => call.operation === "ViewerAndUser"),
    false,
  );
});

test("include_private true queries viewer and accepts a case-insensitive login match", async () => {
  const calls: RecordedCall[] = [];
  const base = createFixtureTransport({ calls });
  const transport: GraphQLTransport = {
    async request<T>(
      operation: GraphQLOperationName,
      query: string,
      variables: Record<string, unknown>,
    ): Promise<T> {
      const data = await base.request<T>(operation, query, variables);
      if (operation === "ViewerAndUser") {
        const payload = data as { viewer: { login: string } };
        payload.viewer.login = "Fixture-User";
      }
      return data;
    },
  };
  const dataset = await runDataPipeline({
    configPath: writeTempConfig({
      ...BASE_CONFIG,
      user: "fixture-user",
      include_private: true,
    }),
    asOf: "2026-06-15T12:00:00.000Z",
    transport,
    logger: createLogger({ write: () => undefined }),
  });
  assert.equal(dataset.user, "fixture-user");
  assert.equal(
    calls.some(
      (call) =>
        call.operation === "ViewerAndUser" && /\bviewer\b/.test(call.query),
    ),
    true,
  );
});

test("include_private true rejects a viewer login that does not match config.user", async () => {
  const base = createFixtureTransport();
  const transport: GraphQLTransport = {
    async request<T>(
      operation: GraphQLOperationName,
      query: string,
      variables: Record<string, unknown>,
    ): Promise<T> {
      const data = await base.request<T>(operation, query, variables);
      if (operation === "ViewerAndUser") {
        const payload = data as { viewer: { login: string } };
        payload.viewer.login = "other-user";
      }
      return data;
    },
  };
  await assert.rejects(
    () =>
      runDataPipeline({
        configPath: writeTempConfig({
          ...BASE_CONFIG,
          include_private: true,
        }),
        asOf: "2026-06-15T12:00:00.000Z",
        transport,
        logger: createLogger({ write: () => undefined }),
      }),
    (error: unknown) => {
      assert.ok(error instanceof Error);
      assert.match(error.message, /GitHub token does not match configured user/);
      assert.equal(error.message.includes("other-user"), false);
      assert.equal(error.message.includes("fixture-user"), false);
      return true;
    },
  );
});

test("HTTP GraphQL errors include sanitized operation diagnostics and redact sentinels", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async () =>
    new Response(
      JSON.stringify({
        data: { node: null },
        errors: [
          {
            type: "FORBIDDEN",
            path: ["node", "stargazers"],
            message:
              "Resource not accessible for PRIV_SENTINEL_OWNER_9f3a/PRIV_SENTINEL_REPO_9f3a PRIV_SENTINEL_DESC_9f3a",
            extensions: { code: "FORBIDDEN" },
          },
        ],
      }),
      { status: 200, headers: { "Content-Type": "application/json" } },
    )) as typeof fetch;

  try {
    const transport = createHttpTransport("ghs_installation_token_must_not_leak");
    await assert.rejects(
      () =>
        transport.request("RepositoryStargazers", "query RepositoryStargazers { node }", {
          id: "R_public_hello",
        }),
      (error: unknown) => {
        assert.ok(error instanceof GitHubClientError);
        const message = error instanceof Error ? error.message : String(error);
        assert.match(message, /GitHub GraphQL request failed/);
        assert.match(message, /operation=RepositoryStargazers/);
        assert.match(message, /status=200/);
        assert.match(message, /type=FORBIDDEN/);
        assert.match(message, /code=FORBIDDEN/);
        assert.match(message, /path=node\.stargazers/);
        assert.equal(message.includes("ghs_installation_token_must_not_leak"), false);
        for (const sentinel of PRIVACY_SENTINELS) {
          assert.equal(message.includes(sentinel), false);
        }
        assert.equal(message.includes("Resource not accessible"), false);
        return true;
      },
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("pipeline logs sanitized GraphQL diagnostics without sentinel leaks", async () => {
  const logger = createLogger({
    write: () => undefined,
    forbidden: [...PRIVACY_SENTINELS],
  });
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async () =>
    new Response(
      JSON.stringify({
        errors: [
          {
            type: "FORBIDDEN",
            path: ["viewer"],
            message: "nope PRIV_SENTINEL_REPO_9f3a",
            extensions: { code: "INSUFFICIENT_SCOPES" },
          },
        ],
      }),
      { status: 200, headers: { "Content-Type": "application/json" } },
    )) as typeof fetch;

  try {
    await assert.rejects(
      () =>
        runDataPipeline({
          configPath: writeTempConfig({ ...BASE_CONFIG, include_private: true }),
          asOf: "2026-06-15T12:00:00.000Z",
          token: "ghp_secret_token_value",
          logger,
        }),
      (error: unknown) => {
        assert.ok(error instanceof GitHubClientError);
        const message = error instanceof Error ? error.message : String(error);
        assert.match(message, /operation=ViewerAndUser/);
        assert.match(message, /type=FORBIDDEN/);
        assert.match(message, /code=INSUFFICIENT_SCOPES/);
        assert.match(message, /path=viewer/);
        assert.equal(message.includes("ghp_secret_token_value"), false);
        scanUnknown(message, "graphql diagnostic error", PRIVACY_SENTINELS);
        return true;
      },
    );
    scanUnknown(logger.buffer, "graphql diagnostic logs", PRIVACY_SENTINELS);
    assert.equal(
      logger.buffer.some((line) => line.includes("operation=ViewerAndUser")),
      true,
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("stargazer permission errors fall back to star history without failing the pipeline", async () => {
  const base = createFixtureTransport();
  const transport: GraphQLTransport = {
    async request<T>(
      operation: GraphQLOperationName,
      query: string,
      variables: Record<string, unknown>,
    ): Promise<T> {
      if (operation === "RepositoryStargazers") {
        throw new GitHubClientError(
          "GitHub GraphQL request failed: operation=RepositoryStargazers status=200 type=FORBIDDEN path=node.stargazers",
          {
            operation: "RepositoryStargazers",
            status: 200,
            type: "FORBIDDEN",
            path: "node.stargazers",
          },
        );
      }
      return base.request<T>(operation, query, variables);
    },
  };

  const historyCalls: string[] = [];
  const dataset = await runDataPipeline({
    configPath: writeTempConfig({ ...BASE_CONFIG, include_private: false }),
    asOf: "2026-06-15T12:00:00.000Z",
    transport,
    starHistory: {
      async fetchDailyCounts(nameWithOwner: string) {
        historyCalls.push(nameWithOwner);
        if (nameWithOwner === "fixture-user/public-hello") {
          return [
            { date: "2026-06-01", count: 2 },
            { date: "2026-06-02", count: 1 },
          ];
        }
        return [{ date: "2026-05-01", count: 1 }];
      },
    },
    logger: createLogger({ write: () => undefined }),
  });

  assert.ok(historyCalls.length > 0);
  assert.equal(
    historyCalls.every((name) => name.includes("PRIV_SENTINEL") === false),
    true,
  );
  assert.ok(dataset.plugins.stargazers.stargazers.total > 0);
  scanUnknown(dataset, "star history fallback dataset", PRIVACY_SENTINELS);
});

test("public user profile retries without organizations when that field is forbidden", async () => {
  const calls: RecordedCall[] = [];
  const base = createFixtureTransport({ calls });
  const transport: GraphQLTransport = {
    async request<T>(
      operation: GraphQLOperationName,
      query: string,
      variables: Record<string, unknown>,
    ): Promise<T> {
      if (operation === "UserProfile") {
        calls.push({ operation, query, variables });
        throw new GitHubClientError(
          "GitHub GraphQL request failed: operation=UserProfile status=200 type=FORBIDDEN path=user.organizations",
          {
            operation: "UserProfile",
            status: 200,
            type: "FORBIDDEN",
            path: "user.organizations",
          },
        );
      }
      return base.request<T>(operation, query, variables);
    },
  };
  const client = createGitHubClient(transport);
  const dataset = await fetchRawDataset(
    client,
    "fixture-user",
    new Date("2026-06-15T12:00:00.000Z"),
    false,
  );
  assert.equal(dataset.user.login, "fixture-user");
  assert.equal(dataset.user.organizations, 0);
  assert.equal(
    calls.some((call) => call.operation === "UserProfileWithoutOrganizations"),
    true,
  );
});

test("fetchStarEvents still paginates GraphQL stargazers when the field is accessible", async () => {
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
});
