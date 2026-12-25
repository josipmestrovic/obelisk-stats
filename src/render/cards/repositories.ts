import type { RepositoriesCardModel } from "../../plugins/types.js";
import { STAR_ICON_PATH, iconMarkup } from "../icons.js";
import { CARD_PADDING, CARD_WIDTH, ROW_HEIGHT, cardHeight } from "../layout.js";
import { formatInteger, rect, text } from "../svg.js";
import { languageColor, paletteFor, type RenderTheme } from "../theme.js";
import { emptyBody, renderCardFrame } from "./chrome.js";

const REPO_CARD_HEIGHT = 78;

function truncate(value: string, max: number): string {
  if (value.length <= max) {
    return value;
  }
  return `${value.slice(0, max - 1)}…`;
}

export function renderRepositoriesCard(
  model: RepositoriesCardModel,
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
        model.emptyMessage ?? "No repository items selected",
        theme,
      ),
    });
  }

  const summaryHeight = model.items.length * ROW_HEIGHT;
  const cardsHeight =
    model.cards.length === 0 ? 0 : model.cards.length * (REPO_CARD_HEIGHT + 8);
  const height = cardHeight(summaryHeight + cardsHeight + 8);
  const parts: string[] = [];

  model.items.forEach((item, index) => {
    const y = 52 + index * ROW_HEIGHT;
    parts.push(
      text({
        x: CARD_PADDING,
        y,
        value: item.label,
        fill: theme.muted,
      }),
    );
    parts.push(
      text({
        x: width - CARD_PADDING,
        y,
        value: formatInteger(item.value),
        fill: theme.text,
        weight: "600",
        anchor: "end",
      }),
    );
  });

  const cardsTop = 44 + summaryHeight + (model.items.length > 0 ? 8 : 0);
  model.cards.forEach((card, index) => {
    const y = cardsTop + index * (REPO_CARD_HEIGHT + 8);
    parts.push(
      rect({
        x: CARD_PADDING,
        y,
        width: width - CARD_PADDING * 2,
        height: REPO_CARD_HEIGHT,
        fill: theme.card,
        rx: 6,
        stroke: theme.border,
      }),
    );
    parts.push(
      text({
        x: CARD_PADDING + 12,
        y: y + 22,
        value: card.nameWithOwner,
        fill: theme.accent,
        weight: "600",
      }),
    );
    parts.push(
      text({
        x: CARD_PADDING + 12,
        y: y + 42,
        value: truncate(card.description ?? "No description", 62),
        fill: theme.muted,
        size: 12,
      }),
    );
    if (card.language !== null) {
      parts.push(
        rect({
          x: CARD_PADDING + 12,
          y: y + 54,
          width: 10,
          height: 10,
          fill: languageColor(card.language),
          rx: 5,
        }),
      );
      parts.push(
        text({
          x: CARD_PADDING + 28,
          y: y + 63,
          value: card.language,
          fill: theme.muted,
          size: 12,
        }),
      );
    }
    parts.push(iconMarkup(STAR_ICON_PATH, width - CARD_PADDING - 92, y + 50, theme.muted, 0.75));
    parts.push(
      text({
        x: width - CARD_PADDING - 76,
        y: y + 63,
        value: formatInteger(card.stars),
        fill: theme.muted,
        size: 12,
      }),
    );
    parts.push(
      text({
        x: width - CARD_PADDING - 12,
        y: y + 63,
        value: `${formatInteger(card.forks)} forks`,
        fill: theme.muted,
        size: 12,
        anchor: "end",
      }),
    );
  });

  return renderCardFrame({
    width,
    height,
    title: model.title,
    theme,
    body: parts.join("\n"),
  });
}
