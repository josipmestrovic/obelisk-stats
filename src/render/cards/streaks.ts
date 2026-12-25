import type { StreaksCardModel } from "../../plugins/types.js";
import { renderAreaSparkline } from "../chart.js";
import {
  CARD_PADDING,
  CARD_WIDTH,
  CONTENT_TOP,
  cardHeight,
} from "../layout.js";
import { formatInteger, rect, text } from "../svg.js";
import { paletteFor, type RenderTheme } from "../theme.js";
import { emptyBody, renderCardFrame } from "./chrome.js";

function dayLabel(value: number): string {
  return `${formatInteger(value)} ${value === 1 ? "day" : "days"}`;
}

export function renderStreaksCard(
  model: StreaksCardModel,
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
      icon: "flame",
      minHeight,
      body: emptyBody(model.emptyMessage ?? "No streak items selected", theme),
    });
  }

  const showCurrent = model.items.some((item) => item.id === "current_streak");
  const showLongest = model.items.some((item) => item.id === "longest_streak");
  const showActive = model.items.some((item) => item.id === "active_days");
  const heroes = [
    showCurrent
      ? {
          value: dayLabel(model.currentStreak),
          caption: "current streak",
          fill: theme.accent,
        }
      : null,
    showLongest
      ? {
          value: dayLabel(model.longestStreak),
          caption: "longest streak",
          fill: theme.text,
        }
      : null,
  ].filter((hero) => hero !== null);

  const parts: string[] = [];
  const inner = width - CARD_PADDING * 2;
  if (heroes.length === 1) {
    const hero = heroes[0];
    if (hero !== undefined) {
      parts.push(
        text({
          x: width / 2,
          y: CONTENT_TOP + 22,
          value: hero.value,
          fill: hero.fill,
          size: 24,
          weight: "700",
          anchor: "middle",
        }),
      );
      parts.push(
        text({
          x: width / 2,
          y: CONTENT_TOP + 40,
          value: hero.caption,
          fill: theme.muted,
          size: 11,
          anchor: "middle",
        }),
      );
    }
  } else {
    heroes.forEach((hero, index) => {
      const center =
        CARD_PADDING + (inner / heroes.length) * index + inner / heroes.length / 2;
      parts.push(
        text({
          x: center,
          y: CONTENT_TOP + 22,
          value: hero.value,
          fill: hero.fill,
          size: 24,
          weight: "700",
          anchor: "middle",
        }),
      );
      parts.push(
        text({
          x: center,
          y: CONTENT_TOP + 40,
          value: hero.caption,
          fill: theme.muted,
          size: 11,
          anchor: "middle",
        }),
      );
    });
  }

  let cursor = CONTENT_TOP + 52;
  if (heroes.length === 0 && showActive) {
    parts.push(
      text({
        x: width / 2,
        y: CONTENT_TOP + 22,
        value: `${formatInteger(model.activeDays)} days`,
        fill: theme.text,
        size: 24,
        weight: "700",
        anchor: "middle",
      }),
    );
    parts.push(
      text({
        x: width / 2,
        y: CONTENT_TOP + 40,
        value: "active days",
        fill: theme.muted,
        size: 11,
        anchor: "middle",
      }),
    );
  } else if (showActive) {
    parts.push(
      text({
        x: width / 2,
        y: cursor,
        value: `${formatInteger(model.activeDays)} active days`,
        fill: theme.muted,
        size: 11,
        anchor: "middle",
      }),
    );
    cursor += 16;
  }

  const captionY = cursor + 12;
  parts.push(
    text({
      x: width / 2,
      y: captionY,
      value: "contributions / week",
      fill: theme.muted,
      size: 11,
      anchor: "middle",
    }),
  );
  const dividerY = captionY + 8;
  parts.push(
    rect({
      x: CARD_PADDING,
      y: dividerY,
      width: inner,
      height: 1,
      fill: theme.border,
    }),
  );

  const chartTop = dividerY + 10;
  const chartHeight = 40;
  parts.push(
    renderAreaSparkline({
      values: model.weekly,
      x: CARD_PADDING,
      y: chartTop,
      width: inner - 36,
      height: chartHeight,
      gradientId: `obelisk-streaks-fill-${themeName}`,
      theme,
      endLabel: true,
    }),
  );

  const contentHeight = chartTop + chartHeight + 8 - CONTENT_TOP + 12;
  return renderCardFrame({
    width,
    height: cardHeight(contentHeight),
    title: model.title,
    theme,
    icon: "flame",
    minHeight,
    body: parts.join("\n"),
  });
}
