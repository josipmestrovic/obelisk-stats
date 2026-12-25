import type { CommitsCardModel } from "../../plugins/types.js";
import { CARD_PADDING, CARD_WIDTH, ROW_HEIGHT, cardHeight } from "../layout.js";
import { formatAverage, formatInteger, text } from "../svg.js";
import { paletteFor, type RenderTheme } from "../theme.js";
import { emptyBody, renderCardFrame } from "./chrome.js";

export function renderCommitsCard(
  model: CommitsCardModel,
  themeName: RenderTheme,
  width = CARD_WIDTH,
): string {
  const theme = paletteFor(themeName);
  if (model.empty) {
    const height = cardHeight(28);
    return renderCardFrame({
      width,
      height,
      title: model.title,
      theme,
      body: emptyBody(model.emptyMessage ?? "No commits items selected", theme),
    });
  }

  const height = cardHeight(model.items.length * ROW_HEIGHT + 8);
  const rows = model.items
    .map((item, index) => {
      const y = HEADER_HEIGHT_Y(index);
      const value =
        item.kind === "average"
          ? formatAverage(item.value)
          : formatInteger(item.value);
      return [
        text({
          x: CARD_PADDING,
          y,
          value: item.label,
          fill: theme.muted,
        }),
        text({
          x: width - CARD_PADDING,
          y,
          value,
          fill: theme.text,
          weight: "600",
          anchor: "end",
        }),
      ].join("\n");
    })
    .join("\n");

  return renderCardFrame({
    width,
    height,
    title: model.title,
    theme,
    body: rows,
  });
}

function HEADER_HEIGHT_Y(index: number): number {
  return 52 + index * ROW_HEIGHT;
}
