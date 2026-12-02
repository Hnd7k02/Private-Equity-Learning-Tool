/**
 * Positioning matrix (§9 Matrix, design B-Atlas): two of six axes against each other, houses as
 * bubbles. Area = Total AuM (area-true, «Stand» per house), fill = listed, ring = partner-owned,
 * dashed = no comparable figure. The four fields are named after the axis poles and counted.
 * An axis switch glides every bubble to its new place with the spring (FLIP on the Web
 * Animations API, keyed, so the left-to-right reordering of the buttons cannot break it; none
 * with reduced motion); labels fade out for the flight. Labels never overlap and never hide
 * (src/lib/atlas/labels.ts). Pointer input uses nearest-dot hit testing on the plot (every
 * bubble has a 44 px reach, the nearest centre wins in clusters); every bubble is also a real
 * button in reading order for keyboard and screen readers. Hover or focus shows a card with
 * name, AuM and cue; click, tap or Enter opens the profile in a side sheet. Text alternatives:
 * the quadrant summary and «Positionen als Tabelle».
 */
import { useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { ATLAS, GPS, getGp, type AxisId } from '@/data/gp';
import { atlas as dict } from '@/i18n/dict/atlas';
import { translator, type Lang } from '@/i18n/types';
import { atlasPath } from '@/i18n/routes';
import { fmtBn } from '@/lib/format';
import { aumText, aumTicks, asOfText, metricText } from '@/lib/atlas/aum';
import { bubbleRadius, nearestDot, peekPlacement, pickAxis } from '@/lib/atlas/matrix';
import { layoutMatrix, midLines, QUADS, type LayoutDot } from '@/lib/atlas/matrix-layout';
import { usePrefersReducedMotion } from '@/components/ui/hooks';
import { useBoxSize } from '@/components/atlas/useBox';
import { createFlip, springEasing, springMs, type Flip } from '@/components/atlas/flip';
import GpSheet from '@/components/atlas/GpSheet';
import TickerTile from '@/components/atlas/TickerTile';

export interface AtlasMatrixProps {
  lang?: Lang;
}

type Hot = { id: string; via: 'pointer' | 'focus' } | null;

const pct = (v: number, total: number) => `${((v / total) * 100).toFixed(3)}%`;

export default function AtlasMatrix({ lang = 'de' }: AtlasMatrixProps) {
  const t = translator(dict, lang);
  const reduced = usePrefersReducedMotion();
  const [axes, setAxes] = useState<{ x: AxisId; y: AxisId }>({ x: 'size', y: 'spec' });
  const [openId, setOpenId] = useState<string | null>(null);
  const [lastId, setLastId] = useState<string | null>(null);
  const [hot, setHot] = useState<Hot>(null);
  const [moving, setMoving] = useState(false);
  const [msg, setMsg] = useState('');
  const plotRef = useRef<HTMLDivElement>(null);
  const triggers = useRef(new Map<string, HTMLButtonElement>());
  const opener = useRef<HTMLElement | null>(null);
  const flip = useRef<Flip | null>(null);
  const moveTimer = useRef(0);
  const size = useBoxSize(plotRef, { w: 880, h: 520 });
  const ax = (id: AxisId) => ATLAS.axes.find((a) => a.id === id)!;
  const xa = ax(axes.x);
  const ya = ax(axes.y);
  const label = (id: AxisId) => t(`axis.${id}`);

  const L = useMemo(
    () => layoutMatrix(GPS, axes, { x: xa, y: ya }, size.w, size.h),
    [axes.x, axes.y, size.w, size.h],
  );
  const { geo } = L;
  const { w, h } = { w: size.w, h: size.h };
  const mid = midLines(geo);
  const dotById = new Map(L.dots.map((d) => [d.id, d]));

  // Bubbles glide after an axis switch: FLIP from the captured places to the new ones.
  useLayoutEffect(() => {
    flip.current?.play(plotRef.current, reduced);
  }, [axes.x, axes.y]);

  const choose = (which: 'x' | 'y', id: AxisId) => {
    const next = pickAxis(axes, which, id);
    if (next.x === axes.x && next.y === axes.y) return;
    setMsg(next.x === axes.y && next.y === axes.x ? t('matrix.swapped') : '');
    if (!reduced) {
      const ms = springMs();
      if (ms > 0) {
        flip.current ??= createFlip(ms, {
          easing: springEasing(),
          // a wave from left to right, in the order of the new places (= tab order)
          delay: (el) => Math.min(140, Number(el.dataset.rank ?? 0) * 14),
        });
        flip.current.capture(plotRef.current);
        setMoving(true);
        window.clearTimeout(moveTimer.current);
        moveTimer.current = window.setTimeout(() => setMoving(false), ms * 0.7 + 60);
      }
    }
    setAxes(next);
  };
  const swap = () => choose('x', axes.y);

  const open = (id: string, from?: HTMLElement | null) => {
    opener.current = from ?? null;
    setHot(null);
    setLastId(id);
    setOpenId(id);
  };
  const onClose = () => {
    const id = openId;
    setOpenId(null);
    const back =
      opener.current && opener.current.isConnected
        ? opener.current
        : id
          ? triggers.current.get(id)
          : undefined;
    if (back) requestAnimationFrame(() => back.focus());
  };

  // Pointer position inside the plot's padding box.
  const local = (e: MouseEvent) => {
    const el = plotRef.current!;
    const r = el.getBoundingClientRect();
    return { x: e.clientX - r.left - el.clientLeft, y: e.clientY - r.top - el.clientTop };
  };
  const onPointerMove = (e: PointerEvent) => {
    if (e.pointerType === 'touch') return;
    const lab = (e.target as Element).closest<HTMLElement>('.at-mx-label');
    const { x, y } = local(e);
    const id = lab?.dataset.gp ?? nearestDot(L.dots, x, y);
    if (id !== (hot?.via === 'pointer' ? hot.id : null)) setHot(id ? { id, via: 'pointer' } : null);
  };
  const onPlotClick = (e: MouseEvent) => {
    if ((e.target as Element).closest('.at-mx-label, .at-mx-dot')) return;
    const { x, y } = local(e);
    const id = nearestDot(L.dots, x, y);
    if (id) open(id);
  };

  const active = hot?.id ?? lastId;
  const hotDot = active ? dotById.get(active) : undefined;
  const peekDot = hot && !openId && !moving ? dotById.get(hot.id) : undefined;
  const peekSize = geo.narrow ? { w: 240, h: 200 } : { w: 272, h: 196 };
  const peekAt = peekDot
    ? peekPlacement({ x: peekDot.px, y: peekDot.py, r: peekDot.r }, peekSize, {
        width: w,
        height: geo.area.y1,
      })
    : null;
  const order = L.dots.map((d) => d.id);

  const ownText = (id: string) => (getGp(id).listing ? t('card.listed') : t('card.private'));
  const aumOf = (id: string) => {
    const g = getGp(id);
    return g.aum.usdBn === null
      ? t('matrix.noAum')
      : `${metricText(g.aum)} ${aumText(g.aum, lang)} (${t('aum.asOf', { date: asOfText(g.aum.asOf, lang) })})`;
  };
  const countText = (n: number) =>
    n === 1 ? t('matrix.quadOne') : t('matrix.quadMany', { n: String(n) });

  // Size key: two round values of the AuM scale, drawn with the current bubble radii.
  const keyValues = aumTicks(L.maxUsdBn, 3)
    .filter((v) => v > 0)
    .slice(-2);
  const keyR = keyValues.map((v) => bubbleRadius(v, L.maxUsdBn, geo.radius));
  const keyBox = Math.ceil(2 * Math.max(...keyR, geo.radius.min)) + 2;

  const axisSelect = (which: 'x' | 'y') => (
    <label class={`at-mx-select at-mx-select--${which}`}>
      <span class="at-mx-select-axis" aria-hidden="true">
        {which.toUpperCase()}
      </span>
      <span class="sr-only">{which === 'x' ? t('matrix.xAxis') : t('matrix.yAxis')}</span>
      <select
        value={axes[which]}
        onChange={(e) => choose(which, (e.currentTarget as HTMLSelectElement).value as AxisId)}
      >
        {ATLAS.axes.map((a) => (
          <option key={a.id} value={a.id}>
            {label(a.id)}
          </option>
        ))}
      </select>
    </label>
  );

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

  const peekGp = peekDot ? getGp(peekDot.id) : null;

  return (
    <div class="at-matrix">
      <section class="at-mx-card card" aria-label={t('matrix.title')}>
        <div class="at-mx-axes">
          {axisGroup('x')}
          {axisGroup('y')}
        </div>
        <div class="at-mx-axes-compact">
          {axisSelect('x')}
          <button type="button" class="at-mx-swap" aria-label={t('matrix.swap')} onClick={swap}>
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
              <path d="M5 3v11M2.5 11.5 5 14l2.5-2.5M13 15V4m-2.5 2.5L13 4l2.5 2.5" />
            </svg>
          </button>
          {axisSelect('y')}
        </div>
        <p class="sr-only" role="status" aria-live="polite">
          {msg}
        </p>

        <div class="at-mx-legend" aria-label={t('matrix.legend')} role="group">
          <span class="at-mx-key">
            <span class="at-mx-swatch is-listed" aria-hidden="true" />
            {t('matrix.listed')}
          </span>
          <span class="at-mx-key">
            <span class="at-mx-swatch is-private" aria-hidden="true" />
            {t('matrix.private')}
          </span>
          <span class="at-mx-key">
            <span class="at-mx-swatch is-missing" aria-hidden="true" />
            {t('matrix.missing')}
          </span>
          <span class="at-mx-key at-mx-sizekey">
            <svg
              width={keyBox}
              height={keyBox}
              viewBox={`0 0 ${keyBox} ${keyBox}`}
              aria-hidden="true"
            >
              {keyR.map((r, i) => (
                <circle key={i} cx={keyBox / 2} cy={keyBox - 1 - r} r={r} />
              ))}
            </svg>
            <span>
              {t('matrix.sizeKey')}:{' '}
              {keyValues.map((v, i) => (
                <span key={v} class="at-mx-keyval">
                  {i > 0 ? ' · ' : ''}
                  {fmtBn(v, 'USD', 0, lang)}
                </span>
              ))}
              <span class="at-mx-keynote"> · {t('matrix.sizeNote')}</span>
            </span>
          </span>
          <span class="at-mx-key at-mx-estimate">{t('matrix.estimate')}</span>
        </div>

        <div
          ref={plotRef}
          class={`at-mx-plot${geo.narrow ? ' is-narrow' : ''}${moving ? ' is-moving' : ''}${hot?.via === 'pointer' ? ' has-hot' : ''}`}
          role="group"
          aria-label={t('matrix.chart', {
            x: label(axes.x),
            xlo: xa.lo,
            xhi: xa.hi,
            y: label(axes.y),
            ylo: ya.lo,
            yhi: ya.hi,
          })}
          onPointerMove={onPointerMove}
          onPointerLeave={() => hot?.via === 'pointer' && setHot(null)}
          onClick={onPlotClick}
        >
          <div
            class="at-mx-area blueprint"
            style={`left:${pct(geo.area.x0, w)};bottom:${pct(h - geo.area.y1, h)}`}
            aria-hidden="true"
          />
          <span
            class="at-mx-mid at-mx-mid--v"
            style={`left:${pct(mid.x, w)};top:0;bottom:${pct(h - geo.area.y1, h)}`}
            aria-hidden="true"
          />
          <span
            class="at-mx-mid at-mx-mid--h"
            style={`top:${pct(mid.y, h)};left:${pct(geo.area.x0, w)};right:0`}
            aria-hidden="true"
          />

          {L.quads.map((q) => (
            <span
              key={q.quad}
              class={`at-mx-quad is-${q.quad}${q.count === 0 ? ' is-empty' : ''}`}
              style={`left:${pct(q.box.x0, w)};top:${pct(q.box.y0, h)};width:${q.box.x1 - q.box.x0}px`}
              aria-hidden="true"
            >
              <span class="at-mx-quad-x">
                {q.lines[0]}
                <b class="at-mx-quad-n">{q.count}</b>
              </span>
              <span class="at-mx-quad-y">{q.lines[1]}</span>
            </span>
          ))}

          {/* axis bands outside the plot area */}
          <span
            class="at-mx-xband"
            style={`left:${pct(geo.area.x0, w)};height:${geo.xBand}px`}
            aria-hidden="true"
          >
            <span>← {xa.lo}</span>
            <span class="at-mx-band-name">{label(axes.x)} · X</span>
            <span>{xa.hi} →</span>
          </span>
          <span
            class="at-mx-yband"
            style={`width:${geo.yBand}px;bottom:${geo.xBand}px`}
            aria-hidden="true"
          >
            <span>← {ya.lo}</span>
            <span class="at-mx-band-name">{label(axes.y)} · Y</span>
            <span>{ya.hi} →</span>
          </span>

          {hotDot && !moving && (
            <>
              <span
                class="at-mx-guide at-mx-guide--v"
                style={`left:${pct(hotDot.px, w)};top:${hotDot.py}px;height:${Math.max(0, geo.area.y1 - hotDot.py)}px`}
                aria-hidden="true"
              />
              <span
                class="at-mx-guide at-mx-guide--h"
                style={`left:${pct(geo.area.x0, w)};top:${hotDot.py}px;width:${pct(Math.max(0, hotDot.px - geo.area.x0), w)}`}
                aria-hidden="true"
              />
              <span
                class="at-mx-val at-mx-val--x"
                style={`left:${pct(hotDot.px, w)};top:${geo.area.y1 + 4}px`}
                aria-hidden="true"
              >
                X {hotDot.x}
              </span>
              <span
                class="at-mx-val at-mx-val--y"
                style={`left:${pct(geo.area.x0, w)};top:${hotDot.py}px`}
                aria-hidden="true"
              >
                Y {hotDot.y}
              </span>
            </>
          )}

          <svg
            class="at-mx-leaders"
            width={w}
            height={h}
            viewBox={`0 0 ${w} ${h}`}
            aria-hidden="true"
          >
            {L.dots.map((d) => {
              const ln = L.labels.get(d.id)?.leader;
              if (!ln) return null;
              return (
                <g key={d.id} class={d.id === active ? 'is-active' : undefined}>
                  <line x1={ln.x1} y1={ln.y1} x2={ln.x2} y2={ln.y2} />
                  <circle cx={ln.x2} cy={ln.y2} r={1.5} />
                </g>
              );
            })}
          </svg>

          {L.dots.map((d: LayoutDot, i) => {
            const g = getGp(d.id);
            const isActive = d.id === active;
            return (
              <button
                key={d.id}
                ref={(el) => {
                  if (el) triggers.current.set(d.id, el);
                }}
                type="button"
                data-flip={d.id}
                data-rank={i}
                class={`at-mx-dot is-${d.kind}${isActive ? ' is-active' : ''}${d.id === openId ? ' is-open' : ''}`}
                style={`left:${pct(d.px, w)};top:${pct(d.py, h)};--r:${d.r.toFixed(2)}px;z-index:${20 + Math.round(40 - d.r)}`}
                aria-label={t('matrix.dot', {
                  name: g.name,
                  own: ownText(d.id),
                  aum: aumOf(d.id),
                  x: label(axes.x),
                  xv: d.x,
                  y: label(axes.y),
                  yv: d.y,
                })}
                aria-describedby={`at-mx-cue-${d.id}`}
                aria-haspopup="dialog"
                data-gp={d.id}
                onClick={(e) => {
                  e.stopPropagation();
                  open(d.id, e.currentTarget as HTMLElement);
                }}
                onFocus={() => setHot({ id: d.id, via: 'focus' })}
                onBlur={() => setHot((cur) => (cur?.via === 'focus' ? null : cur))}
              >
                <span class="at-mx-bubble" />
              </button>
            );
          })}
          {L.dots.map((d) => {
            const l = L.labels.get(d.id)!;
            const isActive = d.id === active;
            return (
              <span
                key={`l-${d.id}`}
                data-flip={`l-${d.id}`}
                data-gp={d.id}
                class={`at-mx-label${isActive ? ' is-active' : ''}${l.leader ? ' has-leader' : ''}`}
                style={`left:${pct(l.x, w)};top:${pct(l.y, h)};height:${l.h}px`}
                aria-hidden="true"
                onClick={(e) => {
                  e.stopPropagation();
                  open(d.id);
                }}
              >
                {l.text}
              </span>
            );
          })}

          {peekDot && peekGp && peekAt && (
            <div
              key={peekDot.id}
              class={`at-mx-peek is-${peekAt.side} is-${peekGp.listing ? 'listed' : 'private'}`}
              style={`left:${peekAt.left}px;${peekAt.top !== undefined ? `top:${peekAt.top}px` : `bottom:${h - geo.area.y1 + (peekAt.bottom ?? 0)}px`};width:${peekSize.w}px`}
              aria-hidden="true"
            >
              <p class="at-mx-peek-head">
                <TickerTile g={peekGp} size="sm" />
                <b>{peekGp.name}</b>
                <span class={`at-own ${peekGp.listing ? 'is-listed' : 'is-private'}`}>
                  {ownText(peekGp.id)}
                </span>
              </p>
              <p class="at-mx-peek-aum">
                {peekGp.aum.usdBn === null ? (
                  <span class="at-mx-peek-none">{t('matrix.noAum')}</span>
                ) : (
                  <>
                    <b>{aumText(peekGp.aum, lang)}</b>
                    <span>{t('aum.asOf', { date: asOfText(peekGp.aum.asOf, lang) })}</span>
                  </>
                )}
              </p>
              <p class="at-mx-peek-cue">{peekGp.cue}</p>
              <div class="at-mx-peek-bars">
                {(['x', 'y'] as const).map((k) => (
                  <span key={k} class={`at-mx-peek-bar is-${k}`}>
                    <span class="at-mx-peek-axis">
                      {k.toUpperCase()} · {label(axes[k])}
                    </span>
                    <span class="at-mx-peek-track">
                      <span style={`width:${peekDot[k]}%`} />
                    </span>
                    <span class="at-mx-peek-val">{peekDot[k]}</span>
                  </span>
                ))}
              </div>
              <p class="at-mx-peek-hint">{t('matrix.peekHint')}</p>
            </div>
          )}
        </div>
        <div class="sr-only">
          {L.dots.map((d) => (
            <span key={d.id} id={`at-mx-cue-${d.id}`}>
              {getGp(d.id).cue}
            </span>
          ))}
        </div>

        <div class="at-mx-quads">
          <h2 class="at-mx-why-title">{t('matrix.quadTitle')}</h2>
          <ul class="at-mx-quad-grid">
            {QUADS.map((q) => {
              const ql = L.quads.find((x) => x.quad === q)!;
              const ids = L.dots.filter((d) => d.quad === q).map((d) => d.id);
              return (
                <li key={q} class={`at-mx-quad-card is-${q}`}>
                  <p class="at-mx-quad-name">
                    <span>{ql.lines[0]}</span>
                    <span class="at-mx-quad-sep" aria-hidden="true">
                      ·
                    </span>
                    <span class="is-y">{ql.lines[1]}</span>
                    <span class="at-mx-quad-count">{countText(ids.length)}</span>
                  </p>
                  {ids.length ? (
                    <ul class="at-mx-quad-houses">
                      {ids.map((id) => {
                        const g = getGp(id);
                        return (
                          <li key={id}>
                            <button
                              type="button"
                              class="at-mx-quad-house"
                              aria-haspopup="dialog"
                              onClick={(e) => open(id, e.currentTarget as HTMLElement)}
                            >
                              <TickerTile g={g} size="sm" />
                              <span>{g.name}</span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <p class="at-mx-quad-empty">{t('matrix.quadEmpty')}</p>
                  )}
                </li>
              );
            })}
          </ul>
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
                {L.dots.map((d) => (
                  <tr key={d.id}>
                    <th scope="row">
                      <a href={atlasPath(d.id, lang)}>{getGp(d.id).name}</a>
                    </th>
                    <td>{d.x}</td>
                    <td>{d.y}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </section>

      <GpSheet
        g={openId ? getGp(openId) : null}
        lang={lang}
        axes={axes}
        order={order}
        onStep={(id) => {
          setLastId(id);
          setOpenId(id);
        }}
        onClose={onClose}
      />
    </div>
  );
}
