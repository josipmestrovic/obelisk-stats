import type { LanguagesCardModel } from "../../plugins/types.js";
import { CARD_PADDING, CARD_WIDTH, cardHeight } from "../layout.js";
import { formatPercent, rect, text } from "../svg.js";
import { languageColor, paletteFor, type RenderTheme } from "../theme.js";
import { emptyBody, renderCardFrame } from "./chrome.js";

const ROW = 28;

export function renderLanguagesCard(
  model: LanguagesCardModel,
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
      body: emptyBody(model.emptyMessage ?? "No language items selected", theme),
    });
  }

  const height = cardHeight(model.items.length * ROW + 8);
  const percentGutter = model.showPercentages ? 56 : 0;
  const barWidth = width - CARD_PADDING * 2 - 150 - percentGutter;
  const parts = model.items.map((item, index) => {
    const y = 48 + index * ROW;
    const rankLabel = `${item.rank}. ${item.label}`;
    const lines = [
      text({
        x: CARD_PADDING,
        y: y + 12,
        value: rankLabel,
        fill: theme.text,
      }),
    ];
    if (model.showPercentages && item.percent !== undefined) {
      const fillWidth = Math.max(2, Math.round((item.percent / 100) * barWidth));
      lines.push(
        rect({
          x: CARD_PADDING + 140,
          y: y + 4,
          width: barWidth,
          height: 10,
          fill: theme.barTrack,
          rx: 5,
          className: "share-track",
        }),
      );
      lines.push(
        rect({
          x: CARD_PADDING + 140,
          y: y + 4,
          width: fillWidth,
          height: 10,
          fill: languageColor(item.label),
          rx: 5,
          className: "share-bar",
        }),
      );
      lines.push(
        text({
          x: width - CARD_PADDING,
          y: y + 12,
          value: formatPercent(item.percent),
          fill: theme.muted,
          size: 12,
          anchor: "end",
        }),
      );
    }
    return lines.join("\n");
  });

  return renderCardFrame({
    width,
    height,
    title: model.title,
    theme,
    body: parts.join("\n"),
  });
}
