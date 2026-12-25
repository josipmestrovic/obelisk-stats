import type { PluginCardModel } from "../../plugins/types.js";
import { CARD_GAP, CARD_WIDTH, profileWidth } from "../layout.js";
import { svgDocument } from "../svg.js";
import { paletteFor, type RenderTheme } from "../theme.js";
import { renderActivityCard } from "./activity.js";
import { renderAchievementsCard } from "./achievements.js";
import { renderCalendarCard } from "./calendar.js";
import { renderCommitsCard } from "./commits.js";
import { renderCommunityCard } from "./community.js";
import { renderLanguagesCard } from "./languages.js";
import { renderRepositoriesCard } from "./repositories.js";
import { renderStargazersCard } from "./stargazers.js";
import { renderStreaksCard } from "./streaks.js";

export function renderPluginCard(
  model: PluginCardModel,
  theme: RenderTheme,
  width: number,
): string {
  switch (model.plugin) {
    case "commits":
      return renderCommitsCard(model, theme, width);
    case "activity":
      return renderActivityCard(model, theme, width);
    case "repositories":
      return renderRepositoriesCard(model, theme, width);
    case "community":
      return renderCommunityCard(model, theme, width);
    case "streaks":
      return renderStreaksCard(model, theme, width);
    case "achievements":
      return renderAchievementsCard(model, theme, width);
    case "languages":
      return renderLanguagesCard(model, theme, width);
    case "calendar":
      return renderCalendarCard(model, theme, width);
    case "stargazers":
      return renderStargazersCard(model, theme, width);
  }
}

function readSvgSize(svg: string): { width: number; height: number } {
  const widthMatch = /(?:^|\s)width="([0-9]+(?:\.[0-9]+)?)"/.exec(svg);
  const heightMatch = /(?:^|\s)height="([0-9]+(?:\.[0-9]+)?)"/.exec(svg);
  return {
    width: widthMatch?.[1] === undefined ? CARD_WIDTH : Number(widthMatch[1]),
    height: heightMatch?.[1] === undefined ? 0 : Number(heightMatch[1]),
  };
}

function embedSvg(svg: string, x: number, y: number): string {
  return svg
    .replace(
      "<svg ",
      `<svg x="${x}" y="${y}" `,
    )
    .replace(/\n$/, "");
}

export function renderProfileCard(
  models: readonly PluginCardModel[],
  theme: RenderTheme,
  columns: number,
): string {
  const width = profileWidth(columns);
  const palette = paletteFor(theme);
  const placed: string[] = [];
  let cursorX = 0;
  let cursorY = 0;
  let rowHeight = 0;
  let column = 0;

  for (const model of models) {
    const fullWidth = model.plugin === "calendar" || columns <= 1;
    const cardWidth = fullWidth ? width : CARD_WIDTH;
    if (fullWidth && column !== 0) {
      cursorY += rowHeight + CARD_GAP;
      cursorX = 0;
      column = 0;
      rowHeight = 0;
    }
    const svg = renderPluginCard(model, theme, cardWidth);
    const size = readSvgSize(svg);
    placed.push(embedSvg(svg, cursorX, cursorY));
    rowHeight = Math.max(rowHeight, size.height);
    if (fullWidth || column === columns - 1) {
      cursorY += rowHeight + CARD_GAP;
      cursorX = 0;
      column = 0;
      rowHeight = 0;
    } else {
      cursorX += CARD_WIDTH + CARD_GAP;
      column += 1;
    }
  }

  if (column !== 0) {
    cursorY += rowHeight + CARD_GAP;
  }
  const height = Math.max(cursorY - CARD_GAP, 0);
  const body = [
    `<rect x="0" y="0" width="${width}" height="${height}" fill="${palette.background}"/>`,
    ...placed,
  ].join("\n");
  return svgDocument(width, height, "Obelisk profile", body);
}
