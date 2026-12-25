import type { NormalizedConfig } from "../config/types.js";
import type { PrivacySafeDataset } from "../privacy/redact.js";
import { filterItems } from "./filter-items.js";
import {
  EMPTY_MESSAGES,
  type CommunityCardModel,
  type CommunityItem,
} from "./types.js";

export const COMMUNITY_ITEM_IDS = [
  "followers",
  "following",
  "organizations",
] as const;

const LABELS: Record<(typeof COMMUNITY_ITEM_IDS)[number], string> = {
  followers: "Followers",
  following: "Following",
  organizations: "Organizations",
};

export function buildCommunityCard(
  dataset: PrivacySafeDataset,
  config: NormalizedConfig,
): CommunityCardModel {
  const selected = filterItems(
    COMMUNITY_ITEM_IDS,
    config.plugins.community.include,
    config.plugins.community.exclude,
  );
  if (selected.length === 0) {
    return {
      plugin: "community",
      title: "Community",
      empty: true,
      emptyMessage: EMPTY_MESSAGES.community,
      items: [],
    };
  }

  const values: Record<(typeof COMMUNITY_ITEM_IDS)[number], CommunityItem> = {
    followers: {
      id: "followers",
      label: LABELS.followers,
      value: dataset.community.followers,
    },
    following: {
      id: "following",
      label: LABELS.following,
      value: dataset.community.following,
    },
    organizations: {
      id: "organizations",
      label: LABELS.organizations,
      value: dataset.community.organizations,
    },
  };

  const items: CommunityItem[] = [];
  for (const id of selected) {
    if (id === "followers" || id === "following" || id === "organizations") {
      items.push(values[id]);
    }
  }

  return {
    plugin: "community",
    title: "Community",
    empty: false,
    emptyMessage: null,
    items,
  };
}
