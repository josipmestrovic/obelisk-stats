import { existsSync, lstatSync, realpathSync } from "node:fs";
import { basename, dirname, isAbsolute, join, relative, resolve } from "node:path";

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

function relativeIfInside(root: string, candidate: string): string | undefined {
  const rel = relative(root, candidate);
  if (isInside(root, candidate)) {
    return rel;
  }
  return undefined;
}

export function relativePathInsideWorkspace(
  workspace: string,
  target: string,
): string {
  const spelledRoot = resolve(workspace);
  const realRoot = realpathSync(spelledRoot);
  const resolvedTarget = resolve(target);

  const spelledRelative = relativeIfInside(spelledRoot, resolvedTarget);
  if (spelledRelative !== undefined) {
    return spelledRelative;
  }
  const realRelative = relativeIfInside(realRoot, resolvedTarget);
  if (realRelative !== undefined) {
    return realRelative;
  }

  let current = resolvedTarget;
  const suffix: string[] = [];
  while (true) {
    const parent = dirname(current);
    if (parent === current) {
      break;
    }
    suffix.unshift(basename(current));
    if (existsSync(parent)) {
      const realParent = realpathSync(parent);
      if (realParent === realRoot || isInside(realRoot, realParent)) {
        const parentRelative = relative(realRoot, realParent);
        return parentRelative.length === 0
          ? suffix.join("/")
          : [parentRelative, ...suffix].join("/");
      }
    }
    current = parent;
  }

  throw new Error("Output directory must stay inside the workspace");
}

export function resolveWorkspaceOutputDir(
  workspace: string,
  dir: string,
  options?: { rejectSymlinks?: boolean },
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
  if (options?.rejectSymlinks !== false) {
    assertNoSymlinkComponents(workspaceRoot, resolved);
  }
  return resolved;
}

function assertNoSymlinkComponents(workspaceRoot: string, resolved: string): void {
  const rel = relative(workspaceRoot, resolved);
  if (rel.length === 0) {
    return;
  }
  let current = workspaceRoot;
  for (const part of rel.split(/[\\/]/)) {
    if (part.length === 0 || part === ".") {
      continue;
    }
    current = join(current, part);
    try {
      if (lstatSync(current).isSymbolicLink()) {
        throw new Error("Output directory must not contain symbolic links");
      }
    } catch (error) {
      if (
        error instanceof Error &&
        error.message === "Output directory must not contain symbolic links"
      ) {
        throw error;
      }
      return;
    }
  }
}
