import type { NormalizedConfig, Theme } from "../config/types.js";
import { PLUGIN_IDS } from "../config/types.js";
import { buildAllPluginCards, buildPluginCard } from "../plugins/index.js";
import type { PluginCardModel } from "../plugins/types.js";
import type { PrivacySafeDataset } from "../privacy/redact.js";
import { renderPluginCard, renderProfileCard } from "./cards/profile.js";
import { CARD_WIDTH, profileWidth } from "./layout.js";
import { renderSnippet } from "./snippet.js";
import type { RenderTheme } from "./theme.js";

export { CARD_WIDTH, profileWidth } from "./layout.js";
export { FOOTER_TEXT } from "./footer.js";
export { renderSnippet, SNIPPET_END, SNIPPET_START } from "./snippet.js";
export { renderProfileCard, renderPluginCard, PROFILE_PLUGIN_ORDER } from "./cards/profile.js";
export type { RenderTheme } from "./theme.js";

export interface RenderedOutputs {
  files: Record<string, string>;
  snippet: string;
}

function themesFor(theme: Theme): RenderTheme[] {
  if (theme === "both") {
    return ["light", "dark"];
  }
  return [theme];
}

export function renderOutputs(
  dataset: PrivacySafeDataset,
  config: NormalizedConfig,
): RenderedOutputs {
  const models = buildAllPluginCards(dataset, config);
  const files: Record<string, string> = {};
  const layoutWidth = profileWidth(config.columns);

  for (const theme of themesFor(config.theme)) {
    for (const model of models) {
      const width = model.plugin === "calendar" ? layoutWidth : CARD_WIDTH;
      files[`${model.plugin}.${theme}.svg`] = renderPluginCard(
        model,
        theme,
        width,
      );
    }
    files[`profile.${theme}.svg`] = renderProfileCard(
      models,
      theme,
      config.columns,
    );
  }

  return {
    files,
    snippet: renderSnippet({
      user: config.user,
      branch: config.output.branch,
      theme: config.theme,
      dir: config.output.dir,
    }),
  };
}

export function renderPluginSvg(
  pluginId: (typeof PLUGIN_IDS)[number],
  dataset: PrivacySafeDataset,
  config: NormalizedConfig,
  theme: RenderTheme,
): string {
  const model: PluginCardModel = buildPluginCard(pluginId, dataset, config);
  const width =
    model.plugin === "calendar" ? profileWidth(config.columns) : CARD_WIDTH;
  return renderPluginCard(model, theme, width);
}
