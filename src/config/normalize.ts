import { isValidTimeZone } from "../time/clock.js";
import {
  DEFAULT_COLUMNS,
  DEFAULT_COMMIT_MESSAGE,
  DEFAULT_EXCLUDE_FORKS,
  DEFAULT_EXCLUDE_REPOS,
  DEFAULT_INCLUDE_PRIVATE,
  DEFAULT_LANGUAGE_GROUPS,
  DEFAULT_LANGUAGE_TOP,
  DEFAULT_OUTPUT_BRANCH,
  DEFAULT_OUTPUT_DIR,
  DEFAULT_SHOW_LOCKED,
  DEFAULT_SHOW_PERCENTAGES,
  DEFAULT_THEME,
  DEFAULT_TIMEZONE,
  defaultCalendarPlugin,
  defaultLanguagesPlugin,
  defaultPluginFilter,
} from "./defaults.js";
import type {
  AchievementsPluginConfig,
  CalendarPluginConfig,
  LanguagesPluginConfig,
  NormalizedAchievementsPlugin,
  NormalizedCalendarPlugin,
  NormalizedConfig,
  NormalizedLanguagesPlugin,
  NormalizedPluginFilter,
  PluginFilterConfig,
  PluginId,
  RawObeliskConfig,
} from "./types.js";

export class ConfigNormalizationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConfigNormalizationError";
  }
}

export function qualifyRepoRef(entry: string, user: string): string {
  return entry.includes("/") ? entry : `${user}/${entry}`;
}

function normalizeRepoList(entries: string[] | undefined, user: string): string[] {
  const source = entries ?? DEFAULT_EXCLUDE_REPOS;
  const seen = new Set<string>();
  const normalized: string[] = [];
  for (const entry of source) {
    const qualified = qualifyRepoRef(entry, user);
    const key = qualified.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      normalized.push(qualified);
    }
  }
  return normalized;
}

function unionRepoLists(globalList: string[], pluginList: string[]): string[] {
  const seen = new Set<string>();
  const merged: string[] = [];
  for (const entry of [...globalList, ...pluginList]) {
    const key = entry.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      merged.push(entry);
    }
  }
  return merged;
}

function normalizeFilter(
  pluginId: PluginId,
  raw: PluginFilterConfig | undefined,
  globalExclude: string[],
  user: string,
  warnings: string[],
): NormalizedPluginFilter {
  const defaults = defaultPluginFilter();
  const include = raw?.include;
  const exclude = raw?.exclude;
  if (include !== undefined && include.length === 0) {
    throw new ConfigNormalizationError(`${pluginId}.include must not be empty`);
  }
  if (include !== undefined && exclude !== undefined) {
    warnings.push(
      `${pluginId}: both include and exclude are set; include wins`,
    );
  }
  return {
    include: include ?? defaults.include,
    exclude: include !== undefined ? undefined : (exclude ?? defaults.exclude),
    excludeRepos: unionRepoLists(
      globalExclude,
      normalizeRepoList(raw?.exclude_repos, user),
    ),
  };
}

function languageMembers(groups: Record<string, string[]>): Set<string> {
  const members = new Set<string>();
  for (const labels of Object.values(groups)) {
    for (const label of labels) {
      members.add(label);
    }
  }
  return members;
}

function validateLanguageGroups(groups: Record<string, string[]>): void {
  const seenMembers = new Map<string, string>();
  const groupLabels = new Set(Object.keys(groups));
  for (const [groupLabel, members] of Object.entries(groups)) {
    if (groupLabel.length === 0) {
      throw new ConfigNormalizationError("language group labels must not be empty");
    }
    for (const member of members) {
      const previous = seenMembers.get(member);
      if (previous !== undefined) {
        throw new ConfigNormalizationError(
          `language ${member} appears in more than one group`,
        );
      }
      seenMembers.set(member, groupLabel);
      if (groupLabels.has(member) && member !== groupLabel) {
        throw new ConfigNormalizationError(
          `group label ${member} collides with a grouped language name`,
        );
      }
    }
  }
}

function validateLanguageFilters(
  plugin: NormalizedLanguagesPlugin,
): void {
  const members = languageMembers(plugin.groups);
  const groupLabels = new Set(Object.keys(plugin.groups));
  const labels = [...(plugin.include ?? []), ...(plugin.exclude ?? [])];
  for (const label of labels) {
    if (members.has(label) && !groupLabels.has(label)) {
      throw new ConfigNormalizationError(
        `languages filter ${label} is a group member; use the group label`,
      );
    }
  }
}

function normalizeLanguages(
  raw: LanguagesPluginConfig | undefined,
  globalExclude: string[],
  user: string,
  warnings: string[],
): NormalizedLanguagesPlugin {
  const defaults = defaultLanguagesPlugin();
  const filter = normalizeFilter("languages", raw, globalExclude, user, warnings);
  const groups = raw?.groups ?? { ...DEFAULT_LANGUAGE_GROUPS };
  validateLanguageGroups(groups);
  const plugin: NormalizedLanguagesPlugin = {
    ...filter,
    top: raw?.top ?? DEFAULT_LANGUAGE_TOP,
    showPercentages: raw?.show_percentages ?? DEFAULT_SHOW_PERCENTAGES,
    groups,
  };
  if (raw?.groups === undefined) {
    plugin.groups = defaults.groups;
  }
  validateLanguageFilters(plugin);
  return plugin;
}

function normalizeCalendar(
  raw: CalendarPluginConfig | undefined,
  globalExclude: string[],
  user: string,
): NormalizedCalendarPlugin {
  const defaults = defaultCalendarPlugin();
  const style = raw?.style ?? defaults.style;
  if (style !== "isometric" && style !== "flat") {
    throw new ConfigNormalizationError("calendar.style must be isometric or flat");
  }
  return {
    style,
    excludeRepos: unionRepoLists(
      globalExclude,
      normalizeRepoList(raw?.exclude_repos, user),
    ),
  };
}

function normalizeAchievements(
  raw: AchievementsPluginConfig | undefined,
  globalExclude: string[],
  user: string,
  warnings: string[],
): NormalizedAchievementsPlugin {
  return {
    ...normalizeFilter("achievements", raw, globalExclude, user, warnings),
    showLocked: raw?.show_locked ?? DEFAULT_SHOW_LOCKED,
  };
}

export function normalizeConfig(raw: RawObeliskConfig): {
  config: NormalizedConfig;
  warnings: string[];
} {
  const warnings: string[] = [];
  const timezone = raw.timezone ?? DEFAULT_TIMEZONE;
  if (!isValidTimeZone(timezone)) {
    throw new ConfigNormalizationError(`timezone ${timezone} is not a valid IANA name`);
  }

  const excludeRepos = normalizeRepoList(raw.exclude_repos, raw.user);
  const plugins = raw.plugins ?? {};

  const config: NormalizedConfig = {
    user: raw.user,
    timezone,
    includePrivate: raw.include_private ?? DEFAULT_INCLUDE_PRIVATE,
    theme: raw.theme ?? DEFAULT_THEME,
    columns: raw.columns ?? DEFAULT_COLUMNS,
    excludeRepos,
    excludeForks: raw.exclude_forks ?? DEFAULT_EXCLUDE_FORKS,
    output: {
      branch: raw.output?.branch ?? DEFAULT_OUTPUT_BRANCH,
      dir: raw.output?.dir ?? DEFAULT_OUTPUT_DIR,
      commitMessage: raw.output?.commit_message ?? DEFAULT_COMMIT_MESSAGE,
    },
    plugins: {
      commits: normalizeFilter(
        "commits",
        plugins.commits,
        excludeRepos,
        raw.user,
        warnings,
      ),
      activity: normalizeFilter(
        "activity",
        plugins.activity,
        excludeRepos,
        raw.user,
        warnings,
      ),
      repositories: normalizeFilter(
        "repositories",
        plugins.repositories,
        excludeRepos,
        raw.user,
        warnings,
      ),
      community: normalizeFilter(
        "community",
        plugins.community,
        excludeRepos,
        raw.user,
        warnings,
      ),
      streaks: normalizeFilter(
        "streaks",
        plugins.streaks,
        excludeRepos,
        raw.user,
        warnings,
      ),
      achievements: normalizeAchievements(
        plugins.achievements,
        excludeRepos,
        raw.user,
        warnings,
      ),
      languages: normalizeLanguages(
        plugins.languages,
        excludeRepos,
        raw.user,
        warnings,
      ),
      calendar: normalizeCalendar(plugins.calendar, excludeRepos, raw.user),
      stargazers: normalizeFilter(
        "stargazers",
        plugins.stargazers,
        excludeRepos,
        raw.user,
        warnings,
      ),
    },
  };

  return { config, warnings };
}

export function assertLanguageGroupsAgainstData(
  groups: Record<string, string[]>,
  languageNames: readonly string[],
): void {
  const members = languageMembers(groups);
  const present = new Set(languageNames);
  for (const groupLabel of Object.keys(groups)) {
    if (present.has(groupLabel) && !members.has(groupLabel)) {
      throw new ConfigNormalizationError(
        `group label ${groupLabel} collides with an ungrouped language name`,
      );
    }
  }
}
