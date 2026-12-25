import type { CommunityCardModel } from "../../plugins/types.js";
import { CARD_PADDING, CARD_WIDTH, ROW_HEIGHT, cardHeight } from "../layout.js";
import { formatInteger, text } from "../svg.js";
import { paletteFor, type RenderTheme } from "../theme.js";
import { emptyBody, renderCardFrame } from "./chrome.js";

export function renderCommunityCard(
  model: CommunityCardModel,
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
      body: emptyBody(model.emptyMessage ?? "No community items selected", theme),
    });
  }

  const height = cardHeight(model.items.length * ROW_HEIGHT + 8);
  const rows = model.items
    .map((item, index) => {
      const y = 52 + index * ROW_HEIGHT;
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
          value: formatInteger(item.value),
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
