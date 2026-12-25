import { loadConfigFile } from "./config/load.js";
import { assertLanguageGroupsAgainstData } from "./config/normalize.js";
import type { PluginId } from "./config/types.js";
import { PLUGIN_IDS } from "./config/types.js";
import { buildPluginAggregates } from "./github/aggregates.js";
import {
  createGitHubClient,
  createHttpTransport,
  GitHubClientError,
} from "./github/client.js";
import type { GraphQLTransport } from "./github/client.js";
import {
  applyExcludeRepos,
  remainingRepositoryIdsAfterGlobalExclude,
} from "./github/exclude-repos.js";
import {
  attachStarEvents,
  fetchRawDataset,
  fetchStarEvents,
} from "./github/fetch.js";
import { createLogger, publicErrorMessage } from "./privacy/log.js";
import type { Logger } from "./privacy/log.js";
import {
  privateIdentifiersFromRaw,
  redactDataset,
} from "./privacy/redact.js";
import type { PrivacySafeDataset } from "./privacy/redact.js";
import { resolveAsOf, systemClock } from "./time/clock.js";
import type { Clock } from "./time/clock.js";

const VERSION = "0.0.0";

export interface PipelineOptions {
  configPath: string;
  asOf?: string;
  clock?: Clock;
  token?: string;
  transport?: GraphQLTransport;
  logger?: Logger;
}

export async function runDataPipeline(
  options: PipelineOptions,
): Promise<PrivacySafeDataset> {
  const logger = options.logger ?? createLogger({ write: () => undefined });
  const loaded = loadConfigFile(options.configPath);
  for (const warning of loaded.warnings) {
    logger.warn(warning);
  }

  const asOf = resolveAsOf(options.asOf, options.clock ?? systemClock);
  const transport =
    options.transport ??
    createHttpTransport(options.token ?? process.env.OBELISK_TOKEN ?? "");
  const client = createGitHubClient(transport);

  let forbidden: string[] = [];
  try {
    const rawWithoutStars = await fetchRawDataset(
      client,
      loaded.config.user,
      asOf,
    );
    forbidden = privateIdentifiersFromRaw(rawWithoutStars);
    logger.setForbidden(forbidden);

    const remainingIds = remainingRepositoryIdsAfterGlobalExclude(
      rawWithoutStars,
      loaded.config,
    );
    const stars = await fetchStarEvents(client, remainingIds, asOf);
    const raw = attachStarEvents(rawWithoutStars, stars);
    const excluded = applyExcludeRepos(raw, loaded.config);

    const languageNames = new Set<string>();
    for (const repository of excluded.slices.languages.repositories) {
      if (!loaded.config.includePrivate && repository.isPrivate) {
        continue;
      }
      for (const language of repository.languages) {
        languageNames.add(language.name);
      }
    }
    assertLanguageGroupsAgainstData(
      loaded.config.plugins.languages.groups,
      [...languageNames],
    );

    const global = buildPluginAggregates(
      excluded.slices.global,
      loaded.config.includePrivate,
      loaded.config.timezone,
    );
    const plugins = {} as Record<
      PluginId,
      ReturnType<typeof buildPluginAggregates>
    >;
    for (const pluginId of PLUGIN_IDS) {
      plugins[pluginId] = buildPluginAggregates(
        excluded.slices[pluginId],
        loaded.config.includePrivate,
        loaded.config.timezone,
      );
    }

    const safe = redactDataset({
      user: loaded.config.user,
      asOf: asOf.toISOString(),
      timezone: loaded.config.timezone,
      includePrivate: loaded.config.includePrivate,
      community: {
        followers: raw.user.followers,
        following: raw.user.following,
        organizations: raw.user.organizations,
      },
      exclude: {
        matchedPublic: excluded.global.matchedPublic,
        matchedPrivateCount: excluded.global.matchedPrivateCount,
        unmatchedCount: excluded.global.unmatchedCount,
      },
      global,
      plugins,
    });

    logger.info(
      `fetched repositories=${safe.global.repositories.length} private=${safe.global.repositories.filter((repository) => repository.visibility === "private").length}`,
    );
    logger.info(
      `exclude matched_public=${safe.exclude.matchedPublic.length} matched_private=${safe.exclude.matchedPrivateCount} unmatched=${safe.exclude.unmatchedCount}`,
    );
    return safe;
  } catch (error) {
    if (error instanceof GitHubClientError) {
      logger.error("GitHub GraphQL request failed");
      throw new GitHubClientError("GitHub GraphQL request failed");
    }
    const rawMessage =
      error instanceof Error ? error.message : "Obelisk data pipeline failed";
    const safeMessage = publicErrorMessage(rawMessage, forbidden);
    logger.error(safeMessage);
    throw new Error(safeMessage);
  }
}

export async function main(argv: string[] = process.argv.slice(2)): Promise<void> {
  if (argv.includes("--internal-fetch-redact")) {
    const configFlag = argv.indexOf("--config");
    const asOfFlag = argv.indexOf("--as-of");
    const configPath =
      configFlag >= 0 ? argv[configFlag + 1] : ".github/obelisk.yml";
    const asOf = asOfFlag >= 0 ? argv[asOfFlag + 1] : undefined;
    if (configPath === undefined) {
      throw new Error("Missing config path");
    }
    if (asOfFlag >= 0 && (asOf === undefined || asOf.startsWith("--"))) {
      throw new Error("Missing --as-of value");
    }
    const logger = createLogger();
    const dataset = await runDataPipeline({
      configPath,
      asOf,
      logger,
    });
    process.stdout.write(`${JSON.stringify(dataset)}\n`);
    return;
  }
  process.stdout.write(`obelisk ${VERSION}\n`);
}

const invokedDirectly = process.argv[1]?.includes("cli.") === true;
if (invokedDirectly) {
  void main().catch((error: unknown) => {
    const message =
      error instanceof Error ? error.message : "Obelisk data pipeline failed";
    process.stderr.write(`${message}\n`);
    process.exitCode = 1;
  });
}
