/**
 * Data of the hero «Fonds-Monitor» on the home page: the example fund year by year (calls,
 * distributions to the LP, carry, cumulative values and the J-curve), the phase of each year and
 * the relative strength of each money flow for the animation. Pure, from the calculation core.
 */
import { exampleFund } from '@/lib/pm';
import { phaseOf, zrPhases, type PhaseId } from '@/lib/labs/zeitraffer';

/** Same phases as the Fund-Zeitraffer (J1–3 · J4–5 · J6–8 · J9–12 for the example fund). */
export type MonitorPhase = PhaseId;

export interface MonitorYear {
  t: number;
  call: number;
  dist: number;
  carry: number;
  fee: number;
  cumCall: number;
  cumDist: number;
  /** Cumulative net cashflow of the LP (the J-curve). */
  cumNet: number;
  nav: number;
  phase: MonitorPhase;
  /** Relative strength 0..1 of the four flows (for dot density and line weight). */
  flow: { call: number; invest: number; exit: number; dist: number };
}

export function monitorYears(): MonitorYear[] {
  const fund = exampleFund();
  const { rows } = fund;
  const phases = zrPhases(fund);
  const maxCall = Math.max(...rows.map((r) => r.call));
  const maxInvest = Math.max(...rows.map((r) => r.invest));
  const maxDist = Math.max(...rows.map((r) => r.distGross));
  const maxLp = Math.max(...rows.map((r) => r.lpDist));
  let cumCall = 0;
  let cumDist = 0;
  return rows.map((r) => {
    cumCall += r.call;
    cumDist += r.lpDist;
    return {
      t: r.t,
      call: r.call,
      dist: r.lpDist,
      carry: r.gpCarry,
      fee: r.fee,
      cumCall,
      cumDist,
      cumNet: r.cumNet,
      nav: r.netNav,
      phase: phaseOf(r.t, phases).id,
      flow: {
        call: r.call / maxCall,
        invest: r.invest / maxInvest,
        exit: r.distGross / maxDist,
        dist: r.lpDist / maxLp,
      },
    };
  });
}

/** Points of the J-curve sparkline in a w × h box up to year `upTo` (year 0 = 0). */
export function sparkPoints(years: MonitorYear[], upTo: number, w: number, h: number): string {
  const values = [0, ...years.map((y) => y.cumNet)];
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const n = values.length - 1;
  return values
    .slice(0, Math.max(1, Math.min(n, upTo)) + 1)
    .map((v, i) => `${((i / n) * w).toFixed(1)},${(h - ((v - min) / span) * h).toFixed(1)}`)
    .join(' ');
}

/** y position of the zero line in the sparkline box. */
export function sparkZero(years: MonitorYear[], h: number): number {
  const values = [0, ...years.map((y) => y.cumNet)];
  const min = Math.min(...values);
  const max = Math.max(...values);
  return h - ((0 - min) / (max - min || 1)) * h;
}
