import type { RepositoriesCardModel } from "../../plugins/types.js";
import { namedIcon, STAR_ICON_PATH, iconMarkup, type IconName } from "../icons.js";
import {
  CARD_PADDING,
  CARD_WIDTH,
  CONTENT_TOP,
  ROW_HEIGHT,
  cardHeight,
} from "../layout.js";
import { formatInteger, rect, text } from "../svg.js";
import { languageColor, paletteFor, type RenderTheme } from "../theme.js";
import { emptyBody, renderCardFrame } from "./chrome.js";
import { formatRowInteger, renderMetricRow } from "./rows.js";

const REPO_CARD_HEIGHT = 78;

const ROW_ICONS: Record<RepositoriesCardModel["items"][number]["id"], IconName> =
  {
    owned_public: "repo",
    stars: "star",
    forks: "fork",
  };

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
  minHeight = 0,
): string {
  const theme = paletteFor(themeName);
  if (model.empty) {
    return renderCardFrame({
      width,
      height: cardHeight(28),
      title: model.title,
      theme,
      icon: "repo",
      minHeight,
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
    parts.push(
      renderMetricRow({
        icon: ROW_ICONS[item.id],
        label: item.label,
        value: formatRowInteger(item.value),
        y: CONTENT_TOP + 12 + index * ROW_HEIGHT,
        width,
        theme,
      }),
    );
  });

  const cardsTop =
    CONTENT_TOP + summaryHeight + (model.items.length > 0 ? 8 : 0);
  model.cards.forEach((card, index) => {
    const y = cardsTop + index * (REPO_CARD_HEIGHT + 8);
    parts.push(
      rect({
        x: CARD_PADDING,
        y,
        width: width - CARD_PADDING * 2,
        height: REPO_CARD_HEIGHT,
        fill: theme.card,
        rx: 4,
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
    const forksLabel = `${formatInteger(card.forks)} forks`;
    const starsLabel = formatInteger(card.stars);
    const forksRight = width - CARD_PADDING - 12;
    const forksWidth = forksLabel.length * 7;
    const starsWidth = starsLabel.length * 7;
    const starsRight = forksRight - forksWidth - 18;
    const starsLeft = starsRight - starsWidth;
    parts.push(
      iconMarkup(STAR_ICON_PATH, starsLeft - 16, y + 50, theme.muted, 0.75),
    );
    parts.push(
      text({
        x: starsRight,
        y: y + 63,
        value: starsLabel,
        fill: theme.muted,
        size: 12,
        anchor: "end",
      }),
    );
    parts.push(namedIcon("fork", forksRight - forksWidth - 16, y + 50, theme.muted, 12));
    parts.push(
      text({
        x: forksRight,
        y: y + 63,
        value: forksLabel,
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
    icon: "repo",
    minHeight,
    body: parts.join("\n"),
  });
}
