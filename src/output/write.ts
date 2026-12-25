import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { compareText } from "../compare.js";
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
  return false;
}

export function writeOutputs(outDir: string, rendered: RenderedOutputs): WriteResult {
  mkdirSync(outDir, { recursive: true });
  const svgChanged = svgBytesChanged(outDir, rendered.files);
  const names = Object.keys(rendered.files).sort(compareText);
  for (const name of names) {
    const content = rendered.files[name];
    if (content === undefined) {
      continue;
    }
    writeFileSync(join(outDir, name), content, "utf8");
  }
  writeFileSync(join(outDir, SNIPPET_FILE), rendered.snippet, "utf8");
  return {
    files: generatedFileNames(rendered),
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
