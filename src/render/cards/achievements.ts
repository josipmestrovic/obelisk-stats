import type { AchievementsCardModel } from "../../plugins/types.js";
import { namedIcon, type IconName } from "../icons.js";
import {
  CARD_PADDING,
  CARD_WIDTH,
  CONTENT_TOP,
  cardHeight,
} from "../layout.js";
import { formatInteger, rect, text } from "../svg.js";
import { paletteFor, type RenderTheme } from "../theme.js";
import { emptyBody, renderCardFrame } from "./chrome.js";

const BADGE_HEIGHT = 36;
const BADGE_GAP = 8;

const BADGE_ICONS: Record<string, IconName> = {
  commits: "commit",
  stars: "star",
  pull_requests: "pull-request",
  issues: "issue",
  followers: "people",
  streak: "flame",
  repositories: "repo",
  languages: "code",
};

export function renderAchievementsCard(
  model: AchievementsCardModel,
  themeName: RenderTheme,
  width = CARD_WIDTH,
  minHeight = 0,
): string {
  const theme = paletteFor(themeName);
  if (model.empty) {
    return renderCardFrame({
      width,
      height: cardHeight(28),
      title: model.title,
      theme,
      icon: "trophy",
      minHeight,
      body: emptyBody(
        model.emptyMessage ?? "No achievement items selected",
        theme,
      ),
    });
  }

  const columns = 2;
  const rows = Math.ceil(model.items.length / columns);
  const inner = width - CARD_PADDING * 2;
  const badgeWidth = (inner - BADGE_GAP) / columns;
  const height = cardHeight(rows * (BADGE_HEIGHT + BADGE_GAP) + 4);
  const parts = model.items.map((item, index) => {
    const column = index % columns;
    const row = Math.floor(index / columns);
    const x = CARD_PADDING + column * (badgeWidth + BADGE_GAP);
    const y = CONTENT_TOP + row * (BADGE_HEIGHT + BADGE_GAP);
    const rankKey = item.rank ?? "locked";
    const rankColor = theme.rank[rankKey];
    const icon = BADGE_ICONS[item.id] ?? "trophy";
    return [
      rect({
        x,
        y,
        width: badgeWidth,
        height: BADGE_HEIGHT,
        fill: theme.card,
        rx: 4,
        stroke: theme.border,
      }),
      text({
        x: x + 10,
        y: y + 23,
        value: item.rank ?? "–",
        fill: rankColor,
        size: 16,
        weight: "700",
      }),
      namedIcon(icon, x + 28, y + 10, theme.muted, 14),
      text({
        x: x + 46,
        y: y + 16,
        value: item.label,
        fill: theme.text,
        size: 11,
        weight: "600",
      }),
      text({
        x: x + 46,
        y: y + 30,
        value: item.locked ? "Locked" : formatInteger(item.value),
        fill: theme.muted,
        size: 11,
      }),
    ].join("\n");
  });

  return renderCardFrame({
    width,
    height,
    title: model.title,
    theme,
    icon: "trophy",
    minHeight,
    body: parts.join("\n"),
  });
}
