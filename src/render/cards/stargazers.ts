import type { StargazersCardModel } from "../../plugins/types.js";
import { renderAreaSparkline } from "../chart.js";
import { namedIcon } from "../icons.js";
import {
  CARD_PADDING,
  CARD_WIDTH,
  CONTENT_TOP,
  cardHeight,
} from "../layout.js";
import { formatInteger, text } from "../svg.js";
import { paletteFor, type RenderTheme } from "../theme.js";
import { emptyBody, renderCardFrame } from "./chrome.js";

export function renderStargazersCard(
  model: StargazersCardModel,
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
      icon: "graph",
      minHeight,
      body: emptyBody(
        model.emptyMessage ?? "No stargazer items selected",
        theme,
      ),
    });
  }

  const sparkHeight = model.showSparkline ? 52 : 0;
  const totalHeight = model.showTotal ? 36 : 0;
  const height = cardHeight(totalHeight + sparkHeight + 8);
  const parts: string[] = [];

  if (model.showTotal) {
    parts.push(namedIcon("star", CARD_PADDING, CONTENT_TOP, theme.accent, 16));
    parts.push(
      text({
        x: CARD_PADDING + 24,
        y: CONTENT_TOP + 16,
        value: formatInteger(model.total),
        fill: theme.text,
        size: 22,
        weight: "700",
      }),
    );
    parts.push(
      text({
        x: CARD_PADDING + 24 + 13 * String(formatInteger(model.total)).length + 10,
        y: CONTENT_TOP + 16,
        value: "stars",
        fill: theme.muted,
        size: 12,
      }),
    );
  }

  if (model.showSparkline) {
    const top = model.showTotal ? CONTENT_TOP + 32 : CONTENT_TOP;
    parts.push(
      renderAreaSparkline({
        values: model.sparkline,
        x: CARD_PADDING,
        y: top,
        width: width - CARD_PADDING * 2,
        height: 40,
        gradientId: `obelisk-stargazers-fill-${themeName}`,
        theme,
      }),
    );
  }

  return renderCardFrame({
    width,
    height,
    title: model.title,
    theme,
    icon: "graph",
    minHeight,
    body: parts.join("\n"),
  });
}
