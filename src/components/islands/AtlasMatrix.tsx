/**
 * Positioning matrix (§9 Matrix, design B-Atlas): two of six axes against each other, houses as
 * dots. Axis switches glide the dots to their new place (spring, none with reduced motion);
 * choosing the axis the other dimension shows swaps x and y. Labels avoid each other
 * (src/lib/atlas/labels.ts); on narrow plots they show the abbreviation. Every dot is a real
 * button in reading order (left to right) and opens the profile in a side sheet. Hover or focus
 * draws guide lines to both axes with the values. Text alternative: «Positionen als Tabelle».
 */
import { useRef, useState } from 'preact/hooks';
import { ATLAS, GPS, getGp, type AxisId } from '@/data/gp';
import { atlas as dict } from '@/i18n/dict/atlas';
import { translator, type Lang } from '@/i18n/types';
import { atlasPath } from '@/i18n/routes';
import {
  dodge,
  keyboardOrder,
  matrixPoints,
  pickAxis,
  toPixel,
  visualOrder,
  type PlotFrame,
} from '@/lib/atlas/matrix';
import { leaderLine, monoWidth, placeLabels, type Box } from '@/lib/atlas/labels';
import { useElementWidth } from '@/components/ui/hooks';
import GpSheet from '@/components/atlas/GpSheet';

export interface AtlasMatrixProps {
  lang?: Lang;
}

const LABEL_FONT = 11.5;
const LABEL_H = 22;
/** Tap target of a dot; dots closer than this are pushed apart (WCAG 2.5.8). */
const HIT = 28;

export default function AtlasMatrix({ lang = 'de' }: AtlasMatrixProps) {
  const t = translator(dict, lang);
  const [axes, setAxes] = useState<{ x: AxisId; y: AxisId }>({ x: 'size', y: 'spec' });
  const [openId, setOpenId] = useState<string | null>(null);
  const [lastId, setLastId] = useState<string | null>(null);
  const [hot, setHot] = useState<string | null>(null);
  const [msg, setMsg] = useState('');
  const plotRef = useRef<HTMLDivElement>(null);
  const triggers = useRef(new Map<string, HTMLButtonElement>());
  const width = useElementWidth(plotRef, 880);
  const narrow = width < 620;
  const height = narrow ? Math.round(Math.min(470, Math.max(380, width * 1.2))) : 500;
  const frame: PlotFrame = {
    width,
    height,
    left: narrow ? 20 : 28,
    right: narrow ? 20 : 28,
    top: 36,
    bottom: 60,
  };
  const ax = (id: AxisId) => ATLAS.axes.find((a) => a.id === id)!;
  const xa = ax(axes.x);
  const ya = ax(axes.y);
  const label = (id: AxisId) => t(`axis.${id}`);

  const points = keyboardOrder(matrixPoints(GPS, axes.x, axes.y));
  const active = hot ?? lastId;
  const pos = new Map(
    dodge(
      points.map((p) => ({ id: p.id, ...toPixel(p, frame) })),
      HIT,
      { x0: 14, y0: 14, x1: width - 14, y1: height - frame.bottom },
    ).map((d) => [d.id, d]),
  );
  const at = (id: string) => pos.get(id)!;
  // Dots in the order they are drawn, so Tab runs left to right also after dodging.
  const byId = new Map(points.map((p) => [p.id, p]));
  const tabOrder = visualOrder([...pos.values()]).map((d) => byId.get(d.id)!);
  // Axis captions are obstacles for the labels (top left and the strip under the x axis).
  const capW = (s: string) => monoWidth(`↑ ${s}`, 11, 4);
  const obstacles: Box[] = [
    { x0: 8, y0: 6, x1: 8 + capW(ya.hi), y1: 26 },
    { x0: 0, y0: height - frame.bottom, x1: width, y1: height },
  ];
  const placed = placeLabels(
    points.map((p) => {
      const g = getGp(p.id);
      const text = narrow ? g.abbr : g.name;
      const { px, py } = at(p.id);
      return {
        id: p.id,
        x: px,
        y: py,
        w: monoWidth(text, LABEL_FONT, 7),
        h: LABEL_H,
        priority: p.id === lastId ? 2 : 0,
      };
    }),
    { width, height },
    { gap: 1, dotRadius: HIT / 2, allowHide: narrow, padding: 2, obstacles },
  );
  const placeById = new Map(placed.map((l) => [l.id, l]));

  const choose = (which: 'x' | 'y', id: AxisId) => {
    const next = pickAxis(axes, which, id);
    setMsg(next.x === axes.y && next.y === axes.x && id !== axes[which] ? t('matrix.swapped') : '');
    setAxes(next);
  };

  const open = (id: string) => {
    setLastId(id);
    setOpenId(id);
  };
  const onClose = () => {
    const id = openId;
    setOpenId(null);
    const btn = id ? triggers.current.get(id) : undefined;
    if (btn) requestAnimationFrame(() => btn.focus());
  };

  const pct = (v: number, total: number) => `${((v / total) * 100).toFixed(3)}%`;
  const hotPoint = active ? points.find((p) => p.id === active) : undefined;
  const hotPx = hotPoint ? at(hotPoint.id) : null;
  const plotBottom = height - frame.bottom;

  const axisGroup = (which: 'x' | 'y') => (
    <div class="at-mx-axisgroup">
      <p class="at-flabel" id={`at-mx-${which}`}>
        {which === 'x' ? t('matrix.xAxis') : t('matrix.yAxis')}
      </p>
      <div class="at-chips" role="group" aria-labelledby={`at-mx-${which}`}>
        {ATLAS.axes.map((a) => (
          <button
            key={a.id}
            type="button"
            class={`at-chip at-chip--${which}`}
            aria-pressed={axes[which] === a.id}
            onClick={() => choose(which, a.id)}
          >
            {label(a.id)}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div class="at-matrix">
      <section class="at-mx-card card" aria-label={t('matrix.title')}>
        <div class="at-mx-axes">
          {axisGroup('x')}
          {axisGroup('y')}
        </div>
        <p class="sr-only" role="status" aria-live="polite">
          {msg}
        </p>
        <div
          ref={plotRef}
          class={`at-mx-plot blueprint${narrow ? ' is-narrow' : ''}`}
          style={`height:${height}px`}
          role="group"
          aria-label={t('matrix.chart', {
            x: label(axes.x),
            xlo: xa.lo,
            xhi: xa.hi,
            y: label(axes.y),
            ylo: ya.lo,
            yhi: ya.hi,
          })}
          onMouseLeave={() => setHot(null)}
        >
          <span
            class="at-mx-mid at-mx-mid--v"
            style={`left:${pct(frame.left + (width - frame.left - frame.right) / 2, width)};top:${frame.top}px;bottom:${frame.bottom}px`}
            aria-hidden="true"
          />
          <span
            class="at-mx-mid at-mx-mid--h"
            style={`top:${frame.top + (height - frame.top - frame.bottom) / 2}px;left:${pct(frame.left, width)};right:${pct(frame.right, width)}`}
            aria-hidden="true"
          />
          <span class="at-mx-axis at-mx-axis--x" style={`top:${plotBottom}px`} aria-hidden="true" />
          <span class="at-mx-end at-mx-end--xlo" aria-hidden="true">
            ← {xa.lo}
          </span>
          <span class="at-mx-end at-mx-end--xhi" aria-hidden="true">
            {xa.hi} →
          </span>
          <span class="at-mx-end at-mx-end--yhi" aria-hidden="true">
            ↑ {ya.hi}
          </span>
          <span class="at-mx-end at-mx-end--ylo" aria-hidden="true">
            ↓ {ya.lo}
          </span>

          {hotPoint && hotPx && (
            <>
              <span
                class="at-mx-guide at-mx-guide--v"
                style={`left:${pct(hotPx.px, width)};top:${hotPx.py}px;height:${Math.max(0, plotBottom - hotPx.py)}px`}
                aria-hidden="true"
              />
              <span
                class="at-mx-guide at-mx-guide--h"
                style={`left:${pct(frame.left, width)};top:${hotPx.py}px;width:${pct(Math.max(0, hotPx.px - frame.left), width)}`}
                aria-hidden="true"
              />
              <span
                class="at-mx-val at-mx-val--x"
                style={`left:${pct(hotPx.px, width)};top:${plotBottom + 4}px`}
                aria-hidden="true"
              >
                {hotPoint.x}
              </span>
              <span
                class="at-mx-val at-mx-val--y"
                style={`left:${pct(frame.left, width)};top:${hotPx.py}px`}
                aria-hidden="true"
              >
                {hotPoint.y}
              </span>
            </>
          )}

          <svg
            key={`${axes.x}-${axes.y}-${Math.round(width)}`}
            class="at-mx-leaders"
            width={width}
            height={height}
            viewBox={`0 0 ${width} ${height}`}
            aria-hidden="true"
          >
            {points.map((p) => {
              const l = placeById.get(p.id)!;
              if (l.hidden && p.id !== active) return null;
              const { px, py } = at(p.id);
              const ln = leaderLine({ x: px, y: py }, l, 8, 12);
              return ln ? <line key={p.id} x1={ln.x1} y1={ln.y1} x2={ln.x2} y2={ln.y2} /> : null;
            })}
          </svg>
          {tabOrder.map((p) => {
            const g = getGp(p.id);
            const { px, py } = at(p.id);
            const isActive = p.id === active;
            return (
              <button
                key={p.id}
                ref={(el) => {
                  if (el) triggers.current.set(p.id, el);
                }}
                type="button"
                class={`at-mx-dot${isActive ? ' is-active' : ''}${p.id === lastId ? ' is-last' : ''}`}
                style={`left:${pct(px, width)};top:${pct(py, height)}`}
                aria-label={t('matrix.dot', {
                  name: g.name,
                  x: label(axes.x),
                  xv: p.x,
                  y: label(axes.y),
                  yv: p.y,
                })}
                aria-haspopup="dialog"
                data-gp={p.id}
                onClick={() => open(p.id)}
                onMouseEnter={() => setHot(p.id)}
                onFocus={() => setHot(p.id)}
                onBlur={() => setHot(null)}
              >
                <span class="at-mx-dot-core" />
              </button>
            );
          })}
          {points.map((p) => {
            const g = getGp(p.id);
            const l = placeById.get(p.id)!;
            const isActive = p.id === active;
            if (l.hidden && !isActive) return null;
            return (
              <span
                key={`l-${p.id}`}
                class={`at-mx-label${isActive ? ' is-active' : ''}`}
                style={`left:${pct(l.x, width)};top:${pct(l.y, height)};height:${LABEL_H}px`}
                aria-hidden="true"
                onClick={() => open(p.id)}
                onMouseEnter={() => setHot(p.id)}
              >
                {narrow ? g.abbr : g.name}
              </span>
            );
          })}
        </div>

        <div class="at-mx-why">
          <h2 class="at-mx-why-title">{t('matrix.why')}</h2>
          <div class="at-mx-why-grid">
            {[
              { which: 'X', a: xa },
              { which: 'Y', a: ya },
            ].map(({ which, a }) => (
              <div key={which} class={`at-mx-why-card is-${which.toLowerCase()}`}>
                <p class="at-mx-why-head">
                  <span class="at-mx-why-axis">{which}</span>
                  <b>{label(a.id)}</b>
                  <span class="at-mx-why-range">
                    {a.lo} → {a.hi}
                  </span>
                </p>
                <p class="at-mx-why-text">{a.why}</p>
              </div>
            ))}
          </div>
        </div>

        <details class="disclosure at-mx-table">
          <summary>{t('matrix.table')}</summary>
          <div class="disclosure-body scroll-frame">
            <table class="data-table">
              <thead>
                <tr>
                  <th scope="col">{t('matrix.house')}</th>
                  <th scope="col">X · {label(axes.x)}</th>
                  <th scope="col">Y · {label(axes.y)}</th>
                </tr>
              </thead>
              <tbody>
                {points.map((p) => (
                  <tr key={p.id}>
                    <th scope="row">
                      <a href={atlasPath(p.id, lang)}>{getGp(p.id).name}</a>
                    </th>
                    <td>{p.x}</td>
                    <td>{p.y}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </section>

      <GpSheet g={openId ? getGp(openId) : null} lang={lang} axes={axes} onClose={onClose} />
    </div>
  );
}
