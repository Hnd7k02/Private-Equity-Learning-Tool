/**
 * Backtest: compares the TypeScript calculation core (src/lib/pm) with the Python reference
 * (docs/reference/pm_reference.py) on random parameter sets.
 *
 * Usage: npx tsx scripts/backtest.ts [--seed=N] [--n=N]   (npm run backtest)
 * - Draws ≥ 200 cases per model (default 250) with a seeded PRNG; prints the seed.
 * - Writes the cases as JSON to a temp file, runs scripts/backtest_driver.py with python3 and
 *   compares field by field with the reference tolerances plus a relative tolerance of 1e-9.
 * - Exit code 1 on any mismatch (the first mismatches are printed).
 */
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  capitalStackLoss,
  chance,
  DEFAULT_FUND_PARAMS,
  exampleFund,
  gate,
  indexSeries,
  ksPme,
  lbo,
  mulberry32,
  pacing,
  pick,
  randInt,
  rcSchedule,
  secondaryDiscount,
  simulateFund,
  singleDealWaterfall,
  uniform,
  type FundParams,
  type Rng,
} from '../src/lib/pm';

// ---------------------------------------------------------------------------
// Arguments
// ---------------------------------------------------------------------------

function argValue(name: string): string | undefined {
  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i++) {
    const a = args[i]!;
    if (a.startsWith(`--${name}=`)) return a.slice(name.length + 3);
    if (a === `--${name}`) return args[i + 1];
  }
  if (name === 'seed') return args.find((a) => /^\d+$/.test(a));
  return undefined;
}

const seed = Number(argValue('seed') ?? Date.now() % 4294967296) >>> 0;
const perModel = Math.max(200, Number(argValue('n') ?? 250));
const rng = mulberry32(seed);

// ---------------------------------------------------------------------------
// Tolerances (docs/reference/REFERENCE_VALUES.md)
// ---------------------------------------------------------------------------

const TOL = {
  usd: 1, // amounts, fund (USD)
  usdM: 0.01, // amounts, LBO (USD m)
  mult: 0.001, // multiples
  irr: 0.0001, // IRR, 0.01 percentage points
  share: 0.0001, // shares, 0.01 percentage points
} as const;
type TolKind = keyof typeof TOL;
const REL = 1e-9;

// ---------------------------------------------------------------------------
// Case generation (Python field names; edge cases mixed in)
// ---------------------------------------------------------------------------

interface FundCase {
  commitment: number;
  life: number;
  bow: number;
  growth: number;
  rc: number[];
  fee_ip: number;
  fee_post: number;
  invest_period: number;
  hurdle: number;
  carry: number;
  catch_up: number;
}

function toFundParams(c: FundCase): FundParams {
  return {
    commitment: c.commitment,
    life: c.life,
    bow: c.bow,
    growth: c.growth,
    rc: c.rc,
    feeIp: c.fee_ip,
    feePost: c.fee_post,
    investPeriod: c.invest_period,
    hurdle: c.hurdle,
    carry: c.carry,
    catchUp: c.catch_up,
  };
}

function fromFundParams(p: FundParams): FundCase {
  return {
    commitment: p.commitment,
    life: p.life,
    bow: p.bow,
    growth: p.growth,
    rc: [...p.rc],
    fee_ip: p.feeIp,
    fee_post: p.feePost,
    invest_period: p.investPeriod,
    hurdle: p.hurdle,
    carry: p.carry,
    catch_up: p.catchUp,
  };
}

function genFund(r: Rng): FundCase {
  // Life 8 and 15 are forced edge cases; rc is [first, second] + [rest] * (life − 2) in both
  // languages.
  const life = chance(r, 0.3) ? pick(r, [8, 15]) : randInt(r, 8, 15);
  const cuRandom = uniform(r, 0, 1);
  return {
    commitment: chance(r, 0.5) ? 1_000_000 : uniform(r, 1e5, 1e7),
    life,
    bow: uniform(r, 1.5, 4),
    growth: uniform(r, -0.05, 0.25),
    rc: rcSchedule(uniform(r, 0.1, 0.5), uniform(r, 0.2, 0.6), uniform(r, 0.3, 0.7), life),
    fee_ip: chance(r, 0.1) ? 0 : uniform(r, 0, 0.025),
    fee_post: chance(r, 0.1) ? 0 : uniform(r, 0, 0.02),
    invest_period: randInt(r, 3, 6),
    hurdle: chance(r, 0.15) ? 0 : uniform(r, 0, 0.12),
    carry: uniform(r, 0.1, 0.3),
    catch_up: pick(r, [0, 0.5, 1, 1, cuRandom]),
  };
}

const cases = {
  fund: [fromFundParams(DEFAULT_FUND_PARAMS)] as FundCase[],
  waterfall: [{ paid_in: 1e6, moic: 2, years: 5, hurdle: 0.08, carry: 0.2, catch_up: 1 }],
  lbo: [{ ebitda0: 20, m_in: 10, lev: 5, g: 0.08, m_out: 10, years: 5, paydown: 0.08 }],
  secondary: [{ price_pct: 0.85, nav_growth: 0.08, years: 3 }],
  gate: [{ requests_pct: 0.12, gate_pct: 0.05 }],
  pacing: [
    {
      commit: 400_000,
      years_committing: 6,
      horizon: 12,
      fund: { ...fromFundParams(DEFAULT_FUND_PARAMS), fee_ip: 0, fee_post: 0 },
    },
  ],
  kspme: [
    {
      flows_c: [0, ...exampleFund().rows.map((x) => x.call)],
      flows_d: [0, ...exampleFund().rows.map((x) => x.lpDist)],
      nav_end: 0,
      index: indexSeries(0.07, 12),
    },
  ],
  stack: [
    {
      ev_drop: 0.7,
      tranches: [
        ['Senior', 0.4],
        ['Mezzanine', 0.2],
        ['Equity', 0.4],
      ] as [string, number][],
    },
  ],
};

for (let i = 1; i < perModel; i++) {
  cases.fund.push(genFund(rng));

  const cu = uniform(rng, 0, 1);
  cases.waterfall.push({
    paid_in: chance(rng, 0.5) ? 1e6 : uniform(rng, 1e5, 1e7),
    moic: chance(rng, 0.2) ? uniform(rng, 0, 1) : uniform(rng, 1, 4),
    years: randInt(rng, 1, 10),
    hurdle: chance(rng, 0.15) ? 0 : uniform(rng, 0, 0.12),
    carry: uniform(rng, 0.1, 0.3),
    catch_up: pick(rng, [0, 0.5, 1, cu]),
  });

  cases.lbo.push({
    ebitda0: uniform(rng, 5, 100),
    m_in: uniform(rng, 6, 16),
    lev: chance(rng, 0.1) ? 0 : uniform(rng, 0, 8),
    g: uniform(rng, -0.05, 0.2),
    m_out: uniform(rng, 4, 18),
    years: randInt(rng, 2, 8),
    paydown: uniform(rng, 0, 0.15),
  });

  cases.secondary.push({
    price_pct: uniform(rng, 0.6, 1.1),
    nav_growth: uniform(rng, -0.1, 0.2),
    years: randInt(rng, 1, 8),
  });

  cases.gate.push({
    requests_pct: uniform(rng, 0.005, 0.3),
    gate_pct: chance(rng, 0.15) ? 1 : uniform(rng, 0.02, 0.1),
  });

  cases.pacing.push({
    commit: uniform(rng, 1e5, 1e6),
    years_committing: randInt(rng, 1, 10),
    horizon: randInt(rng, 5, 20),
    fund: genFund(rng),
  });

  const n = randInt(rng, 5, 15);
  const lastCall = randInt(rng, 1, n);
  const flowsC: number[] = [];
  const flowsD: number[] = [];
  const index: number[] = [1];
  for (let t = 0; t <= n; t++) {
    flowsC.push(t === 1 ? uniform(rng, 10, 100) : t <= lastCall ? uniform(rng, 0, 100) : 0);
    flowsD.push(t >= 2 ? uniform(rng, 0, 150) : 0);
    if (t > 0) index.push(index[t - 1]! * (1 + uniform(rng, -0.2, 0.3)));
  }
  cases.kspme.push({
    flows_c: flowsC,
    flows_d: flowsD,
    nav_end: chance(rng, 0.3) ? 0 : uniform(rng, 0, 200),
    index,
  });

  let tranches: [string, number][];
  if (chance(rng, 0.3)) {
    tranches = [
      ['Senior', 0.4],
      ['Mezzanine', 0.2],
      ['Equity', 0.4],
    ];
  } else {
    const k = randInt(rng, 2, 4);
    const raw = Array.from({ length: k }, () => uniform(rng, 0.05, 1));
    const sum = raw.reduce((a, b) => a + b, 0);
    tranches = raw.map((v, j) => [`T${j + 1}`, v / sum]);
  }
  cases.stack.push({
    ev_drop: chance(rng, 0.1) ? pick(rng, [0, 1]) : uniform(rng, 0, 1),
    tranches,
  });
}

// ---------------------------------------------------------------------------
// TypeScript side, mapped to the Python field names
// ---------------------------------------------------------------------------

type Obj = Record<string, unknown>;

const tsRunners: { [K in keyof typeof cases]: (c: (typeof cases)[K][number]) => Obj } = {
  fund: (c) => {
    const { rows, summary } = simulateFund(toFundParams(c));
    return {
      rows: rows.map((r) => ({
        t: r.t,
        call: r.call,
        fee: r.fee,
        invest: r.invest,
        dist_gross: r.distGross,
        lp_dist: r.lpDist,
        gp_carry: r.gpCarry,
        nav: r.nav,
        net_nav: r.netNav,
        pic: r.pic,
        cum_net: r.cumNet,
        dpi: r.dpi,
        rvpi: r.rvpi,
        tvpi: r.tvpi,
        irr: r.irr,
      })),
      summary: {
        gross_moic: summary.grossMoic,
        gross_irr: summary.grossIrr,
        net_tvpi: summary.netTvpi,
        net_irr: summary.netIrr,
        fees: summary.fees,
        carry: summary.carry,
        lp_flows: summary.lpFlows,
      },
    };
  },
  waterfall: (c) => {
    const w = singleDealWaterfall(c.paid_in, c.moic, c.years, c.hurdle, c.carry, c.catch_up);
    return {
      roc: w.roc,
      pref: w.pref,
      pref_full: w.prefFull,
      catch_up: w.catchUp,
      gp_catch_up: w.gpCatchUp,
      lp_catch_up: w.lpCatchUp,
      lp_split: w.lpSplit,
      gp_split: w.gpSplit,
      lp: w.lp,
      gp: w.gp,
      lp_moic: w.lpMoic,
      lp_irr: w.lpIrr,
      gp_share: w.gpShare,
      hurdle_met: w.hurdleMet,
    };
  },
  lbo: (c) => {
    const r = lbo({
      ebitda0: c.ebitda0,
      mIn: c.m_in,
      lev: c.lev,
      g: c.g,
      mOut: c.m_out,
      years: c.years,
      paydown: c.paydown,
    });
    return {
      ev0: r.ev0,
      debt0: r.debt0,
      eq0: r.eq0,
      ebitda_t: r.ebitdaT,
      ev_t: r.evT,
      debt_t: r.debtT,
      eq_t: r.eqT,
      growth: r.growth,
      multiple: r.multiple,
      delever: r.delever,
      moic: r.moic,
      irr: r.irr,
    };
  },
  secondary: (c) => {
    const s = secondaryDiscount(c.price_pct, c.nav_growth, c.years);
    return { moic: s.moic, irr: s.irr, irr_at_par: s.irrAtPar };
  },
  gate: (c) => ({ ...gate(c.requests_pct, c.gate_pct) }),
  pacing: (c) => ({
    nav: pacing(c.commit, c.years_committing, c.horizon, toFundParams(c.fund)),
  }),
  kspme: (c) => ({ pme: ksPme(c.flows_c, c.flows_d, c.nav_end, c.index) }),
  stack: (c) => capitalStackLoss(c.ev_drop, c.tranches),
};

/** Tolerance kind per field (arrays: kind of every element). */
const FIELDS: Record<string, Record<string, TolKind | 'exact' | 'bool'>> = {
  fundRow: {
    t: 'exact',
    call: 'usd',
    fee: 'usd',
    invest: 'usd',
    dist_gross: 'usd',
    lp_dist: 'usd',
    gp_carry: 'usd',
    nav: 'usd',
    net_nav: 'usd',
    pic: 'usd',
    cum_net: 'usd',
    dpi: 'mult',
    rvpi: 'mult',
    tvpi: 'mult',
    irr: 'irr',
  },
  fundSummary: {
    gross_moic: 'mult',
    gross_irr: 'irr',
    net_tvpi: 'mult',
    net_irr: 'irr',
    fees: 'usd',
    carry: 'usd',
    lp_flows: 'usd',
  },
  waterfall: {
    roc: 'usd',
    pref: 'usd',
    pref_full: 'usd',
    catch_up: 'usd',
    gp_catch_up: 'usd',
    lp_catch_up: 'usd',
    lp_split: 'usd',
    gp_split: 'usd',
    lp: 'usd',
    gp: 'usd',
    lp_moic: 'mult',
    lp_irr: 'irr',
    gp_share: 'share',
    hurdle_met: 'bool',
  },
  lbo: {
    ev0: 'usdM',
    debt0: 'usdM',
    eq0: 'usdM',
    ebitda_t: 'usdM',
    ev_t: 'usdM',
    debt_t: 'usdM',
    eq_t: 'usdM',
    growth: 'usdM',
    multiple: 'usdM',
    delever: 'usdM',
    moic: 'mult',
    irr: 'irr',
  },
  secondary: { moic: 'mult', irr: 'irr', irr_at_par: 'irr' },
  gate: { paid: 'share', fill: 'share', queued: 'share' },
  pacing: { nav: 'usd' },
  kspme: { pme: 'mult' },
};

// ---------------------------------------------------------------------------
// Comparison
// ---------------------------------------------------------------------------

interface Stats {
  cases: number;
  values: number;
  mismatches: number;
  maxAbs: number;
  maxRatio: number;
}
interface Mismatch {
  model: string;
  index: number;
  path: string;
  ts: unknown;
  py: unknown;
  tol?: number;
}

const stats: Record<string, Stats> = {};
const mismatches: Mismatch[] = [];

function pyRepr(x: number): string {
  if (Number.isNaN(x)) return 'nan';
  return x > 0 ? 'inf' : '-inf';
}

function compareValue(
  model: string,
  index: number,
  path: string,
  kind: TolKind | 'exact' | 'bool',
  ts: unknown,
  py: unknown,
): void {
  const s = stats[model]!;
  if (Array.isArray(ts) || Array.isArray(py)) {
    if (!Array.isArray(ts) || !Array.isArray(py) || ts.length !== py.length) {
      s.mismatches++;
      mismatches.push({ model, index, path: `${path} (length)`, ts, py });
      return;
    }
    ts.forEach((v, i) => compareValue(model, index, `${path}[${i}]`, kind, v, py[i]));
    return;
  }
  s.values++;
  let ok: boolean;
  let tol: number | undefined;
  if (kind === 'bool' || kind === 'exact') {
    ok = ts === py;
  } else if (ts === null || py === null) {
    ok = ts === py;
  } else if (typeof py === 'string' && typeof ts === 'number' && !Number.isFinite(ts)) {
    ok = pyRepr(ts) === py;
  } else if (typeof ts === 'number' && typeof py === 'number') {
    const diff = Math.abs(ts - py);
    tol = TOL[kind] + REL * Math.abs(py);
    ok = diff <= tol;
    if (Number.isFinite(diff)) {
      s.maxAbs = Math.max(s.maxAbs, diff);
      s.maxRatio = Math.max(s.maxRatio, diff / TOL[kind]);
    }
  } else {
    ok = false;
  }
  if (!ok) {
    s.mismatches++;
    mismatches.push({ model, index, path, ts, py, tol });
  }
}

function compareObject(
  model: string,
  index: number,
  prefix: string,
  fields: Record<string, TolKind | 'exact' | 'bool'>,
  ts: Obj,
  py: Obj,
): void {
  for (const [key, kind] of Object.entries(fields)) {
    compareValue(model, index, `${prefix}${key}`, kind, ts[key], py[key]);
  }
}

function compareCase(model: keyof typeof cases, index: number, ts: Obj, py: Obj): void {
  if ('error' in py) {
    stats[model]!.mismatches++;
    mismatches.push({ model, index, path: 'python error', ts: '', py: py.error });
    return;
  }
  switch (model) {
    case 'fund': {
      const tsRows = ts.rows as Obj[];
      const pyRows = py.rows as Obj[];
      if (tsRows.length !== pyRows.length) {
        stats[model]!.mismatches++;
        mismatches.push({
          model,
          index,
          path: 'rows.length',
          ts: tsRows.length,
          py: pyRows.length,
        });
        return;
      }
      tsRows.forEach((r, i) =>
        compareObject(model, index, `rows[${i}].`, FIELDS.fundRow!, r, pyRows[i]!),
      );
      compareObject(
        model,
        index,
        'summary.',
        FIELDS.fundSummary!,
        ts.summary as Obj,
        py.summary as Obj,
      );
      return;
    }
    case 'stack': {
      const keys = Object.keys(py);
      if (Object.keys(ts).join() !== keys.join()) {
        stats[model]!.mismatches++;
        mismatches.push({ model, index, path: 'keys', ts: Object.keys(ts), py: keys });
        return;
      }
      for (const k of keys) compareValue(model, index, k, 'share', ts[k], py[k]);
      return;
    }
    default:
      compareObject(model, index, '', FIELDS[model]!, ts, py);
  }
}

// ---------------------------------------------------------------------------
// Run
// ---------------------------------------------------------------------------

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dir = mkdtempSync(join(tmpdir(), 'dp-backtest-'));
const casesPath = join(dir, 'cases.json');
writeFileSync(casesPath, JSON.stringify(cases));

console.log(
  `Backtest TypeScript vs. Python reference · seed ${seed} · ${perModel} cases per model`,
);
console.log(`Cases: ${casesPath}`);

const proc = spawnSync('python3', [join(root, 'scripts', 'backtest_driver.py'), casesPath], {
  encoding: 'utf8',
  maxBuffer: 1024 * 1024 * 1024,
});
if (proc.status !== 0) {
  console.error(`python3 failed (status ${proc.status}):\n${proc.stderr || proc.error}`);
  process.exit(1);
}
const pyResults = JSON.parse(proc.stdout) as Record<string, Obj[]>;

for (const model of Object.keys(cases) as (keyof typeof cases)[]) {
  stats[model] = { cases: 0, values: 0, mismatches: 0, maxAbs: 0, maxRatio: 0 };
  const list = cases[model] as Parameters<(typeof tsRunners)[typeof model]>[0][];
  const pyList = pyResults[model] ?? [];
  list.forEach((c, i) => {
    stats[model]!.cases++;
    let ts: Obj;
    try {
      ts = (tsRunners[model] as (x: typeof c) => Obj)(c);
    } catch (err) {
      stats[model]!.mismatches++;
      mismatches.push({ model, index: i, path: 'ts error', ts: String(err), py: '' });
      return;
    }
    compareCase(model, i, ts, pyList[i] ?? { error: 'missing result' });
  });
}

rmSync(dir, { recursive: true, force: true });

const header = ['model', 'cases', 'values', 'mismatches', 'max |Δ|', 'max Δ/tol'];
const lines = Object.entries(stats).map(([m, s]) => [
  m,
  String(s.cases),
  String(s.values),
  String(s.mismatches),
  s.maxAbs.toExponential(2),
  s.maxRatio.toExponential(2),
]);
const widths = header.map((h, i) => Math.max(h.length, ...lines.map((l) => l[i]!.length)));
const fmtLine = (cols: string[]): string =>
  cols.map((c, i) => (i === 0 ? c.padEnd(widths[i]!) : c.padStart(widths[i]!))).join('  ');
console.log('');
console.log(fmtLine(header));
console.log(widths.map((w) => '-'.repeat(w)).join('  '));
for (const l of lines) console.log(fmtLine(l));
console.log('');

if (mismatches.length > 0) {
  console.error(`${mismatches.length} mismatches (seed ${seed}). First ones:`);
  for (const m of mismatches.slice(0, 20)) {
    const tol = m.tol === undefined ? '' : ` (tol ${m.tol})`;
    console.error(
      `- ${m.model}[${m.index}] ${m.path}: ts ${JSON.stringify(m.ts)} vs py ${JSON.stringify(m.py)}${tol}`,
    );
  }
  process.exit(1);
}
console.log(`OK: all values within tolerance (seed ${seed}).`);
