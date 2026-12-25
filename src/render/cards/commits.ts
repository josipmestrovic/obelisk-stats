import type { CommitsCardModel } from "../../plugins/types.js";
import {
  CARD_PADDING,
  CARD_WIDTH,
  CONTENT_TOP,
  cardHeight,
} from "../layout.js";
import { formatAverage, formatInteger, text } from "../svg.js";
import { paletteFor, type RenderTheme } from "../theme.js";
import { emptyBody, renderCardFrame } from "./chrome.js";

function metricValue(item: CommitsCardModel["items"][number]): string {
  return item.kind === "average"
    ? formatAverage(item.value)
    : formatInteger(item.value);
}

export function renderCommitsCard(
  model: CommitsCardModel,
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
      icon: "commit",
      minHeight,
      body: emptyBody(model.emptyMessage ?? "No commits items selected", theme),
    });
  }

  const count = Math.max(model.items.length, 1);
  const inner = width - CARD_PADDING * 2;
  const columnWidth = inner / count;
  const heroSize = count === 1 ? 24 : 22;
  const parts = model.items.map((item, index) => {
    const center = CARD_PADDING + columnWidth * index + columnWidth / 2;
    return [
      text({
        x: center,
        y: CONTENT_TOP + 22,
        value: metricValue(item),
        fill: theme.text,
        size: heroSize,
        weight: "700",
        anchor: "middle",
      }),
      text({
        x: center,
        y: CONTENT_TOP + 40,
        value: item.label,
        fill: theme.muted,
        size: 11,
        anchor: "middle",
      }),
    ].join("\n");
  });

  return renderCardFrame({
    width,
    height: cardHeight(52),
    title: model.title,
    theme,
    icon: "commit",
    minHeight,
    body: parts.join("\n"),
  });
}
