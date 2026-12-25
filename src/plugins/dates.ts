const DAY_MS = 24 * 60 * 60 * 1000;

export interface YmdParts {
  year: number;
  month: number;
  day: number;
}

export function parseYmd(value: string): YmdParts {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (match === null) {
    throw new Error("Invalid calendar day");
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  return { year, month, day };
}

export function formatYmd(year: number, month: number, day: number): string {
  const instant = new Date(Date.UTC(year, month - 1, day));
  const yyyy = String(instant.getUTCFullYear()).padStart(4, "0");
  const mm = String(instant.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(instant.getUTCDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export function addDays(value: string, delta: number): string {
  const parts = parseYmd(value);
  return formatYmd(parts.year, parts.month, parts.day + delta);
}

export function weekdaySunday0(value: string): number {
  const parts = parseYmd(value);
  return new Date(Date.UTC(parts.year, parts.month - 1, parts.day)).getUTCDay();
}

export function inclusiveDayCount(start: string, end: string): number {
  const from = parseYmd(start);
  const to = parseYmd(end);
  const delta =
    Date.UTC(to.year, to.month - 1, to.day) -
    Date.UTC(from.year, from.month - 1, from.day);
  return Math.round(delta / DAY_MS) + 1;
}

export function monthKey(day: string): string {
  return day.slice(0, 7);
}

export function addMonths(yearMonth: string, delta: number): string {
  const year = Number(yearMonth.slice(0, 4));
  const month = Number(yearMonth.slice(5, 7));
  const instant = new Date(Date.UTC(year, month - 1 + delta, 1));
  const yyyy = String(instant.getUTCFullYear()).padStart(4, "0");
  const mm = String(instant.getUTCMonth() + 1).padStart(2, "0");
  return `${yyyy}-${mm}`;
}

export function compareYmd(left: string, right: string): number {
  if (left < right) {
    return -1;
  }
  if (left > right) {
    return 1;
  }
  return 0;
}
