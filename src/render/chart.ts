import { formatCoord, formatInteger, linearGradient, text } from "./svg.js";
import type { ThemePalette } from "./theme.js";

export function renderAreaSparkline(options: {
  values: readonly number[];
  x: number;
  y: number;
  width: number;
  height: number;
  gradientId: string;
  theme: ThemePalette;
  endLabel?: boolean;
}): string {
  const source = options.values.length > 0 ? [...options.values] : [0];
  const plotted = source.length === 1 ? [source[0] ?? 0, source[0] ?? 0] : source;
  const max = Math.max(...plotted, 1);
  const step =
    plotted.length <= 1 ? 0 : options.width / Math.max(plotted.length - 1, 1);
  const points = plotted.map((value, index) => {
    const x = options.x + index * step;
    const y = options.y + options.height - (value / max) * options.height;
    return { x, y, value };
  });
  const first = points[0];
  const last = points[points.length - 1];
  if (first === undefined || last === undefined) {
    return "";
  }
  const line = points
    .map((point) => `${formatCoord(point.x)},${formatCoord(point.y)}`)
    .join(" ");
  const area = [
    `M${formatCoord(first.x)},${formatCoord(options.y + options.height)}`,
    ...points.map(
      (point) => `L${formatCoord(point.x)},${formatCoord(point.y)}`,
    ),
    `L${formatCoord(last.x)},${formatCoord(options.y + options.height)}`,
    "Z",
  ].join(" ");
  const parts = [
    `<defs>${linearGradient({
      id: options.gradientId,
      color: options.theme.accent,
      startOpacity: 0.28,
      endOpacity: 0,
    })}</defs>`,
    `<path d="${area}" fill="url(#${options.gradientId})"/>`,
    `<polyline points="${line}" fill="none" stroke="${options.theme.accent}" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"/>`,
    `<circle cx="${formatCoord(last.x)}" cy="${formatCoord(last.y)}" r="2.5" fill="${options.theme.accent}"/>`,
  ];
  if (options.endLabel === true) {
    parts.push(
      text({
        x: options.x + options.width + 8,
        y: last.y + 4,
        value: formatInteger(last.value),
        fill: options.theme.text,
        size: 11,
        weight: "600",
      }),
    );
  }
  return parts.join("\n");
}
