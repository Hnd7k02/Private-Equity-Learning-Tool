/**
 * Previews of the labs on /labore/ (Phase D, P2-10): one hero element per lab, drawn at build
 * time from the base case of the lab's own model, so the card shows what the lab shows. No axes
 * and no numbers (decorative; the card text names the lab). Labs without a calculated base
 * figure (Fondsstruktur, Risiko-Rendite) keep their schematic mini.
 */
import { linePath, scaleLinear, type Point } from '@/lib/chart';
import { EXAMPLE_COMPANY, lbo } from '@/lib/pm';
import { bridge } from './lbo';
import { JC_BASE, simulateJc, viewSeries } from './jcurve';
import { WF_BASE, waterfallModel } from './waterfall';
import { KZ_DEFAULTS, timingModel } from './kennzahlen';
import { CS_DEFAULTS, makeStack } from './kapitalstruktur';
import { GATE_BASE, runGate } from './evergreen';
import { PACING_INITIAL, planOf } from './pacing';

export const PREVIEW_W = 320;
export const PREVIEW_H = 112;

/** One shape of a preview; `tone` picks the colour (CSS class `pv-<tone>`). */
export type PreviewShape =
  | { type: 'path'; d: string; tone: string }
  | { type: 'rect'; x: number; y: number; w: number; h: number; tone: string };

const PAD = 8;
const f1 = (v: number) => Number(v.toFixed(1));
const rect = (x: number, y: number, w: number, h: number, tone: string): PreviewShape => ({
  type: 'rect',
  x: f1(x),
  y: f1(y),
  w: f1(Math.max(0, w)),
  h: f1(Math.max(0, h)),
  tone,
});
const line = (pts: Point[], tone: string): PreviewShape => ({
  type: 'path',
  d: linePath(pts),
  tone,
});

function yScale(lo: number, hi: number) {
  return scaleLinear([lo, hi], [PREVIEW_H - PAD, PAD]);
}

/** Base J-curve (net, LP view) with the zero line. */
function jcurve(): PreviewShape[] {
  const cum = [0, ...viewSeries(simulateJc(JC_BASE), 'net').cum];
  const x = scaleLinear([0, cum.length - 1], [PAD, PREVIEW_W - PAD]);
  const y = yScale(Math.min(...cum), Math.max(...cum));
  return [
    line(
      [
        [PAD, y(0)],
        [PREVIEW_W - PAD, y(0)],
      ],
      'zero',
    ),
    line(
      cum.map((v, i) => [x(i), y(v)]),
      'main',
    ),
  ];
}

/** The five bars of the value-creation bridge of the example company. */
function bridgePreview(): PreviewShape[] {
  const b = bridge(lbo(EXAMPLE_COMPANY), 'abs');
  const hi = Math.max(...b.bars.map((bar) => Math.max(bar.from, bar.to)));
  const y = yScale(0, hi);
  const slot = (PREVIEW_W - 2 * PAD) / b.bars.length;
  const tones = ['total', 'blue', 'violet', 'teal', 'total'];
  return b.bars.map((bar, i) => {
    const top = y(Math.max(bar.from, bar.to));
    const h = Math.max(3, y(Math.min(bar.from, bar.to)) - top);
    return rect(PAD + slot * i + slot * 0.2, top, slot * 0.6, h, tones[i]!);
  });
}

/** The four tiers of the waterfall as LP/GP fills on the proceeds axis. */
function waterfallPreview(): PreviewShape[] {
  const m = waterfallModel(WF_BASE);
  const x = scaleLinear([0, m.proceeds], [PAD, PREVIEW_W - PAD]);
  const rowH = (PREVIEW_H - 2 * PAD) / m.tiers.length;
  const out: PreviewShape[] = [];
  m.tiers.forEach((tr, i) => {
    const y0 = PAD + rowH * i + rowH * 0.2;
    const h = rowH * 0.6;
    out.push(rect(x(tr.start), y0, x(tr.start + tr.lp) - x(tr.start), h, 'blue'));
    if (tr.gp > 0.5) {
      out.push(
        rect(x(tr.start + tr.lp), y0, x(tr.start + tr.amount) - x(tr.start + tr.lp), h, 'orange'),
      );
    }
  });
  return out;
}

/** IRR by holding period for the base multiple. */
function kennzahlenPreview(): PreviewShape[] {
  const tm = timingModel(KZ_DEFAULTS.multiple, KZ_DEFAULTS.years);
  const x = scaleLinear([tm.xs[0]!, tm.xs[tm.xs.length - 1]!], [PAD, PREVIEW_W - PAD]);
  const y = yScale(0, Math.max(...tm.ys));
  return [
    line(
      tm.xs.map((v, i) => [x(v), y(tm.ys[i]!)]),
      'main',
    ),
  ];
}

/** The capital stack: equity, mezzanine and senior side by side as one horizontal bar. */
function stackPreview(): PreviewShape[] {
  const s = makeStack(CS_DEFAULTS.senior, CS_DEFAULTS.mezz);
  const w = PREVIEW_W - 2 * PAD;
  const y0 = PAD + 14;
  const h = PREVIEW_H - 2 * PAD - 28;
  return [
    rect(PAD, y0, w * s.equity - 2, h, 'orange'),
    rect(PAD + w * s.equity, y0, w * s.mezz - 2, h, 'violet'),
    rect(PAD + w * (s.equity + s.mezz), y0, w * s.senior, h, 'blue'),
  ];
}

/** Requested and paid per quarter at the gate. */
function gatePreview(): PreviewShape[] {
  const rows = runGate(GATE_BASE).rows;
  const hi = Math.max(...rows.map((r) => r.requested));
  const y = yScale(0, hi);
  const slot = (PREVIEW_W - 2 * PAD) / rows.length;
  const out: PreviewShape[] = [];
  rows.forEach((r, i) => {
    const x = PAD + slot * i + slot * 0.2;
    out.push(rect(x, y(r.requested), slot * 0.6, y(r.paid) - y(r.requested), 'queue'));
    out.push(rect(x, y(r.paid), slot * 0.6, y(0) - y(r.paid), 'teal'));
  });
  return out;
}

/** Share of private markets over the plan, with the target line. */
function pacingPreview(): PreviewShape[] {
  const s = { ...PACING_INITIAL };
  const share = [0, ...planOf(s).map((p) => p.share)];
  const x = scaleLinear([0, share.length - 1], [PAD, PREVIEW_W - PAD]);
  const y = yScale(0, Math.max(s.target, ...share) * 1.08);
  return [
    line(
      [
        [PAD, y(s.target)],
        [PREVIEW_W - PAD, y(s.target)],
      ],
      'zero',
    ),
    line(
      share.map((v, i) => [x(i), y(v)]),
      'main',
    ),
  ];
}

const BUILDERS: Record<string, () => PreviewShape[]> = {
  'j-kurve': jcurve,
  lbo: bridgePreview,
  waterfall: waterfallPreview,
  kennzahlen: kennzahlenPreview,
  kapitalstruktur: stackPreview,
  evergreen: gatePreview,
  pacing: pacingPreview,
};

/** Shapes of the preview of lab `id`, or null (the card keeps its schematic mini). */
export function labPreview(id: string): PreviewShape[] | null {
  const b = BUILDERS[id];
  return b ? b() : null;
}
