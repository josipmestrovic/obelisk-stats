import type { CommunityCardModel } from "../../plugins/types.js";
import type { IconName } from "../icons.js";
import {
  CARD_WIDTH,
  CONTENT_TOP,
  ROW_HEIGHT,
  cardHeight,
} from "../layout.js";
import { paletteFor, type RenderTheme } from "../theme.js";
import { emptyBody, renderCardFrame } from "./chrome.js";
import { formatRowInteger, renderMetricRow } from "./rows.js";

const ROW_ICONS: Record<CommunityCardModel["items"][number]["id"], IconName> = {
  followers: "people",
  following: "person",
  organizations: "organization",
};

export function renderCommunityCard(
  model: CommunityCardModel,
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
      icon: "people",
      minHeight,
      body: emptyBody(
        model.emptyMessage ?? "No community items selected",
        theme,
      ),
    });
  }

  const height = cardHeight(model.items.length * ROW_HEIGHT + 8);
  const rows = model.items
    .map((item, index) =>
      renderMetricRow({
        icon: ROW_ICONS[item.id],
        label: item.label,
        value: formatRowInteger(item.value),
        y: CONTENT_TOP + 12 + index * ROW_HEIGHT,
        width,
        theme,
      }),
    )
    .join("\n");

  return renderCardFrame({
    width,
    height,
    title: model.title,
    theme,
    icon: "people",
    minHeight,
    body: rows,
  });
}
