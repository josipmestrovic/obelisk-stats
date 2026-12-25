/**
 * Original Obelisk icon paths, except the star path which is copied from
 * Primer Octicons star-16 under the MIT License. See THIRD_PARTY_NOTICES.
 */

export const STAR_ICON_PATH =
  "M8 .25a.75.75 0 0 1 .673.418l1.882 3.815 4.21.612a.75.75 0 0 1 .416 1.279l-3.046 2.97.719 4.192a.751.751 0 0 1-1.088.791L8 12.347l-3.766 1.98a.75.75 0 0 1-1.088-.79l.72-4.194L.818 6.374a.75.75 0 0 1 .416-1.28l4.21-.611L7.327.668A.75.75 0 0 1 8 .25Zm0 2.445L6.615 5.5a.75.75 0 0 1-.564.41l-3.097.45 2.24 2.184a.75.75 0 0 1 .216.664l-.528 3.084 2.769-1.456a.75.75 0 0 1 .698 0l2.77 1.456-.53-3.084a.75.75 0 0 1 .216-.664l2.24-2.183-3.096-.45a.75.75 0 0 1-.564-.41L8 2.694Z";

export const COMMIT_ICON_PATH =
  "M8 2.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11Zm0 2a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7Z";

export const REPO_ICON_PATH =
  "M3 2.5h7.5A1.5 1.5 0 0 1 12 4v9.5H4.5A1.5 1.5 0 0 1 3 12V2.5Zm1.5 1V12c0 .3.2.5.5.5H11V4a.5.5 0 0 0-.5-.5H4.5Z";

export const PEOPLE_ICON_PATH =
  "M6 3.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4Zm4.5.5a1.75 1.75 0 1 0 0 3.5 1.75 1.75 0 0 0 0-3.5ZM2.5 12c0-1.7 1.6-3 3.5-3s3.5 1.3 3.5 3v.5h-7V12Zm7.2-.2c.4-.9 1.3-1.6 2.5-1.6 1.5 0 2.8 1 2.8 2.3v.5h-5.1c.1-.4.1-.8-.2-1.2Z";

export const FLAME_ICON_PATH =
  "M8 1.5c.4 2.2-.6 3.2-1.6 4.3C5.2 7.1 4.5 8.2 4.5 10a3.5 3.5 0 0 0 7 0c0-1.5-.6-2.6-1.4-3.6C9.4 5.5 8.8 4.4 8 1.5Z";

export const LANGUAGE_ICON_PATH =
  "M3 3.5h10v2H3v-2Zm0 3.5h7v2H3V7Zm0 3.5h10v2H3v-2Z";

export const CALENDAR_ICON_PATH =
  "M3.5 3h9A1.5 1.5 0 0 1 14 4.5v8A1.5 1.5 0 0 1 12.5 14h-9A1.5 1.5 0 0 1 2 12.5v-8A1.5 1.5 0 0 1 3.5 3Zm0 3v6.5h9V6h-9Z";

export function iconMarkup(
  pathData: string,
  x: number,
  y: number,
  fill: string,
  scale = 1,
): string {
  const transform = `translate(${x} ${y}) scale(${scale})`;
  return `<path d="${pathData}" fill="${fill}" transform="${transform}"/>`;
}
