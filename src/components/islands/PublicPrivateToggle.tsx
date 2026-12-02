/**
 * Public vs. Private (module 01, docs/MASTER_PROMPT.md §8.12): a light toggle card. Seven rows
 * (Liquidität, Bewertung, Information, Gebühren, Zugang, Mindestbeträge, Kontrolle) flip one after
 * the other when the side changes. A small sketch shows appraisal smoothing: the same value as a
 * jumpy daily price and as a smoothed quarterly valuation (illustration, not market data).
 * Reduced motion: no flip, the text changes in place.
 */
import type { JSX } from 'preact';
import { useMemo, useState } from 'preact/hooks';
import { Choice } from '@/components/lab/Choice';
import { usePrefersReducedMotion } from '@/components/ui/hooks';
import { landkarte as dict } from '@/i18n/dict/landkarte';
import { translator } from '@/i18n/types';
import {
  PP_DIMENSIONS,
  appraisalMarks,
  flipDelay,
  illustrativeMarket,
  sharedRange,
  sketchPath,
  type PpSide,
} from '@/lib/labs/landkarte';
import '@/styles/labs/landkarte.css';

const t = translator(dict, 'de');

const SKETCH_W = 360;
const SKETCH_H = 150;
const MARKET = illustrativeMarket(104);
const MARKS = appraisalMarks(MARKET, 13, 0.45);
const RANGE = sharedRange([MARKET, MARKS]);

function Sketch({ side }: { side: PpSide }): JSX.Element {
  const paths = useMemo(
    () => ({
      market: sketchPath(MARKET, SKETCH_W, SKETCH_H, RANGE),
      marks: sketchPath(MARKS, SKETCH_W, SKETCH_H, RANGE, true),
    }),
    [],
  );
  return (
    <figure class={`lk-sketch is-${side}`}>
      <figcaption class="lk-sketch-title">{t('lk.pp.sketchTitle')}</figcaption>
      <svg
        class="lk-sketch-svg"
        viewBox={`0 0 ${SKETCH_W} ${SKETCH_H}`}
        role="img"
        aria-label={t('lk.pp.sketchLabel')}
      >
        {[0.25, 0.5, 0.75].map((f) => (
          <line
            key={f}
            class="lk-sketch-grid"
            x1="0"
            x2={SKETCH_W}
            y1={SKETCH_H * f}
            y2={SKETCH_H * f}
          />
        ))}
        <path class="lk-sketch-market" d={paths.market} />
        <path class="lk-sketch-marks" d={paths.marks} />
      </svg>
      <ul class="lk-sketch-legend">
        <li class="is-market">
          <span class="lk-key" aria-hidden="true" />
          {t('lk.pp.sketchPublic')}
        </li>
        <li class="is-marks">
          <span class="lk-key" aria-hidden="true" />
          {t('lk.pp.sketchPrivate')}
        </li>
      </ul>
      <p class="lk-sketch-note">{t('lk.pp.sketchNote')}</p>
    </figure>
  );
}

export interface PublicPrivateToggleProps {
  initial?: PpSide;
}

export default function PublicPrivateToggle({
  initial = 'public',
}: PublicPrivateToggleProps): JSX.Element {
  const [side, setSide] = useState<PpSide>(initial);
  const rm = usePrefersReducedMotion();
  const sideName = side === 'public' ? t('lk.pp.public') : t('lk.pp.private');

  return (
    <div class="lk-card lk-pp" data-figure="public-private" data-side={side}>
      <header class="lk-head lk-pp-head">
        <div class="lk-head-text">
          <p class="lk-eyebrow">{t('lk.pp.eyebrow')}</p>
          <h3 class="lk-title">{t('lk.pp.title')}</h3>
        </div>
        <Choice
          items={[
            { id: 'public', label: t('lk.pp.public') },
            { id: 'private', label: t('lk.pp.private') },
          ]}
          value={side}
          onChange={(id) => setSide(id)}
          label={t('lk.pp.toggle')}
          variant="segmented"
          light
        />
      </header>
      <div class="lk-pp-body">
        <dl class="lk-pp-list" aria-label={t('lk.pp.list', { side: sideName })}>
          {PP_DIMENSIONS.map((d, i) => (
            <div key={d} class="lk-pp-row" data-dim={d}>
              <dt class="lk-pp-dim">{t(`lk.pp.dim.${d}` as const)}</dt>
              <dd class="lk-flip">
                <div
                  class={`lk-flip-inner ${rm ? 'is-instant' : ''}`}
                  style={{ transitionDelay: `${flipDelay(i, rm)}ms` }}
                >
                  <p class="lk-face is-public" aria-hidden={side !== 'public'}>
                    {t(`lk.pp.${d}.public` as const)}
                  </p>
                  <p class="lk-face is-private" aria-hidden={side !== 'private'}>
                    {t(`lk.pp.${d}.private` as const)}
                  </p>
                </div>
              </dd>
            </div>
          ))}
        </dl>
        <Sketch side={side} />
      </div>
      <p class="lk-note">{t('lk.pp.note')}</p>
    </div>
  );
}
