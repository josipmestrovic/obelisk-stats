import { loadConfigFromUnknown } from "../../src/config/load.js";
import type { NormalizedConfig } from "../../src/config/types.js";
import { runDataPipeline } from "../../src/cli.js";
import { createLogger } from "../../src/privacy/log.js";
import type { PrivacySafeDataset } from "../../src/privacy/redact.js";
import { createFixtureTransport } from "../fixtures/transport.js";
import { BASE_CONFIG, writeTempConfig } from "./config.js";

export const FIXTURE_AS_OF = "2026-06-15T12:00:00.000Z";

export async function loadFixtureDataset(
  config: Record<string, unknown> = {},
): Promise<{ dataset: PrivacySafeDataset; config: NormalizedConfig }> {
  const raw = { ...BASE_CONFIG, ...config };
  const loaded = loadConfigFromUnknown(raw);
  const dataset = await runDataPipeline({
    configPath: writeTempConfig(raw),
    asOf: FIXTURE_AS_OF,
    transport: createFixtureTransport(),
    logger: createLogger({ write: () => undefined }),
  });
  return { dataset, config: loaded.config };
}
