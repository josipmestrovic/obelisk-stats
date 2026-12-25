import { loadConfigFile } from "./config/load.js";
import { assertLanguageGroupsAgainstData } from "./config/normalize.js";
import type { NormalizedConfig, PluginId, Theme } from "./config/types.js";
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
import type { ExcludeMatchResult } from "./github/types.js";
import {
  attachStarEvents,
  fetchRawDataset,
  fetchStarEvents,
} from "./github/fetch.js";
import { buildAllPluginCards } from "./plugins/index.js";
import type { PluginCardModel } from "./plugins/types.js";
import { createLogger, publicErrorMessage } from "./privacy/log.js";
import type { Logger } from "./privacy/log.js";
import {
  privateIdentifiersFromRaw,
  redactDataset,
} from "./privacy/redact.js";
import type { PrivacySafeDataset } from "./privacy/redact.js";
import { renderOutputs } from "./render/index.js";
import type { RenderedOutputs } from "./render/index.js";
import { resolveAsOf, systemClock } from "./time/clock.js";
import type { Clock } from "./time/clock.js";
import { formatDryRunReport } from "./output/dry-run.js";
import type { PrivacySafeExclude } from "./output/dry-run.js";
import { assertCommitMessageSafe, publicRepositoryNames } from "./output/commit-message.js";

export type { PrivacySafeExclude };

export interface PipelineOptions {
  configPath: string;
  asOf?: string;
  clock?: Clock;
  token?: string;
  transport?: GraphQLTransport;
  logger?: Logger;
  theme?: Theme;
}

export interface PrivacyPipelineResult {
  dataset: PrivacySafeDataset;
  config: NormalizedConfig;
  warnings: string[];
  exclude: {
    global: PrivacySafeExclude;
    plugins: Record<PluginId, PrivacySafeExclude>;
  };
  forbidden: string[];
}

export interface GenerateResult extends PrivacyPipelineResult {
  cards: PluginCardModel[];
  report: string;
  rendered: RenderedOutputs | null;
}

function privacySafeExclude(result: ExcludeMatchResult): PrivacySafeExclude {
  return {
    matchedPublic: [...result.matchedPublic],
    matchedPrivateCount: result.matchedPrivateCount,
    unmatchedCount: result.unmatchedCount,
  };
}

function withTheme(config: NormalizedConfig, theme: Theme | undefined): NormalizedConfig {
  if (theme === undefined) {
    return config;
  }
  return { ...config, theme };
}

export function resolveDataToken(
  explicit: string | undefined,
  env: NodeJS.ProcessEnv = process.env,
): string {
  const token = explicit ?? env.OBELISK_TOKEN ?? "";
  if (token.length === 0) {
    throw new Error("Missing GitHub token");
  }
  return token;
}

export async function runPrivacyPipeline(
  options: PipelineOptions,
): Promise<PrivacyPipelineResult> {
  const logger = options.logger ?? createLogger({ write: () => undefined });
  const loaded = loadConfigFile(options.configPath);
  const config = withTheme(loaded.config, options.theme);
  for (const warning of loaded.warnings) {
    logger.warn(warning);
  }

  const asOf = resolveAsOf(options.asOf, options.clock ?? systemClock);
  if (options.transport === undefined) {
    resolveDataToken(options.token);
  }
  const transport =
    options.transport ??
    createHttpTransport(resolveDataToken(options.token));
  const client = createGitHubClient(transport);

  let forbidden: string[] = [];
  try {
    const rawWithoutStars = await fetchRawDataset(
      client,
      config.user,
      asOf,
    );
    forbidden = privateIdentifiersFromRaw(rawWithoutStars);
    logger.setForbidden(forbidden);

    const remainingIds = remainingRepositoryIdsAfterGlobalExclude(
      rawWithoutStars,
      config,
    );
    const stars = await fetchStarEvents(client, remainingIds, asOf);
    const raw = attachStarEvents(rawWithoutStars, stars);
    const excluded = applyExcludeRepos(raw, config);

    const languageNames = new Set<string>();
    for (const repository of excluded.slices.languages.repositories) {
      if (!config.includePrivate && repository.isPrivate) {
        continue;
      }
      for (const language of repository.languages) {
        languageNames.add(language.name);
      }
    }
    assertLanguageGroupsAgainstData(
      config.plugins.languages.groups,
      [...languageNames],
    );

    const global = buildPluginAggregates(
      excluded.slices.global,
      config.includePrivate,
      config.timezone,
    );
    const plugins = {} as Record<
      PluginId,
      ReturnType<typeof buildPluginAggregates>
    >;
    for (const pluginId of PLUGIN_IDS) {
      plugins[pluginId] = buildPluginAggregates(
        excluded.slices[pluginId],
        config.includePrivate,
        config.timezone,
      );
    }

    const safe = redactDataset({
      user: config.user,
      asOf: asOf.toISOString(),
      timezone: config.timezone,
      includePrivate: config.includePrivate,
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

    const pluginExclude = {} as Record<PluginId, PrivacySafeExclude>;
    for (const pluginId of PLUGIN_IDS) {
      pluginExclude[pluginId] = privacySafeExclude(excluded.plugins[pluginId]);
    }

    logger.info(
      `fetched repositories=${safe.global.repositories.length} private=${safe.global.repositories.filter((repository) => repository.visibility === "private").length}`,
    );
    logger.info(
      `exclude matched_public=${safe.exclude.matchedPublic.length} matched_private=${safe.exclude.matchedPrivateCount} unmatched=${safe.exclude.unmatchedCount}`,
    );

    assertCommitMessageSafe(config.output.commitMessage, [
      ...forbidden,
      ...publicRepositoryNames(safe),
    ]);

    return {
      dataset: safe,
      config,
      warnings: loaded.warnings,
      exclude: {
        global: privacySafeExclude(excluded.global),
        plugins: pluginExclude,
      },
      forbidden,
    };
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

export async function runDataPipeline(
  options: PipelineOptions,
): Promise<PrivacySafeDataset> {
  const result = await runPrivacyPipeline(options);
  return result.dataset;
}

export async function generateObelisk(
  options: PipelineOptions & { dryRun?: boolean },
): Promise<GenerateResult> {
  const pipeline = await runPrivacyPipeline(options);
  const cards = buildAllPluginCards(pipeline.dataset, pipeline.config);
  const report = formatDryRunReport({
    dataset: pipeline.dataset,
    config: pipeline.config,
    exclude: pipeline.exclude,
    cards,
  });
  const rendered =
    options.dryRun === true
      ? null
      : renderOutputs(pipeline.dataset, pipeline.config);
  return {
    ...pipeline,
    cards,
    report,
    rendered,
  };
}
