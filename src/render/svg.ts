export function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

export function formatCoord(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  if (Object.is(rounded, -0) || rounded === 0) {
    return "0";
  }
  if (Number.isInteger(rounded)) {
    return String(rounded);
  }
  return rounded.toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
}

export function formatInteger(value: number): string {
  const truncated = Math.trunc(value);
  const sign = truncated < 0 ? "-" : "";
  const digits = String(Math.abs(truncated));
  return `${sign}${digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",")}`;
}

export function formatAverage(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  const sign = rounded < 0 ? "-" : "";
  const absolute = Math.abs(rounded);
  const whole = Math.trunc(absolute);
  const fraction = Math.round((absolute - whole) * 100);
  const wholeText = formatInteger(whole);
  const fractionText = String(fraction).padStart(2, "0");
  return `${sign}${wholeText}.${fractionText}`;
}

export function formatPercent(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  const whole = Math.trunc(rounded);
  const tenth = Math.round(Math.abs(rounded - whole) * 10);
  return `${formatInteger(whole)}.${tenth}%`;
}

export function svgDocument(
  width: number,
  height: number,
  label: string,
  body: string,
): string {
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.ceil(width)}" height="${Math.ceil(height)}" viewBox="0 0 ${Math.ceil(width)} ${Math.ceil(height)}" role="img" aria-label="${escapeXml(label)}">`,
    body,
    "</svg>",
    "",
  ].join("\n");
}

export function rect(options: {
  x: number;
  y: number;
  width: number;
  height: number;
  fill: string;
  rx?: number;
  stroke?: string;
  className?: string;
}): string {
  const radius = options.rx === undefined ? "" : ` rx="${formatCoord(options.rx)}"`;
  const stroke =
    options.stroke === undefined ? "" : ` stroke="${options.stroke}"`;
  const className =
    options.className === undefined ? "" : ` class="${options.className}"`;
  return `<rect x="${formatCoord(options.x)}" y="${formatCoord(options.y)}" width="${formatCoord(options.width)}" height="${formatCoord(options.height)}" fill="${options.fill}"${radius}${stroke}${className}/>`;
}

export function text(options: {
  x: number;
  y: number;
  value: string;
  fill: string;
  size?: number;
  weight?: string;
  anchor?: "start" | "middle" | "end";
  family?: string;
}): string {
  const size = options.size ?? 13;
  const weight = options.weight === undefined ? "" : ` font-weight="${options.weight}"`;
  const anchor =
    options.anchor === undefined ? "" : ` text-anchor="${options.anchor}"`;
  const family = options.family ?? "Segoe UI, Helvetica, Arial, sans-serif";
  return `<text x="${formatCoord(options.x)}" y="${formatCoord(options.y)}" fill="${options.fill}" font-size="${size}" font-family="${family}"${weight}${anchor}>${escapeXml(options.value)}</text>`;
}

export function path(options: {
  d: string;
  fill: string;
  transform?: string;
}): string {
  const transform =
    options.transform === undefined ? "" : ` transform="${options.transform}"`;
  return `<path d="${options.d}" fill="${options.fill}"${transform}/>`;
}

export function polyline(options: {
  points: string;
  stroke: string;
  fill?: string;
  width?: number;
}): string {
  const fill = options.fill ?? "none";
  const width = options.width ?? 2;
  return `<polyline points="${options.points}" fill="${fill}" stroke="${options.stroke}" stroke-width="${formatCoord(width)}" stroke-linejoin="round" stroke-linecap="round"/>`;
}

export function polygon(options: { points: string; fill: string }): string {
  return `<polygon points="${options.points}" fill="${options.fill}"/>`;
}

export function circle(options: {
  cx: number;
  cy: number;
  r: number;
  fill: string;
}): string {
  return `<circle cx="${formatCoord(options.cx)}" cy="${formatCoord(options.cy)}" r="${formatCoord(options.r)}" fill="${options.fill}"/>`;
}

export function linearGradient(options: {
  id: string;
  color: string;
  startOpacity: number;
  endOpacity: number;
}): string {
  return [
    `<linearGradient id="${options.id}" x1="0" y1="0" x2="0" y2="1">`,
    `<stop offset="0%" stop-color="${options.color}" stop-opacity="${formatCoord(options.startOpacity)}"/>`,
    `<stop offset="100%" stop-color="${options.color}" stop-opacity="${formatCoord(options.endOpacity)}"/>`,
    "</linearGradient>",
  ].join("");
}

