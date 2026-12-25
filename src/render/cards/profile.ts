import type { PluginCardModel } from "../../plugins/types.js";
import type { PluginId } from "../../config/types.js";
import { renderFooter } from "../footer.js";
import {
  CARD_GAP,
  CARD_WIDTH,
  PROFILE_FOOTER_HEIGHT,
  profileWidth,
} from "../layout.js";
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

export const PROFILE_PLUGIN_ORDER: readonly PluginId[] = [
  "commits",
  "activity",
  "repositories",
  "community",
  "streaks",
  "achievements",
  "languages",
  "stargazers",
  "calendar",
];

export function renderPluginCard(
  model: PluginCardModel,
  theme: RenderTheme,
  width: number,
  minHeight = 0,
): string {
  switch (model.plugin) {
    case "commits":
      return renderCommitsCard(model, theme, width, minHeight);
    case "activity":
      return renderActivityCard(model, theme, width, minHeight);
    case "repositories":
      return renderRepositoriesCard(model, theme, width, minHeight);
    case "community":
      return renderCommunityCard(model, theme, width, minHeight);
    case "streaks":
      return renderStreaksCard(model, theme, width, minHeight);
    case "achievements":
      return renderAchievementsCard(model, theme, width, minHeight);
    case "languages":
      return renderLanguagesCard(model, theme, width, minHeight);
    case "calendar":
      return renderCalendarCard(model, theme, width, minHeight);
    case "stargazers":
      return renderStargazersCard(model, theme, width, minHeight);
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

function orderedModels(
  models: readonly PluginCardModel[],
): PluginCardModel[] {
  const byPlugin = new Map(models.map((model) => [model.plugin, model]));
  const ordered: PluginCardModel[] = [];
  for (const plugin of PROFILE_PLUGIN_ORDER) {
    const model = byPlugin.get(plugin);
    if (model !== undefined) {
      ordered.push(model);
    }
  }
  return ordered;
}

export function renderProfileCard(
  models: readonly PluginCardModel[],
  theme: RenderTheme,
  columns: number,
): string {
  const width = profileWidth(columns);
  const palette = paletteFor(theme);
  const placed: string[] = [];
  let cursorY = 0;
  const sequence = orderedModels(models);

  const flushPair = (
    left: PluginCardModel,
    right: PluginCardModel | undefined,
  ): void => {
    if (right === undefined || columns <= 1) {
      const svg = renderPluginCard(left, theme, columns <= 1 ? width : CARD_WIDTH);
      const size = readSvgSize(svg);
      placed.push(embedSvg(svg, 0, cursorY));
      cursorY += size.height + CARD_GAP;
      return;
    }
    const leftNatural = renderPluginCard(left, theme, CARD_WIDTH);
    const rightNatural = renderPluginCard(right, theme, CARD_WIDTH);
    const rowHeight = Math.max(
      readSvgSize(leftNatural).height,
      readSvgSize(rightNatural).height,
    );
    placed.push(
      embedSvg(renderPluginCard(left, theme, CARD_WIDTH, rowHeight), 0, cursorY),
    );
    placed.push(
      embedSvg(
        renderPluginCard(right, theme, CARD_WIDTH, rowHeight),
        CARD_WIDTH + CARD_GAP,
        cursorY,
      ),
    );
    cursorY += rowHeight + CARD_GAP;
  };

  for (let index = 0; index < sequence.length; index += 1) {
    const model = sequence[index];
    if (model === undefined) {
      continue;
    }
    if (model.plugin === "calendar") {
      const svg = renderPluginCard(model, theme, width);
      const size = readSvgSize(svg);
      placed.push(embedSvg(svg, 0, cursorY));
      cursorY += size.height + CARD_GAP;
      continue;
    }
    if (columns <= 1) {
      flushPair(model, undefined);
      continue;
    }
    const next = sequence[index + 1];
    if (next !== undefined && next.plugin !== "calendar") {
      flushPair(model, next);
      index += 1;
    } else {
      flushPair(model, undefined);
    }
  }

  const contentHeight = Math.max(cursorY - CARD_GAP, 0);
  const height = contentHeight + PROFILE_FOOTER_HEIGHT;
  const body = [
    `<rect x="0" y="0" width="${width}" height="${height}" fill="${palette.background}"/>`,
    ...placed,
    renderFooter(width, height, palette),
  ].join("\n");
  return svgDocument(width, height, "Obelisk profile", body);
}
