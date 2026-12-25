import type {
  CalendarStyle,
  NormalizedAchievementsPlugin,
  NormalizedCalendarPlugin,
  NormalizedLanguagesPlugin,
  NormalizedPluginFilter,
  Theme,
} from "./types.js";

export const DEFAULT_INCLUDE_PRIVATE = false;
export const DEFAULT_TIMEZONE = "UTC";
export const DEFAULT_THEME: Theme = "both";
export const DEFAULT_COLUMNS = 2;
export const DEFAULT_EXCLUDE_REPOS: string[] = [];
export const DEFAULT_EXCLUDE_FORKS = true;
export const DEFAULT_LANGUAGE_TOP = 8;
export const DEFAULT_SHOW_PERCENTAGES = true;
export const DEFAULT_LANGUAGE_GROUPS: Record<string, string[]> = {};
export const DEFAULT_CALENDAR_STYLE: CalendarStyle = "isometric";
export const DEFAULT_SHOW_LOCKED = false;
export const DEFAULT_OUTPUT_BRANCH = "metrics";
export const DEFAULT_OUTPUT_DIR = ".";
export const DEFAULT_COMMIT_MESSAGE = "Update Obelisk stats";

export function defaultPluginFilter(): NormalizedPluginFilter {
  return {
    include: undefined,
    exclude: undefined,
    excludeRepos: [],
  };
}

export function defaultLanguagesPlugin(): NormalizedLanguagesPlugin {
  return {
    ...defaultPluginFilter(),
    top: DEFAULT_LANGUAGE_TOP,
    showPercentages: DEFAULT_SHOW_PERCENTAGES,
    groups: { ...DEFAULT_LANGUAGE_GROUPS },
  };
}

export function defaultCalendarPlugin(): NormalizedCalendarPlugin {
  return {
    style: DEFAULT_CALENDAR_STYLE,
    excludeRepos: [],
  };
}

export function defaultAchievementsPlugin(): NormalizedAchievementsPlugin {
  return {
    ...defaultPluginFilter(),
    showLocked: DEFAULT_SHOW_LOCKED,
  };
}
