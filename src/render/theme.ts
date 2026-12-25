export type RenderTheme = "light" | "dark";

export interface ThemePalette {
  background: string;
  border: string;
  title: string;
  text: string;
  muted: string;
  accent: string;
  barTrack: string;
  barFill: string;
  card: string;
  calendar: [string, string, string, string, string];
  rank: Record<"S" | "A" | "B" | "C" | "locked", string>;
}

export const LIGHT_THEME: ThemePalette = {
  background: "#ffffff",
  border: "#d0d7de",
  title: "#24292f",
  text: "#24292f",
  muted: "#57606a",
  accent: "#0969da",
  barTrack: "#eaeef2",
  barFill: "#0969da",
  card: "#f6f8fa",
  calendar: ["#ebedf0", "#9be9a8", "#40c463", "#30a14e", "#216e39"],
  rank: {
    S: "#9a6700",
    A: "#0969da",
    B: "#1a7f37",
    C: "#57606a",
    locked: "#8c959f",
  },
};

export const DARK_THEME: ThemePalette = {
  background: "#0d1117",
  border: "#30363d",
  title: "#e6edf3",
  text: "#e6edf3",
  muted: "#8b949e",
  accent: "#2f81f7",
  barTrack: "#21262d",
  barFill: "#2f81f7",
  card: "#161b22",
  calendar: ["#161b22", "#0e4429", "#006d32", "#26a641", "#39d353"],
  rank: {
    S: "#d29922",
    A: "#2f81f7",
    B: "#3fb950",
    C: "#8b949e",
    locked: "#484f58",
  },
};

export function paletteFor(theme: RenderTheme): ThemePalette {
  return theme === "dark" ? DARK_THEME : LIGHT_THEME;
}

const LANGUAGE_COLORS: Record<string, string> = {
  TypeScript: "#3178c6",
  JavaScript: "#f1e05a",
  Python: "#3572a5",
  Go: "#00add8",
  Shell: "#89e051",
  HTML: "#e34c26",
  CSS: "#563d7c",
  Rust: "#dea584",
  Java: "#b07219",
  "JS / TS": "#3178c6",
};

export function languageColor(label: string): string {
  const known = LANGUAGE_COLORS[label];
  if (known !== undefined) {
    return known;
  }
  let hash = 0;
  for (let index = 0; index < label.length; index += 1) {
    hash = (hash * 33 + label.charCodeAt(index)) >>> 0;
  }
  const hue = hash % 360;
  return `hsl(${hue} 55% 45%)`;
}
