import type { CalendarCardModel } from "../../plugins/types.js";
import { CARD_PADDING, CONTENT_TOP, cardHeight } from "../layout.js";
import { formatCoord, polygon, rect, text } from "../svg.js";
import { paletteFor, shade, type RenderTheme } from "../theme.js";
import { renderCardFrame } from "./chrome.js";

const LEVEL_EXTRUSION = [3, 8, 14, 22, 32] as const;

function flatCalendar(
  model: CalendarCardModel,
  width: number,
  themeName: RenderTheme,
): { body: string; contentHeight: number } {
  const theme = paletteFor(themeName);
  const inner = width - CARD_PADDING * 2;
  let gap = 3;
  let cell = Math.floor((inner - gap * (model.weeks - 1)) / model.weeks);
  if (cell < 1) {
    gap = 1;
    cell = Math.max(1, Math.floor((inner - gap * (model.weeks - 1)) / model.weeks));
  }
  const parts: string[] = [];
  for (const item of model.cells) {
    const x = CARD_PADDING + item.weekIndex * (cell + gap);
    const y = CONTENT_TOP + item.dayIndex * (cell + gap);
    const fill = theme.calendar[item.level] ?? theme.calendar[0];
    parts.push(
      rect({
        x,
        y,
        width: cell,
        height: cell,
        fill,
        rx: 2,
      }),
    );
  }
  return {
    body: parts.join("\n"),
    contentHeight: 7 * (cell + gap) + 8,
  };
}

function isometricCalendar(
  model: CalendarCardModel,
  width: number,
  themeName: RenderTheme,
): { body: string; contentHeight: number } {
  const theme = paletteFor(themeName);
  const tileW = 11;
  const tileH = 5.5;
  const projected = model.cells.map((item) => {
    const x = (item.weekIndex - item.dayIndex) * tileW;
    const y = (item.weekIndex + item.dayIndex) * tileH;
    return { item, x, y };
  });
  const minX = Math.min(...projected.map((entry) => entry.x));
  const maxX = Math.max(...projected.map((entry) => entry.x));
  const minY = Math.min(...projected.map((entry) => entry.y));
  const maxY = Math.max(...projected.map((entry) => entry.y));
  const spanX = maxX - minX + tileW * 2;
  const spanY = maxY - minY + tileH * 2;
  const inner = width - CARD_PADDING * 2;
  const scale = inner / spanX;
  const maxDepth = (LEVEL_EXTRUSION[4] ?? 32) * scale;
  const originX = CARD_PADDING + (inner - spanX * scale) / 2 - minX * scale;
  const originY = CONTENT_TOP + 8 - minY * scale + maxDepth;
  const parts: string[] = [
    text({
      x: width - CARD_PADDING,
      y: 25,
      value: "last 12 months",
      fill: theme.muted,
      size: 11,
      anchor: "end",
    }),
  ];

  const ordered = [...projected].sort((left, right) => {
    const leftDepth = left.item.weekIndex + left.item.dayIndex;
    const rightDepth = right.item.weekIndex + right.item.dayIndex;
    if (leftDepth !== rightDepth) {
      return leftDepth - rightDepth;
    }
    return left.item.weekIndex - right.item.weekIndex;
  });

  for (const entry of ordered) {
    const cx = originX + entry.x * scale;
    const cy = originY + entry.y * scale;
    const hw = tileW * scale;
    const hh = tileH * scale;
    const depth = (LEVEL_EXTRUSION[entry.item.level] ?? LEVEL_EXTRUSION[0]) * scale;
    const fill = theme.calendar[entry.item.level] ?? theme.calendar[0];
    const topY = cy - depth;
    const top = [
      `${formatCoord(cx)},${formatCoord(topY - hh)}`,
      `${formatCoord(cx + hw)},${formatCoord(topY)}`,
      `${formatCoord(cx)},${formatCoord(topY + hh)}`,
      `${formatCoord(cx - hw)},${formatCoord(topY)}`,
    ].join(" ");
    const left = [
      `${formatCoord(cx - hw)},${formatCoord(topY)}`,
      `${formatCoord(cx)},${formatCoord(topY + hh)}`,
      `${formatCoord(cx)},${formatCoord(cy + hh)}`,
      `${formatCoord(cx - hw)},${formatCoord(cy)}`,
    ].join(" ");
    const right = [
      `${formatCoord(cx + hw)},${formatCoord(topY)}`,
      `${formatCoord(cx)},${formatCoord(topY + hh)}`,
      `${formatCoord(cx)},${formatCoord(cy + hh)}`,
      `${formatCoord(cx + hw)},${formatCoord(cy)}`,
    ].join(" ");
    parts.push(polygon({ points: left, fill: shade(fill, 0.58) }));
    parts.push(polygon({ points: right, fill: shade(fill, 0.78) }));
    parts.push(polygon({ points: top, fill }));
  }

  return {
    body: parts.join("\n"),
    contentHeight: spanY * scale + maxDepth + 20,
  };
}

export function renderCalendarCard(
  model: CalendarCardModel,
  themeName: RenderTheme,
  width: number,
  minHeight = 0,
): string {
  const theme = paletteFor(themeName);
  const drawn =
    model.style === "flat"
      ? flatCalendar(model, width, themeName)
      : isometricCalendar(model, width, themeName);
  return renderCardFrame({
    width,
    height: cardHeight(drawn.contentHeight),
    title: model.title,
    theme,
    icon: "calendar",
    minHeight,
    body: drawn.body,
  });
}
