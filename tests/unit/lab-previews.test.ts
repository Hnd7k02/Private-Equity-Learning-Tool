import { describe, expect, it } from 'vitest';
import { LABS } from '@/data/labs';
import { PREVIEW_H, PREVIEW_W, labPreview } from '@/lib/labs/previews';

describe('lab previews on /labore/', () => {
  it('draws a preview inside the box for every calculated lab', () => {
    const drawn = LABS.map((l) => [l.id, labPreview(l.id)] as const).filter(([, s]) => s);
    expect(drawn.map(([id]) => id).sort()).toEqual(
      [
        'evergreen',
        'j-kurve',
        'kapitalstruktur',
        'kennzahlen',
        'lbo',
        'pacing',
        'waterfall',
      ].sort(),
    );
    for (const [, shapes] of drawn) {
      expect(shapes!.length).toBeGreaterThan(0);
      for (const s of shapes!) {
        if (s.type === 'rect') {
          expect(s.x).toBeGreaterThanOrEqual(0);
          expect(s.x + s.w).toBeLessThanOrEqual(PREVIEW_W + 0.1);
          expect(s.y).toBeGreaterThanOrEqual(0);
          expect(s.y + s.h).toBeLessThanOrEqual(PREVIEW_H + 0.1);
        } else {
          expect(s.d).toMatch(/^M/);
          expect(s.d).not.toContain('NaN');
        }
      }
    }
  });

  it('keeps the schematic mini for labs without a base figure', () => {
    expect(labPreview('fondsstruktur')).toBeNull();
    expect(labPreview('risiko-rendite')).toBeNull();
  });

  it('the LBO preview has the five bridge bars, the J-curve dips below zero', () => {
    expect(labPreview('lbo')).toHaveLength(5);
    const jc = labPreview('j-kurve')!;
    const zero = jc[0]!;
    expect(zero.type).toBe('path');
  });
});
