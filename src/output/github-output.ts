import { appendFileSync } from "node:fs";

export interface ActionOutputs {
  changed: string;
  files: string;
  excluded_public_repos: string;
  excluded_private_repos: string;
  filtered_items: string;
}

export function formatActionOutputs(values: {
  changed: boolean;
  files: readonly string[];
  excludedPublicRepos: number;
  excludedPrivateRepos: number;
  filteredItems: readonly string[];
}): ActionOutputs {
  return {
    changed: values.changed ? "true" : "false",
    files: values.files.join(","),
    excluded_public_repos: String(values.excludedPublicRepos),
    excluded_private_repos: String(values.excludedPrivateRepos),
    filtered_items: values.filteredItems.join(","),
  };
}

export function writeGitHubOutputs(
  outputs: ActionOutputs,
  env: NodeJS.ProcessEnv = process.env,
): void {
  const path = env.GITHUB_OUTPUT;
  if (path === undefined || path.length === 0) {
    return;
  }
  const lines = [
    `changed=${outputs.changed}`,
    `files=${outputs.files}`,
    `excluded_public_repos=${outputs.excluded_public_repos}`,
    `excluded_private_repos=${outputs.excluded_private_repos}`,
    `filtered_items=${outputs.filtered_items}`,
  ];
  appendFileSync(path, `${lines.join("\n")}\n`, "utf8");
}
