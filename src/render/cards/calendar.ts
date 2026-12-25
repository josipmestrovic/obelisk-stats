import type { CalendarCardModel } from "../../plugins/types.js";
import { CARD_PADDING, cardHeight } from "../layout.js";
import { formatCoord, polygon, rect } from "../svg.js";
import { paletteFor, type RenderTheme } from "../theme.js";
import { renderCardFrame } from "./chrome.js";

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
    const y = 48 + item.dayIndex * (cell + gap);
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
  const tileW = 10;
  const tileH = 5;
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
  const originX = CARD_PADDING + (inner - spanX * scale) / 2 - minX * scale;
  const originY = 52 - minY * scale;
  const parts: string[] = [];

  const ordered = [...projected].sort((left, right) => {
    if (left.y !== right.y) {
      return left.y - right.y;
    }
    return left.x - right.x;
  });

  for (const entry of ordered) {
    const cx = originX + entry.x * scale;
    const cy = originY + entry.y * scale;
    const hw = tileW * scale;
    const hh = tileH * scale;
    const depth = (entry.item.level + 1) * 2 * scale;
    const fill = theme.calendar[entry.item.level] ?? theme.calendar[0];
    const top = [
      `${formatCoord(cx)},${formatCoord(cy - hh)}`,
      `${formatCoord(cx + hw)},${formatCoord(cy)}`,
      `${formatCoord(cx)},${formatCoord(cy + hh)}`,
      `${formatCoord(cx - hw)},${formatCoord(cy)}`,
    ].join(" ");
    const left = [
      `${formatCoord(cx - hw)},${formatCoord(cy)}`,
      `${formatCoord(cx)},${formatCoord(cy + hh)}`,
      `${formatCoord(cx)},${formatCoord(cy + hh + depth)}`,
      `${formatCoord(cx - hw)},${formatCoord(cy + depth)}`,
    ].join(" ");
    const right = [
      `${formatCoord(cx + hw)},${formatCoord(cy)}`,
      `${formatCoord(cx)},${formatCoord(cy + hh)}`,
      `${formatCoord(cx)},${formatCoord(cy + hh + depth)}`,
      `${formatCoord(cx + hw)},${formatCoord(cy + depth)}`,
    ].join(" ");
    parts.push(polygon({ points: left, fill: shade(fill, 0.75) }));
    parts.push(polygon({ points: right, fill: shade(fill, 0.6) }));
    parts.push(polygon({ points: top, fill }));
  }

  return {
    body: parts.join("\n"),
    contentHeight: spanY * scale + 28,
  };
}

function shade(hex: string, factor: number): string {
  const value = hex.startsWith("#") ? hex.slice(1) : hex;
  if (value.length !== 6) {
    return hex;
  }
  const red = Math.round(Number.parseInt(value.slice(0, 2), 16) * factor);
  const green = Math.round(Number.parseInt(value.slice(2, 4), 16) * factor);
  const blue = Math.round(Number.parseInt(value.slice(4, 6), 16) * factor);
  return `#${[red, green, blue]
    .map((channel) => channel.toString(16).padStart(2, "0"))
    .join("")}`;
}

export function renderCalendarCard(
  model: CalendarCardModel,
  themeName: RenderTheme,
  width: number,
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
    body: drawn.body,
  });
}
