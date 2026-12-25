import { existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { compareText } from "../compare.js";
import { PLUGIN_IDS } from "../config/types.js";
import type { RenderedOutputs } from "../render/index.js";

export const SNIPPET_FILE = "snippet.md";

export interface WriteResult {
  files: string[];
  svgChanged: boolean;
}

export function generatedFileNames(rendered: RenderedOutputs): string[] {
  return [...Object.keys(rendered.files).sort(compareText), SNIPPET_FILE];
}

export function svgFileNames(files: readonly string[]): string[] {
  return files.filter((name) => name.endsWith(".svg"));
}

export function knownGeneratedFileNames(): string[] {
  const names: string[] = [];
  for (const theme of ["light", "dark"] as const) {
    for (const plugin of PLUGIN_IDS) {
      names.push(`${plugin}.${theme}.svg`);
    }
    names.push(`profile.${theme}.svg`);
  }
  names.push(SNIPPET_FILE);
  return names;
}

export function staleGeneratedFiles(
  outDir: string,
  keep: readonly string[],
): string[] {
  const kept = new Set(keep);
  return knownGeneratedFileNames().filter(
    (name) => !kept.has(name) && existsSync(join(outDir, name)),
  );
}

export function svgBytesChanged(
  outDir: string,
  renderedFiles: Record<string, string>,
): boolean {
  for (const [name, content] of Object.entries(renderedFiles)) {
    if (!name.endsWith(".svg")) {
      continue;
    }
    const path = join(outDir, name);
    if (!existsSync(path)) {
      return true;
    }
    const existing = readFileSync(path);
    if (!existing.equals(Buffer.from(content, "utf8"))) {
      return true;
    }
  }
  const keep = [
    ...Object.keys(renderedFiles),
    SNIPPET_FILE,
  ];
  return staleGeneratedFiles(outDir, keep).some((name) => name.endsWith(".svg"));
}

export function removeStaleGeneratedFiles(
  outDir: string,
  keep: readonly string[],
): string[] {
  const stale = staleGeneratedFiles(outDir, keep);
  for (const name of stale) {
    unlinkSync(join(outDir, name));
  }
  return stale;
}

export function writeOutputs(outDir: string, rendered: RenderedOutputs): WriteResult {
  mkdirSync(outDir, { recursive: true });
  const files = generatedFileNames(rendered);
  const svgChanged =
    svgBytesChanged(outDir, rendered.files) ||
    staleGeneratedFiles(outDir, files).length > 0;
  const names = Object.keys(rendered.files).sort(compareText);
  for (const name of names) {
    const content = rendered.files[name];
    if (content === undefined) {
      continue;
    }
    writeFileSync(join(outDir, name), content, "utf8");
  }
  writeFileSync(join(outDir, SNIPPET_FILE), rendered.snippet, "utf8");
  removeStaleGeneratedFiles(outDir, files);
  return {
    files,
    svgChanged,
  };
}

export function readGeneratedSvgMap(
  outDir: string,
  fileNames: readonly string[],
): Record<string, string> {
  const files: Record<string, string> = {};
  for (const name of fileNames) {
    if (!name.endsWith(".svg")) {
      continue;
    }
    files[name] = readFileSync(join(outDir, name), "utf8");
  }
  return files;
}
