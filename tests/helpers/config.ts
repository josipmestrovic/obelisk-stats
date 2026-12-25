import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const BASE_CONFIG = {
  user: "fixture-user",
  timezone: "UTC",
  include_private: false,
};

export function writeTempConfig(config: unknown): string {
  const dir = mkdtempSync(join(tmpdir(), "obelisk-config-"));
  const path = join(dir, "obelisk.yml");
  writeFileSync(path, JSON.stringify(config), "utf8");
  return path;
}
