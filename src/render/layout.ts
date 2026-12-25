export const CARD_WIDTH = 495;
export const CARD_GAP = 10;
export const CARD_PADDING = 16;
export const HEADER_HEIGHT = 36;
export const FOOTER_HEIGHT = 28;
export const ROW_HEIGHT = 24;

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
  return Math.ceil(HEADER_HEIGHT + contentHeight + FOOTER_HEIGHT + CARD_PADDING);
}
