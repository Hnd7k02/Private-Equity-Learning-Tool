/**
 * Phone dock of a lab (≤ 760 px, LabShell; CSS in lab.css). Only after hydration and below
 * 760 px: before that, and on wider screens, nothing changes (no data-dock attribute).
 *
 * - peek: a bar fixed at the bottom with the «Regler» toggle and the KPI strip. The controls stay
 *   in the flow under the KPIs; once you scroll to them the bar slides away (it would only cover
 *   them). The bar shows only while the stage fills a good part of the viewport, so it never
 *   covers the text before or after a lab. Focus inside the dock always shows it.
 * - open: the same .lab-controls node becomes a bottom sheet (bar on top, all controls below),
 *   so chart, KPI strip and the slider under the thumb share the screen. Not modal: no focus
 *   trap, the page keeps scrolling. Esc closes it and gives focus to the toggle; focus leaving
 *   the lab or the stage leaving the viewport closes it.
 * - While the bar shows, the page's scroll padding at the bottom keeps focused elements above it.
 */
import type { RefObject } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';

export const DOCK_QUERY = '(max-width: 760px)';

export type DockState = 'off' | 'peek' | 'open';

/** Whether the dock may show for a stage rect in a viewport of height `vh` (pure). */
export function dockVisible(top: number, bottom: number, vh: number): boolean {
  return top < vh * 0.72 && bottom > vh * 0.38;
}

export function useLabDock(
  enabled: boolean,
  stage: RefObject<HTMLElement>,
  dock: RefObject<HTMLElement>,
): {
  state: DockState;
  shown: boolean;
  setOpen: (open: boolean) => void;
} {
  const [phone, setPhone] = useState(false);
  const [open, setOpen] = useState(false);
  const [inView, setInView] = useState(true);
  const [below, setBelow] = useState(true);
  const [focusIn, setFocusIn] = useState(false);
  const openRef = useRef(open);
  openRef.current = open;

  useEffect(() => {
    if (!enabled || typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia(DOCK_QUERY);
    const on = () => setPhone(mq.matches);
    on();
    mq.addEventListener?.('change', on);
    return () => mq.removeEventListener?.('change', on);
  }, [enabled]);

  const active = enabled && phone;

  // position: stage in view, controls still below the bar (passive listener, one read per frame)
  useLayoutEffect(() => {
    if (!active) return;
    let raf = 0;
    const check = () => {
      raf = 0;
      const el = stage.current;
      if (!el) return;
      const vh = window.innerHeight;
      const r = el.getBoundingClientRect();
      setInView(dockVisible(r.top, r.bottom, vh));
      if (!open) {
        const body = dock.current?.querySelector('.lab-controls-body');
        const top = body ? body.getBoundingClientRect().top : Number.POSITIVE_INFINITY;
        setBelow(top > vh - 140);
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(check);
    };
    check();
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (raf) cancelAnimationFrame(raf);
      removeEventListener('scroll', onScroll);
      removeEventListener('resize', onScroll);
    };
  }, [active, open]);

  // focus: leaving the dock closes the sheet, Esc closes it and returns to the toggle
  useEffect(() => {
    const el = dock.current;
    if (!active || !el) return;
    const toggle = () => el.querySelector<HTMLElement>('.lab-dock-toggle');
    const onIn = (e: FocusEvent) => {
      if ((e.target as HTMLElement | null)?.closest('.lab-dock-top')) setFocusIn(true);
    };
    const onOut = (e: FocusEvent) => {
      const next = e.relatedTarget as HTMLElement | null;
      if (!next?.closest?.('.lab-dock-top')) setFocusIn(false);
      // the sheet stays open while you work in the lab (a chip, the chart); it closes when focus
      // leaves the lab altogether
      const shell = el.closest('.lab-shell');
      if (next && shell?.contains(next)) return;
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || !openRef.current) return;
      setOpen(false);
      toggle()?.focus();
    };
    el.addEventListener('focusin', onIn);
    el.addEventListener('focusout', onOut);
    el.addEventListener('keydown', onKey);
    return () => {
      el.removeEventListener('focusin', onIn);
      el.removeEventListener('focusout', onOut);
      el.removeEventListener('keydown', onKey);
    };
  }, [active]);

  // the stage left the viewport: the sheet closes
  useEffect(() => {
    if (open && !inView && !focusIn) setOpen(false);
  }, [open, inView, focusIn]);

  const shown = active && (focusIn || (inView && (open || below)));

  // keep focused page elements above the bar (WCAG 2.4.11)
  useEffect(() => {
    const el = dock.current;
    if (!shown || !el) return;
    const root = document.documentElement;
    const top = el.querySelector<HTMLElement>('.lab-dock-top');
    root.style.setProperty('scroll-padding-bottom', `${(top?.offsetHeight ?? 100) + 16}px`);
    return () => {
      root.style.removeProperty('scroll-padding-bottom');
    };
  }, [shown]);

  return {
    state: active ? (open ? 'open' : 'peek') : 'off',
    shown,
    setOpen,
  };
}
