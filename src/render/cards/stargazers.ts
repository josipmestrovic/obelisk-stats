import type { StargazersCardModel } from "../../plugins/types.js";
import { STAR_ICON_PATH, iconMarkup } from "../icons.js";
import { CARD_PADDING, CARD_WIDTH, cardHeight } from "../layout.js";
import { formatCoord, formatInteger, polyline, text } from "../svg.js";
import { paletteFor, type RenderTheme } from "../theme.js";
import { emptyBody, renderCardFrame } from "./chrome.js";

export function renderStargazersCard(
  model: StargazersCardModel,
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
        model.emptyMessage ?? "No stargazer items selected",
        theme,
      ),
    });
  }

  const sparkHeight = model.showSparkline ? 56 : 0;
  const totalHeight = model.showTotal ? 36 : 0;
  const height = cardHeight(totalHeight + sparkHeight + 8);
  const parts: string[] = [];

  if (model.showTotal) {
    parts.push(iconMarkup(STAR_ICON_PATH, CARD_PADDING, 44, theme.accent, 1));
    parts.push(
      text({
        x: CARD_PADDING + 24,
        y: 58,
        value: formatInteger(model.total),
        fill: theme.text,
        size: 20,
        weight: "700",
      }),
    );
    parts.push(
      text({
        x: CARD_PADDING + 24 + 12 * String(model.total).length + 16,
        y: 58,
        value: "stars",
        fill: theme.muted,
      }),
    );
  }

  if (model.showSparkline) {
    const top = model.showTotal ? 78 : 48;
    const chartWidth = width - CARD_PADDING * 2;
    const chartHeight = 44;
    const values = model.sparkline.length > 0 ? model.sparkline : [0];
    const max = Math.max(...values, 1);
    const plotted =
      values.length === 1 ? [values[0] ?? 0, values[0] ?? 0] : values;
    const plottedStep =
      plotted.length === 1 ? 0 : chartWidth / Math.max(plotted.length - 1, 1);
    const points = plotted
      .map((value, index) => {
        const x = CARD_PADDING + index * plottedStep;
        const y = top + chartHeight - (value / max) * chartHeight;
        return `${formatCoord(x)},${formatCoord(y)}`;
      })
      .join(" ");
    parts.push(
      polyline({
        points,
        stroke: theme.accent,
        width: 2,
      }),
    );
  }

  return renderCardFrame({
    width,
    height,
    title: model.title,
    theme,
    body: parts.join("\n"),
  });
}
