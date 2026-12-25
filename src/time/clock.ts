export type Clock = () => Date;

export const systemClock: Clock = () => new Date();

export function resolveAsOf(explicit: string | undefined, clock: Clock): Date {
  if (explicit !== undefined) {
    const parsed = new Date(explicit);
    if (Number.isNaN(parsed.getTime())) {
      throw new Error("Invalid as-of instant");
    }
    return parsed;
  }
  return clock();
}

export function zonedDay(isoInstant: string, timeZone: string): string {
  const instant = new Date(isoInstant);
  if (Number.isNaN(instant.getTime())) {
    throw new Error("Invalid contribution timestamp");
  }
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(instant);
  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  const day = parts.find((part) => part.type === "day")?.value;
  if (year === undefined || month === undefined || day === undefined) {
    throw new Error("Unable to bucket contribution day");
  }
  return `${year}-${month}-${day}`;
}

export function isValidTimeZone(timeZone: string): boolean {
  try {
    Intl.DateTimeFormat("en-US", { timeZone }).format(new Date(0));
    return true;
  } catch {
    return false;
  }
}
