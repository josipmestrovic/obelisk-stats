import type { LanguagesCardModel } from "../../plugins/types.js";
import { CARD_PADDING, CARD_WIDTH, cardHeight } from "../layout.js";
import { formatPercent, rect, text } from "../svg.js";
import { languageColor, paletteFor, type RenderTheme } from "../theme.js";
import { emptyBody, renderCardFrame } from "./chrome.js";

const ROW = 28;
const LABEL_CHAR_WIDTH = 7;

function truncate(value: string, max: number): string {
  if (value.length <= max) {
    return value;
  }
  return `${value.slice(0, Math.max(1, max - 1))}…`;
}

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
  const barStart = CARD_PADDING + 140;
  const barWidth = width - CARD_PADDING * 2 - 150 - percentGutter;
  const labelBudget = model.showPercentages
    ? Math.max(8, Math.floor((barStart - CARD_PADDING - 8) / LABEL_CHAR_WIDTH))
    : Math.max(8, Math.floor((width - CARD_PADDING * 2) / LABEL_CHAR_WIDTH));
  const parts = model.items.map((item, index) => {
    const y = 48 + index * ROW;
    const rankLabel = truncate(`${item.rank}. ${item.label}`, labelBudget);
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
