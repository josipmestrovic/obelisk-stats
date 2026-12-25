export const PLUGIN_IDS = [
  "commits",
  "activity",
  "repositories",
  "community",
  "streaks",
  "achievements",
  "languages",
  "calendar",
  "stargazers",
] as const;

export type PluginId = (typeof PLUGIN_IDS)[number];

export const PLUGIN_ITEM_IDS = {
  commits: ["total_commits", "avg_per_day", "highest_day"],
  activity: ["commits", "prs_opened", "issues_opened", "contributed_to"],
  repositories: ["owned_public", "stars", "forks", "cards"],
  community: ["followers", "following", "organizations"],
  streaks: ["current_streak", "longest_streak", "active_days"],
  achievements: [
    "commits",
    "stars",
    "pull_requests",
    "issues",
    "followers",
    "streak",
    "repositories",
    "languages",
  ],
  languages: [] as string[],
  calendar: [] as string[],
  stargazers: ["total", "sparkline"],
} as const;

export type Theme = "light" | "dark" | "both";
export type CalendarStyle = "isometric" | "flat";

export interface PluginFilterConfig {
  include?: string[];
  exclude?: string[];
  exclude_repos?: string[];
}

export interface LanguagesPluginConfig extends PluginFilterConfig {
  top?: number;
  show_percentages?: boolean;
  groups?: Record<string, string[]>;
}

export interface CalendarPluginConfig {
  style?: CalendarStyle;
  exclude_repos?: string[];
}

export interface AchievementsPluginConfig extends PluginFilterConfig {
  show_locked?: boolean;
}

export interface OutputConfig {
  branch?: string;
  dir?: string;
  commit_message?: string;
}

export interface RawObeliskConfig {
  user: string;
  timezone?: string;
  include_private?: boolean;
  theme?: Theme;
  columns?: number;
  exclude_repos?: string[];
  exclude_forks?: boolean;
  output?: OutputConfig;
  plugins?: {
    commits?: PluginFilterConfig;
    activity?: PluginFilterConfig;
    repositories?: PluginFilterConfig;
    community?: PluginFilterConfig;
    streaks?: PluginFilterConfig;
    achievements?: AchievementsPluginConfig;
    languages?: LanguagesPluginConfig;
    calendar?: CalendarPluginConfig;
    stargazers?: PluginFilterConfig;
  };
}

export interface NormalizedPluginFilter {
  include: string[] | undefined;
  exclude: string[] | undefined;
  excludeRepos: string[];
}

export interface NormalizedLanguagesPlugin extends NormalizedPluginFilter {
  top: number;
  showPercentages: boolean;
  groups: Record<string, string[]>;
}

export interface NormalizedCalendarPlugin {
  style: CalendarStyle;
  excludeRepos: string[];
}

export interface NormalizedAchievementsPlugin extends NormalizedPluginFilter {
  showLocked: boolean;
}

export interface NormalizedConfig {
  user: string;
  timezone: string;
  includePrivate: boolean;
  theme: Theme;
  columns: number;
  excludeRepos: string[];
  excludeForks: boolean;
  output: {
    branch: string;
    dir: string;
    commitMessage: string;
  };
  plugins: {
    commits: NormalizedPluginFilter;
    activity: NormalizedPluginFilter;
    repositories: NormalizedPluginFilter;
    community: NormalizedPluginFilter;
    streaks: NormalizedPluginFilter;
    achievements: NormalizedAchievementsPlugin;
    languages: NormalizedLanguagesPlugin;
    calendar: NormalizedCalendarPlugin;
    stargazers: NormalizedPluginFilter;
  };
}

export interface LoadedConfig {
  config: NormalizedConfig;
  warnings: string[];
}
