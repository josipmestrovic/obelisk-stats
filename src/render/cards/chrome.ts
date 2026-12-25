import { namedIcon, type IconName } from "../icons.js";
import {
  CARD_PADDING,
  CARD_RADIUS,
  HEADER_HEIGHT,
  TITLE_ICON_SIZE,
  stretchedHeight,
} from "../layout.js";
import { rect, svgDocument, text } from "../svg.js";
import type { ThemePalette } from "../theme.js";

export function renderCardFrame(options: {
  width: number;
  height: number;
  title: string;
  theme: ThemePalette;
  body: string;
  icon: IconName;
  minHeight?: number;
}): string {
  const height = stretchedHeight(options.height, options.minHeight ?? 0);
  const frame = [
    rect({
      x: 0.5,
      y: 0.5,
      width: options.width - 1,
      height: height - 1,
      fill: options.theme.background,
      rx: CARD_RADIUS,
      stroke: options.theme.border,
    }),
    namedIcon(
      options.icon,
      CARD_PADDING,
      12,
      options.theme.muted,
      TITLE_ICON_SIZE,
    ),
    text({
      x: CARD_PADDING + TITLE_ICON_SIZE + 8,
      y: 25,
      value: options.title,
      fill: options.theme.title,
      size: 14,
      weight: "600",
    }),
    options.body,
  ].join("\n");
  return svgDocument(options.width, height, options.title, frame);
}

export function emptyBody(
  message: string,
  theme: ThemePalette,
): string {
  return text({
    x: CARD_PADDING,
    y: HEADER_HEIGHT + 18,
    value: message,
    fill: theme.muted,
    size: 12,
  });
}
