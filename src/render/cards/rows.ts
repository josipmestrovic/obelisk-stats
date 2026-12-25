import { namedIcon, type IconName } from "../icons.js";
import { CARD_PADDING, ROW_ICON_SIZE } from "../layout.js";
import { formatInteger, text } from "../svg.js";
import type { ThemePalette } from "../theme.js";

export function renderMetricRow(options: {
  icon: IconName;
  label: string;
  value: string;
  y: number;
  width: number;
  theme: ThemePalette;
}): string {
  return [
    namedIcon(
      options.icon,
      CARD_PADDING,
      options.y - 12,
      options.theme.muted,
      ROW_ICON_SIZE,
    ),
    text({
      x: CARD_PADDING + ROW_ICON_SIZE + 8,
      y: options.y,
      value: options.label,
      fill: options.theme.muted,
      size: 12,
    }),
    text({
      x: options.width - CARD_PADDING,
      y: options.y,
      value: options.value,
      fill: options.theme.text,
      size: 13,
      weight: "600",
      anchor: "end",
    }),
  ].join("\n");
}

export function formatRowInteger(value: number): string {
  return formatInteger(value);
}
