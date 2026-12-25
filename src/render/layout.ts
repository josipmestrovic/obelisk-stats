export const CARD_WIDTH = 495;
export const CARD_GAP = 10;
export const CARD_PADDING = 14;
export const CARD_RADIUS = 4;
export const HEADER_HEIGHT = 40;
export const FOOTER_HEIGHT = 0;
export const PROFILE_FOOTER_HEIGHT = 22;
export const ROW_HEIGHT = 22;
export const CONTENT_TOP = 46;
export const TITLE_ICON_SIZE = 16;
export const ROW_ICON_SIZE = 14;

export function profileWidth(columns: number): number {
  if (columns <= 1) {
    return CARD_WIDTH;
  }
  return CARD_WIDTH * 2 + CARD_GAP;
}

export function cardInnerWidth(width: number): number {
  return width - CARD_PADDING * 2;
}

export function cardHeight(contentHeight: number): number {
  return Math.ceil(HEADER_HEIGHT + contentHeight + CARD_PADDING);
}

export function stretchedHeight(naturalHeight: number, minHeight = 0): number {
  return Math.max(naturalHeight, minHeight);
}
