import { renderFooter } from "../footer.js";
import {
  CARD_PADDING,
  HEADER_HEIGHT,
} from "../layout.js";
import { rect, svgDocument, text } from "../svg.js";
import type { ThemePalette } from "../theme.js";

export function renderCardFrame(options: {
  width: number;
  height: number;
  title: string;
  theme: ThemePalette;
  body: string;
}): string {
  const frame = [
    rect({
      x: 0.5,
      y: 0.5,
      width: options.width - 1,
      height: options.height - 1,
      fill: options.theme.background,
      rx: 8,
      stroke: options.theme.border,
    }),
    text({
      x: CARD_PADDING,
      y: 24,
      value: options.title,
      fill: options.theme.title,
      size: 16,
      weight: "600",
    }),
    options.body,
    renderFooter(options.width, options.height, options.theme),
  ].join("\n");
  return svgDocument(options.width, options.height, options.title, frame);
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
    size: 13,
  });
}
