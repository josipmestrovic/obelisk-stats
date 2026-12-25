import type { LanguagesCardModel } from "../../plugins/types.js";
import {
  CARD_PADDING,
  CARD_WIDTH,
  CONTENT_TOP,
  cardHeight,
} from "../layout.js";
import { formatPercent, rect, text } from "../svg.js";
import { languageColor, paletteFor, type RenderTheme } from "../theme.js";
import { emptyBody, renderCardFrame } from "./chrome.js";

const ROW = 24;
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
  minHeight = 0,
): string {
  const theme = paletteFor(themeName);
  if (model.empty) {
    return renderCardFrame({
      width,
      height: cardHeight(28),
      title: model.title,
      theme,
      icon: "code",
      minHeight,
      body: emptyBody(model.emptyMessage ?? "No language items selected", theme),
    });
  }

  const height = cardHeight(model.items.length * ROW + 8);
  const percentGutter = model.showPercentages ? 52 : 0;
  const barStart = CARD_PADDING + 132;
  const barWidth = Math.max(
    24,
    width - CARD_PADDING - barStart - percentGutter,
  );
  const labelBudget = Math.max(
    8,
    Math.floor((barStart - CARD_PADDING - 18) / LABEL_CHAR_WIDTH),
  );
  const maxSize = Math.max(...model.items.map((item) => item.size), 1);
  const parts = model.items.map((item, index) => {
    const y = CONTENT_TOP + index * ROW;
    const fillWidth = Math.max(2, Math.round((item.size / maxSize) * barWidth));
    const lines = [
      rect({
        x: CARD_PADDING,
        y: y + 6,
        width: 8,
        height: 8,
        fill: languageColor(item.label),
        rx: 4,
      }),
      text({
        x: CARD_PADDING + 14,
        y: y + 14,
        value: truncate(item.label, labelBudget),
        fill: theme.text,
        size: 12,
      }),
      rect({
        x: barStart,
        y: y + 7,
        width: barWidth,
        height: 6,
        fill: theme.barTrack,
        rx: 3,
        className: "share-track",
      }),
      rect({
        x: barStart,
        y: y + 7,
        width: fillWidth,
        height: 6,
        fill: languageColor(item.label),
        rx: 3,
        className: "share-bar",
      }),
    ];
    if (model.showPercentages && item.percent !== undefined) {
      lines.push(
        text({
          x: width - CARD_PADDING,
          y: y + 14,
          value: formatPercent(item.percent),
          fill: theme.muted,
          size: 11,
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
    icon: "code",
    minHeight,
    body: parts.join("\n"),
  });
}
