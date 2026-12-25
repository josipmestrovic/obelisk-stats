import { isAbsolute, relative, resolve } from "node:path";

export function resolveWorkspaceOutputDir(
  workspace: string,
  dir: string,
): string {
  if (dir.length === 0) {
    throw new Error("Output directory must stay inside the workspace");
  }
  if (isAbsolute(dir)) {
    throw new Error("Output directory must stay inside the workspace");
  }
  const parts = dir.split(/[\\/]/);
  if (parts.includes("..")) {
    throw new Error("Output directory must stay inside the workspace");
  }
  const workspaceRoot = resolve(workspace);
  const resolved = resolve(workspaceRoot, dir);
  const rel = relative(workspaceRoot, resolved);
  if (rel.startsWith("..") || isAbsolute(rel)) {
    throw new Error("Output directory must stay inside the workspace");
  }
  return resolved;
}
