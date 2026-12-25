import type { AchievementsCardModel } from "../../plugins/types.js";
import { CARD_PADDING, CARD_WIDTH, cardHeight } from "../layout.js";
import { formatInteger, rect, text } from "../svg.js";
import { paletteFor, type RenderTheme } from "../theme.js";
import { emptyBody, renderCardFrame } from "./chrome.js";

const BADGE_HEIGHT = 44;

export function renderAchievementsCard(
  model: AchievementsCardModel,
  themeName: RenderTheme,
  width = CARD_WIDTH,
): string {
  const theme = paletteFor(themeName);
  if (model.empty) {
    return renderCardFrame({
      width,
      height: cardHeight(28),
      title: model.title,
      theme,
      body: emptyBody(
        model.emptyMessage ?? "No achievement items selected",
        theme,
      ),
    });
  }

  const height = cardHeight(model.items.length * (BADGE_HEIGHT + 8) + 4);
  const parts = model.items.map((item, index) => {
    const y = 44 + index * (BADGE_HEIGHT + 8);
    const rankKey = item.rank ?? "locked";
    const rankColor = theme.rank[rankKey];
    return [
      rect({
        x: CARD_PADDING,
        y,
        width: width - CARD_PADDING * 2,
        height: BADGE_HEIGHT,
        fill: theme.card,
        rx: 6,
        stroke: theme.border,
      }),
      text({
        x: CARD_PADDING + 14,
        y: y + 27,
        value: item.rank ?? "–",
        fill: rankColor,
        size: 18,
        weight: "700",
      }),
      text({
        x: CARD_PADDING + 44,
        y: y + 20,
        value: item.label,
        fill: theme.text,
        weight: "600",
      }),
      text({
        x: CARD_PADDING + 44,
        y: y + 36,
        value: item.locked ? "Locked" : formatInteger(item.value),
        fill: theme.muted,
        size: 12,
      }),
    ].join("\n");
  });

  return renderCardFrame({
    width,
    height,
    title: model.title,
    theme,
    body: parts.join("\n"),
  });
}
