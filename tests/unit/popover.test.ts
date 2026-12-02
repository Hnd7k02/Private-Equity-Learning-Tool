import { describe, expect, it } from 'vitest';
import { popoverTop } from '@/lib/popover';

describe('glossary popover placement (review I3)', () => {
  it('opens below the term when it fits', () => {
    expect(popoverTop({ top: 100, bottom: 124 }, 260, 820)).toBe(132);
  });
  it('opens above the term near the bottom of the screen', () => {
    expect(popoverTop({ top: 700, bottom: 724 }, 260, 820)).toBe(700 - 8 - 260);
  });
  it('stays on screen when neither side has room', () => {
    // tall popover in a short viewport: clamped, never above the top margin
    expect(popoverTop({ top: 300, bottom: 324 }, 500, 600)).toBe(16);
    // more room below: as low as it fits above the bottom margin (600 − 16 − 560)
    expect(popoverTop({ top: 40, bottom: 64 }, 560, 600)).toBe(24);
    const y = popoverTop({ top: 200, bottom: 224 }, 300, 520);
    expect(y).toBeGreaterThanOrEqual(16);
    expect(y + 300).toBeLessThanOrEqual(520 - 16);
  });
});
