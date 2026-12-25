import { existsSync, realpathSync } from "node:fs";
import { dirname, isAbsolute, relative, resolve } from "node:path";

function isInside(root: string, candidate: string): boolean {
  const rel = relative(root, candidate);
  return rel === "" || (!rel.startsWith("..") && !isAbsolute(rel));
}

function nearestExisting(path: string): string {
  let current = path;
  while (!existsSync(current)) {
    const parent = dirname(current);
    if (parent === current) {
      return current;
    }
    current = parent;
  }
  return current;
}

export function canonicalizePath(path: string): string {
  const resolved = resolve(path);
  const existing = nearestExisting(resolved);
  const realExisting = realpathSync(existing);
  if (existing === resolved) {
    return realExisting;
  }
  return resolve(realExisting, relative(existing, resolved));
}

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

  const workspaceRoot = realpathSync(resolve(workspace));
  const resolved = resolve(workspaceRoot, dir);
  if (!isInside(workspaceRoot, resolved)) {
    throw new Error("Output directory must stay inside the workspace");
  }

  const existing = nearestExisting(resolved);
  const realExisting = realpathSync(existing);
  if (!isInside(workspaceRoot, realExisting)) {
    throw new Error("Output directory must stay inside the workspace");
  }
  if (existsSync(resolved)) {
    const realResolved = realpathSync(resolved);
    if (!isInside(workspaceRoot, realResolved)) {
      throw new Error("Output directory must stay inside the workspace");
    }
  }
  return resolved;
}
