/**
 * Side sheet with a compact profile (§9 Matrix: «Klick auf ein Haus öffnet das Profil als
 * Seitenblatt»). A native modal <dialog>: the rest of the page is inert, Tab cycles inside, Esc
 * and a click on the backdrop close it, and focus returns to the dot that opened it (handled by
 * the caller through `onClose`). The recognition cue is the one dark element of the page.
 */
import { useEffect, useRef } from 'preact/hooks';
import type { AxisId, Gp } from '@/data/gp/types';
import { atlas as dict } from '@/i18n/dict/atlas';
import { translator, type Lang } from '@/i18n/types';
import { atlasPath } from '@/i18n/routes';
import { aumText, asOfText, metricText } from '@/lib/atlas/aum';
import { compareQuery } from '@/lib/atlas/compare';
import { STATUS_TONE, dealText, dealTimeline, dealYear } from '@/lib/atlas/deals';
import TickerTile from './TickerTile';
import DnaGrid from './DnaGrid';

export interface GpSheetProps {
  g: Gp | null;
  lang?: Lang;
  axes?: { x: AxisId; y: AxisId };
  onClose: () => void;
}

const FOCUSABLE =
  'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])';

export default function GpSheet({ g, lang = 'de', axes, onClose }: GpSheetProps) {
  const t = translator(dict, lang);
  const ref = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (g && !d.open) {
      d.showModal();
      closeRef.current?.focus();
    } else if (!g && d.open) {
      d.close();
    }
  }, [g?.id]);

  const close = () => ref.current?.close();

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

  const other = g?.id === 'blackstone' ? 'kkr' : 'blackstone';
  return (
    <dialog
      ref={ref}
      class="at-sheet"
      aria-labelledby="at-sheet-title"
      onClose={onClose}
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
            <p class="at-sheet-pos">
              <span>
                {t(`axis.${axes.x}`)} <b>{g.pos[axes.x]}</b>
              </span>
              <span>
                {t(`axis.${axes.y}`)} <b>{g.pos[axes.y]}</b>
              </span>
            </p>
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
              href={atlasPath('vergleich', lang) + compareQuery([g.id, other])}
            >
              {t('profile.compare')}
            </a>
          </div>
        </div>
      )}
    </dialog>
  );
}
