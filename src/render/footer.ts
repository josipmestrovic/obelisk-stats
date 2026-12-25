import type { ThemePalette } from "./theme.js";
import { text } from "./svg.js";

export const FOOTER_TEXT = "made with Obelisk";

export function renderFooter(
  width: number,
  height: number,
  theme: ThemePalette,
): string {
  return text({
    x: width / 2,
    y: height - 10,
    value: FOOTER_TEXT,
    fill: theme.muted,
    size: 11,
    anchor: "middle",
  });
}
