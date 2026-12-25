import type { Theme } from "../config/types.js";

export const SNIPPET_START = "<!-- OBELISK:START -->";
export const SNIPPET_END = "<!-- OBELISK:END -->";

export function snippetAssetPath(dir: string, fileName: string): string {
  const normalized = dir.replace(/\\/g, "/").replace(/^\.\//, "").replace(/\/+$/, "");
  if (normalized.length === 0 || normalized === ".") {
    return fileName;
  }
  return `${normalized}/${fileName}`;
}

export function rawGithubUrl(
  user: string,
  branch: string,
  fileName: string,
): string {
  return `https://raw.githubusercontent.com/${user}/${user}/${branch}/${fileName}`;
}

export function renderSnippet(options: {
  user: string;
  branch: string;
  theme: Theme;
  dir?: string;
}): string {
  const dir = options.dir ?? ".";
  const light = rawGithubUrl(
    options.user,
    options.branch,
    snippetAssetPath(dir, "profile.light.svg"),
  );
  const dark = rawGithubUrl(
    options.user,
    options.branch,
    snippetAssetPath(dir, "profile.dark.svg"),
  );
  const lines = [SNIPPET_START];
  if (options.theme === "both") {
    lines.push("<picture>");
    lines.push(
      `  <source media="(prefers-color-scheme: dark)" srcset="${dark}">`,
    );
    lines.push(`  <img alt="Profile stats" src="${light}">`);
    lines.push("</picture>");
  } else if (options.theme === "dark") {
    lines.push(`<img alt="Profile stats" src="${dark}">`);
  } else {
    lines.push(`<img alt="Profile stats" src="${light}">`);
  }
  lines.push(SNIPPET_END);
  lines.push("");
  return lines.join("\n");
}
