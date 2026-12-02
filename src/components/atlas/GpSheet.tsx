/**
 * Side sheet with a compact profile (§9 Matrix: «Klick auf ein Haus öffnet das Profil als
 * Seitenblatt»). A native modal <dialog>: the rest of the page is inert, Tab cycles inside, Esc
 * and a click on the backdrop close it, and focus returns to the dot that opened it (handled by
 * the caller through `onClose`). The recognition cue is the one dark element of the page.
 */
import { useLayoutEffect, useRef } from 'preact/hooks';
import type { AxisId, Gp } from '@/data/gp/types';
import { GPS, getGp } from '@/data/gp';
import { atlas as dict } from '@/i18n/dict/atlas';
import { translator, type Lang } from '@/i18n/types';
import { atlasPath } from '@/i18n/routes';
import { aumText, asOfText, metricText } from '@/lib/atlas/aum';
import { compareQuery, nearestHouse } from '@/lib/atlas/compare';
import { STATUS_TONE, dealText, dealTimeline, dealYear } from '@/lib/atlas/deals';
import TickerTile from './TickerTile';
import DnaGrid from './DnaGrid';

export interface GpSheetProps {
  g: Gp | null;
  lang?: Lang;
  axes?: { x: AxisId; y: AxisId };
  /** House ids in the order of the matrix (left to right) for the previous/next buttons. */
  order?: readonly string[];
  onStep?: (id: string) => void;
  onClose: () => void;
}

const FOCUSABLE =
  'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])';

export default function GpSheet({ g, lang = 'de', axes, order, onStep, onClose }: GpSheetProps) {
  const t = translator(dict, lang);
  const ref = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const done = useRef(true);

  // A layout effect: the dialog opens in the same task as the click, before any late close
  // event of an earlier sheet can arrive.
  useLayoutEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (g && !d.open) {
      done.current = false;
      d.showModal();
      closeRef.current?.focus();
    } else if (!g && d.open) {
      d.close();
    }
  }, [g?.id]);

  // Tell the caller right away (Esc, close button, backdrop): the native close event comes a
  // task later and may arrive after the next house was opened.
  const finish = () => {
    if (done.current) return;
    done.current = true;
    onClose();
  };
  const close = () => {
    ref.current?.close();
    finish();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'Tab' || !ref.current) return;
    const items = [...ref.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
      (el) => el.offsetParent !== null || el === document.activeElement,
    );
    if (!items.length) return;
    const first = items[0]!;
    const last = items[items.length - 1]!;
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  const onClick = (e: MouseEvent) => {
    const d = ref.current;
    if (!d || e.target !== d) return;
    const r = d.getBoundingClientRect();
    const inside =
      e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    if (!inside) close();
  };

  // Comparison partner: the nearest house on the current axes (else the first other one).
  const other =
    (g && axes ? nearestHouse(GPS, g.id, axes) : null) ??
    GPS.find((o) => o.id !== g?.id)?.id ??
    null;
  const idx = g && order ? order.indexOf(g.id) : -1;
  const step = (d: -1 | 1) =>
    order && idx >= 0 && order.length > 1 ? order[(idx + d + order.length) % order.length]! : null;
  const prevId = step(-1);
  const nextId = step(1);
  return (
    <dialog
      ref={ref}
      class="at-sheet"
      aria-labelledby="at-sheet-title"
      onCancel={finish}
      onClose={() => {
        if (!ref.current?.open) finish();
      }}
      onKeyDown={onKeyDown}
      onClick={onClick}
    >
      {g && (
        <div class="at-sheet-inner">
          <div class="at-sheet-top">
            <TickerTile g={g} size="md" />
            <div class="at-sheet-title">
              <h2 id="at-sheet-title" class="at-h3">
                {g.name}
              </h2>
              <p class="at-sheet-sub">
                {g.regionLabel} · {t('card.founded', { year: g.founded })}
              </p>
            </div>
            {onStep && prevId && nextId && (
              <span class="at-sheet-steps">
                <button
                  type="button"
                  class="at-sheet-step"
                  aria-label={t('sheet.prev', { name: getGp(prevId).name })}
                  onClick={() => onStep(prevId)}
                >
                  <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
                    <path d="M11 4 6 9l5 5" />
                  </svg>
                </button>
                <button
                  type="button"
                  class="at-sheet-step"
                  aria-label={t('sheet.next', { name: getGp(nextId).name })}
                  onClick={() => onStep(nextId)}
                >
                  <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
                    <path d="m7 4 5 5-5 5" />
                  </svg>
                </button>
              </span>
            )}
            <button
              ref={closeRef}
              type="button"
              class="at-sheet-close"
              aria-label={t('sheet.close')}
              onClick={close}
            >
              <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
                <path d="M4.5 4.5l9 9M13.5 4.5l-9 9" />
              </svg>
            </button>
          </div>
          <ul class="at-pchips">
            {g.listing && (
              <li class="at-pchip is-listing">
                {t('tile.listed', { exchange: g.listing.exchange, ticker: g.listing.ticker })}
              </li>
            )}
            <li class="at-pchip">{g.segment}</li>
            <li class="at-pchip">{g.spec}</li>
            <li class={`at-own ${g.listing ? 'is-listed' : 'is-private'}`}>
              {g.listing ? t('card.listed') : t('card.private')}
            </li>
          </ul>
          <div class="at-kpi">
            <p class="at-kpi-label">{metricText(g.aum)}</p>
            <p class="at-kpi-value">{aumText(g.aum, lang)}</p>
            <p class="at-kpi-asof">{t('aum.asOf', { date: asOfText(g.aum.asOf, lang) })}</p>
            <p class="at-kpi-source">
              {t('profile.source')}: {g.aum.source}
            </p>
          </div>
          <div class="at-sheet-cue">
            <p class="at-cue-label">{t('profile.cue')}</p>
            <p class="at-sheet-cue-text">{g.cue}</p>
          </div>
          {axes && (
            <div class="at-sheet-posbox">
              <MiniMatrix
                g={g}
                axes={axes}
                label={t('sheet.posLabel', {
                  name: g.name,
                  x: t(`axis.${axes.x}`),
                  xv: g.pos[axes.x],
                  y: t(`axis.${axes.y}`),
                  yv: g.pos[axes.y],
                })}
              />
              <div class="at-sheet-pos">
                <p class="at-sheet-h">{t('sheet.pos')}</p>
                <p>
                  <span class="at-sheet-pos-axis">X</span> {t(`axis.${axes.x}`)}{' '}
                  <b>{g.pos[axes.x]}</b>
                </p>
                <p>
                  <span class="at-sheet-pos-axis is-y">Y</span> {t(`axis.${axes.y}`)}{' '}
                  <b>{g.pos[axes.y]}</b>
                </p>
              </div>
            </div>
          )}
          <h3 class="at-sheet-h">{t('dna.title')}</h3>
          <DnaGrid key={g.id} g={g} lang={lang} idPrefix="sheet" list={false} />
          <h3 class="at-sheet-h">{t('profile.deals')}</h3>
          <ul class="at-sheet-deals">
            {dealTimeline(g.deals).map((d) => (
              <li key={d.n}>
                <span class="at-sheet-deal-year">{dealYear(d) ?? t('profile.noYear')}</span>
                <span class="at-sheet-deal-body">
                  <b>{d.n}</b>
                  <span>{dealText(d)}</span>
                </span>
                <span class={`at-status tone-${STATUS_TONE[d.s]}`}>{t(`status.${d.s}`)}</span>
              </li>
            ))}
          </ul>
          <div class="at-sheet-actions">
            <a class="btn btn-dark" href={atlasPath(g.id, lang)}>
              {t('sheet.full')}
            </a>
            <a
              class="btn btn-light"
              href={atlasPath('vergleich', lang) + compareQuery(other ? [g.id, other] : [g.id])}
            >
              {other ? t('sheet.compareWith', { name: getGp(other).name }) : t('profile.compare')}
            </a>
          </div>
        </div>
      )}
    </dialog>
  );
}

/** Thumbnail of the current matrix with this house highlighted (positions 0–100). */
function MiniMatrix({ g, axes, label }: { g: Gp; axes: { x: AxisId; y: AxisId }; label: string }) {
  const S = 112;
  const P = 12;
  const at = (v: number) => P + (v / 100) * (S - 2 * P);
  const atY = (v: number) => S - at(v);
  return (
    <svg
      class="at-sheet-mini"
      width={S}
      height={S}
      viewBox={`0 0 ${S} ${S}`}
      role="img"
      aria-label={label}
    >
      <rect x="0.5" y="0.5" width={S - 1} height={S - 1} rx="12" />
      <line class="mid" x1={S / 2} y1={6} x2={S / 2} y2={S - 6} />
      <line class="mid" x1={6} y1={S / 2} x2={S - 6} y2={S / 2} />
      {GPS.filter((o) => o.id !== g.id).map((o) => (
        <circle key={o.id} class="other" cx={at(o.pos[axes.x])} cy={atY(o.pos[axes.y])} r={3} />
      ))}
      <circle class="halo" cx={at(g.pos[axes.x])} cy={atY(g.pos[axes.y])} r={9} />
      <circle class="me" cx={at(g.pos[axes.x])} cy={atY(g.pos[axes.y])} r={5} />
    </svg>
  );
}
