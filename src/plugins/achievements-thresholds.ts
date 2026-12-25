export type AchievementId =
  | "commits"
  | "stars"
  | "pull_requests"
  | "issues"
  | "followers"
  | "streak"
  | "repositories"
  | "languages";

export type RankLetter = "S" | "A" | "B" | "C";

export interface AchievementThresholds {
  C: number;
  B: number;
  A: number;
  S: number;
}

export const ACHIEVEMENT_IDS: readonly AchievementId[] = [
  "commits",
  "stars",
  "pull_requests",
  "issues",
  "followers",
  "streak",
  "repositories",
  "languages",
];

export const ACHIEVEMENT_LABELS: Record<AchievementId, string> = {
  commits: "Commits",
  stars: "Stars",
  pull_requests: "Pull requests",
  issues: "Issues",
  followers: "Followers",
  streak: "Streak",
  repositories: "Repositories",
  languages: "Languages",
};

/**
 * Original Obelisk thresholds. Rank letter is the highest threshold met.
 * Only the S/A/B/C rank-letter idea is attributed to Metrics.
 */
export const ACHIEVEMENT_THRESHOLDS: Record<AchievementId, AchievementThresholds> =
  {
    commits: { C: 100, B: 500, A: 1000, S: 5000 },
    stars: { C: 10, B: 50, A: 100, S: 500 },
    pull_requests: { C: 10, B: 50, A: 100, S: 500 },
    issues: { C: 10, B: 50, A: 100, S: 500 },
    followers: { C: 10, B: 50, A: 100, S: 500 },
    streak: { C: 7, B: 30, A: 100, S: 365 },
    repositories: { C: 5, B: 10, A: 20, S: 50 },
    languages: { C: 3, B: 5, A: 8, S: 12 },
  };

export function rankForValue(
  id: AchievementId,
  value: number,
): RankLetter | null {
  const thresholds = ACHIEVEMENT_THRESHOLDS[id];
  if (value >= thresholds.S) {
    return "S";
  }
  if (value >= thresholds.A) {
    return "A";
  }
  if (value >= thresholds.B) {
    return "B";
  }
  if (value >= thresholds.C) {
    return "C";
  }
  return null;
}
