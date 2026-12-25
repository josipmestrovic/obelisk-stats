import { GitHubClientError } from "./client.js";

export interface StarHistoryDayCount {
  date: string;
  count: number;
}

export interface StarHistoryClient {
  fetchDailyCounts(nameWithOwner: string): Promise<StarHistoryDayCount[]>;
}

interface StarHistoryWeek {
  week: number;
  total: number;
  days: number[];
}

const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_PAGES = 100;

function parseNameWithOwner(
  nameWithOwner: string,
): { owner: string; repo: string } | undefined {
  const slash = nameWithOwner.indexOf("/");
  if (slash <= 0 || slash === nameWithOwner.length - 1) {
    return undefined;
  }
  if (nameWithOwner.indexOf("/", slash + 1) !== -1) {
    return undefined;
  }
  return {
    owner: nameWithOwner.slice(0, slash),
    repo: nameWithOwner.slice(slash + 1),
  };
}

function isWeek(value: unknown): value is StarHistoryWeek {
  if (value === null || typeof value !== "object") {
    return false;
  }
  const week = value as { week?: unknown; total?: unknown; days?: unknown };
  return (
    typeof week.week === "number" &&
    Number.isFinite(week.week) &&
    typeof week.total === "number" &&
    Array.isArray(week.days)
  );
}

function utcDateFromUnixSeconds(seconds: number): string {
  return new Date(seconds * 1000).toISOString().slice(0, 10);
}

export function dailyCountsFromHistoryWeeks(
  weeks: readonly StarHistoryWeek[],
): StarHistoryDayCount[] {
  const counts: StarHistoryDayCount[] = [];
  for (const week of weeks) {
    for (let dayIndex = 0; dayIndex < week.days.length; dayIndex += 1) {
      const count = week.days[dayIndex];
      if (typeof count !== "number" || !Number.isFinite(count) || count <= 0) {
        continue;
      }
      const date = utcDateFromUnixSeconds(week.week + dayIndex * (DAY_MS / 1000));
      counts.push({ date, count: Math.floor(count) });
    }
  }
  return counts;
}

export function createStarHistoryClient(token?: string): StarHistoryClient {
  return {
    async fetchDailyCounts(nameWithOwner: string): Promise<StarHistoryDayCount[]> {
      const parsed = parseNameWithOwner(nameWithOwner);
      if (parsed === undefined) {
        throw new GitHubClientError("GitHub star history request failed: status=400");
      }
      const weeks: StarHistoryWeek[] = [];
      for (let page = 1; page <= MAX_PAGES; page += 1) {
        const url =
          `https://api.github.com/repos/${encodeURIComponent(parsed.owner)}/` +
          `${encodeURIComponent(parsed.repo)}/stargazers/history?per_page=30&page=${page}`;
        const headers: Record<string, string> = {
          Accept: "application/vnd.github+json",
          "User-Agent": "obelisk-stats",
          "X-GitHub-Api-Version": "2022-11-28",
        };
        if (token !== undefined && token.length > 0) {
          headers.Authorization = `Bearer ${token}`;
        }
        const response = await fetch(url, { headers });
        if (!response.ok) {
          throw new GitHubClientError(
            `GitHub star history request failed: status=${response.status}`,
          );
        }
        const payload = (await response.json()) as unknown;
        if (!Array.isArray(payload) || payload.length === 0) {
          break;
        }
        for (const item of payload) {
          if (isWeek(item)) {
            weeks.push(item);
          }
        }
        if (payload.length < 30) {
          break;
        }
      }
      return dailyCountsFromHistoryWeeks(weeks);
    },
  };
}
