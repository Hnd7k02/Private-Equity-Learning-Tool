/**
 * Vertical place of a popover next to the term that opened it (glossary popover from 641 px,
 * review I3, D-49): below the term when it fits, else above it, else clamped into the screen.
 * Positions are viewport coordinates (px from the top of the visible area).
 */
export interface Span {
  top: number;
  bottom: number;
}

export function popoverTop(
  term: Span,
  height: number,
  viewport: number,
  gap = 8,
  margin = 16,
): number {
  const below = term.bottom + gap;
  if (below + height <= viewport - margin) return below;
  const above = term.top - gap - height;
  if (above >= margin) return above;
  // neither side has room: keep it on screen, on the side with more room, never over the top
  const roomBelow = viewport - term.bottom;
  const preferred = roomBelow >= term.top ? below : above;
  return Math.max(margin, Math.min(preferred, viewport - margin - height));
}
