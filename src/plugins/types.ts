import type { CalendarStyle, PluginId } from "../config/types.js";
import type { RankLetter } from "./achievements-thresholds.js";

export interface CardBase {
  plugin: PluginId;
  title: string;
  empty: boolean;
  emptyMessage: string | null;
}

export interface CommitsItem {
  id: "total_commits" | "avg_per_day" | "highest_day";
  label: string;
  value: number;
  kind: "integer" | "average";
}

export interface CommitsCardModel extends CardBase {
  plugin: "commits";
  items: CommitsItem[];
}

export interface ActivityItem {
  id: "commits" | "prs_opened" | "issues_opened" | "contributed_to";
  label: string;
  value: number;
}

export interface ActivityCardModel extends CardBase {
  plugin: "activity";
  items: ActivityItem[];
}

export interface PublicRepositoryCard {
  name: string;
  nameWithOwner: string;
  description: string | null;
  url: string;
  stars: number;
  forks: number;
  language: string | null;
}

export interface RepositoriesItem {
  id: "owned_public" | "stars" | "forks";
  label: string;
  value: number;
}

export interface RepositoriesCardModel extends CardBase {
  plugin: "repositories";
  items: RepositoriesItem[];
  cards: PublicRepositoryCard[];
}

export interface CommunityItem {
  id: "followers" | "following" | "organizations";
  label: string;
  value: number;
}

export interface CommunityCardModel extends CardBase {
  plugin: "community";
  items: CommunityItem[];
}

export interface StreaksItem {
  id: "current_streak" | "longest_streak" | "active_days";
  label: string;
  value: number;
}

export interface StreaksCardModel extends CardBase {
  plugin: "streaks";
  items: StreaksItem[];
  currentStreak: number;
  longestStreak: number;
  activeDays: number;
  weekly: number[];
  weekTotal: number;
}

export interface AchievementBadge {
  id: string;
  label: string;
  value: number;
  rank: RankLetter | null;
  locked: boolean;
}

export interface AchievementsCardModel extends CardBase {
  plugin: "achievements";
  items: AchievementBadge[];
}

export interface LanguageRow {
  rank: number;
  label: string;
  size: number;
  percent?: number;
}

export interface LanguagesCardModel extends CardBase {
  plugin: "languages";
  showPercentages: boolean;
  items: LanguageRow[];
}

export interface CalendarCell {
  date: string;
  count: number;
  weekIndex: number;
  dayIndex: number;
  level: 0 | 1 | 2 | 3 | 4;
}

export interface CalendarCardModel extends CardBase {
  plugin: "calendar";
  style: CalendarStyle;
  startDate: string;
  endDate: string;
  weeks: number;
  cells: CalendarCell[];
}

export interface StargazersCardModel extends CardBase {
  plugin: "stargazers";
  showTotal: boolean;
  showSparkline: boolean;
  total: number;
  sparkline: number[];
}

export type PluginCardModel =
  | CommitsCardModel
  | ActivityCardModel
  | RepositoriesCardModel
  | CommunityCardModel
  | StreaksCardModel
  | AchievementsCardModel
  | LanguagesCardModel
  | CalendarCardModel
  | StargazersCardModel;

export const EMPTY_MESSAGES: Record<PluginId, string> = {
  commits: "No commits items selected",
  activity: "No activity items selected",
  repositories: "No repository items selected",
  community: "No community items selected",
  streaks: "No streak items selected",
  achievements: "No achievement items selected",
  languages: "No language items selected",
  calendar: "No calendar data",
  stargazers: "No stargazer items selected",
};
