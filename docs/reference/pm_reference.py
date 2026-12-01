"""Dry Powder: Referenzrechnungen für den Rechenkern (src/lib/pm).

Reines Python 3, keine Abhängigkeiten. Aufruf: python3 docs/reference/pm_reference.py
Die Ausgabe ist die Quelle für docs/reference/REFERENCE_VALUES.md und für die
Vitest-Referenztests. Ändert sich ein Modell, zuerst hier ändern, dann die
TypeScript-Implementierung nachziehen und die Tabelle neu erzeugen.

Konventionen
- Jahresschritte, alle Cashflows am Jahresende (t = 1..L). t = 0 ist die Zusage.
- Beträge in USD, Zusage der Beispiel-Investorin (LP) = 1'000'000.
- IRR = jährlicher Zins, bei dem der Barwert der Netto-Cashflows null ist.
- Alle Werte sind Beispielwerte, keine Marktdaten.
"""

from __future__ import annotations

from dataclasses import dataclass, field


# ---------------------------------------------------------------------------
# Hilfsfunktionen
# ---------------------------------------------------------------------------

def npv(rate: float, cfs: list[float]) -> float:
    return sum(c / (1.0 + rate) ** t for t, c in enumerate(cfs))


def irr(cfs: list[float], lo: float = -0.99, hi: float = 10.0) -> float | None:
    """Bisektion auf [lo, hi]. None, wenn kein Vorzeichenwechsel existiert."""
    f_lo, f_hi = npv(lo, cfs), npv(hi, cfs)
    if f_lo == 0:
        return lo
    if f_lo * f_hi > 0:
        return None
    for _ in range(300):
        mid = (lo + hi) / 2
        f_mid = npv(mid, cfs)
        if f_lo * f_mid <= 0:
            hi = mid
        else:
            lo, f_lo = mid, f_mid
    return (lo + hi) / 2


def fmt(x: float, d: int = 2) -> str:
    return f"{x:,.{d}f}".replace(",", "'")


# ---------------------------------------------------------------------------
# 1. Fondsmodell: Takahashi-Alexander (Yale) mit Gebühren
# ---------------------------------------------------------------------------

@dataclass
class FundParams:
    commitment: float = 1_000_000.0      # Zusage der LP
    life: int = 12                        # L: Laufzeit in Jahren (10 + 2)
    bow: float = 2.5                      # B: Ausschüttungsprofil
    growth: float = 0.155                 # G: Brutto-Wertzuwachs NAV p.a.
    rc: list[float] = field(default_factory=lambda: [0.25, 1 / 3] + [0.5] * 10)
    fee_ip: float = 0.02                  # Management Fee in der Investitionsperiode (auf Zusage)
    fee_post: float = 0.015               # danach (auf NAV zu Jahresbeginn)
    invest_period: int = 5
    hurdle: float = 0.08                  # European Waterfall
    carry: float = 0.20
    catch_up: float = 1.0                 # Anteil an den GP in der Catch-up-Stufe


@dataclass
class WaterfallState:
    unreturned: float = 0.0   # eingezahltes Kapital, noch nicht zurückbezahlt
    pref: float = 0.0         # aufgelaufener, unbezahlter Hurdle-Betrag
    lp_profit: float = 0.0    # an LP bezahlter Gewinn (Hurdle + Split)
    gp: float = 0.0           # an GP bezahlter Carry (Catch-up + Split)

    def copy(self) -> "WaterfallState":
        return WaterfallState(self.unreturned, self.pref, self.lp_profit, self.gp)


def distribute(state: WaterfallState, cash: float, p: FundParams) -> tuple[float, float]:
    """European Waterfall auf einen Betrag. Gibt (an LP, an GP) zurück und ändert state."""
    lp = gp = 0.0
    # Stufe 1: Kapital zurück
    a = min(cash, state.unreturned)
    state.unreturned -= a; lp += a; cash -= a
    # Stufe 2: Hurdle
    b = min(cash, state.pref)
    state.pref -= b; state.lp_profit += b; lp += b; cash -= b
    # Stufe 3: Catch-up (GP erhält catch_up-Anteil, bis GP = carry am ganzen Gewinn)
    if cash > 0 and p.catch_up > p.carry:
        target_gap = p.carry / (1 - p.carry) * state.lp_profit - state.gp
        if target_gap > 0:
            # Bei Catch-up-Anteil c fliessen x Dollar: GP c*x, LP (1-c)*x.
            # Ziel: gp + c*x = carry * (lp_profit + (1-c)*x + gp + c*x)
            c, k = p.catch_up, p.carry
            x_needed = (k * (state.lp_profit + state.gp) - state.gp) / (c - k)
            x = min(cash, max(x_needed, 0.0))
            state.gp += c * x; gp += c * x
            state.lp_profit += (1 - c) * x; lp += (1 - c) * x
            cash -= x
    # Stufe 4: Split
    if cash > 0:
        state.lp_profit += (1 - p.carry) * cash; lp += (1 - p.carry) * cash
        state.gp += p.carry * cash; gp += p.carry * cash
    return lp, gp


def simulate_fund(p: FundParams) -> list[dict]:
    nav = pic = 0.0
    state = WaterfallState()
    rows = []
    lp_flows = [0.0]          # Netto-Cashflows der LP, t = 0..L
    gross_flows = [0.0]       # Portfolio-Sicht: -Investition, +Brutto-Ausschüttung
    for t in range(1, p.life + 1):
        call = p.rc[t - 1] * (p.commitment - pic)
        pic += call
        fee_due = p.fee_ip * p.commitment if t <= p.invest_period else p.fee_post * nav
        fee_from_call = min(call, fee_due)
        invest = call - fee_from_call
        fee_rest = fee_due - fee_from_call
        grown = nav * (1 + p.growth)
        dist_gross = (t / p.life) ** p.bow * grown
        nav = grown + invest - dist_gross
        cash = dist_gross - fee_rest
        if cash < 0:
            nav += cash  # Gebühr, die nicht aus Ausschüttungen bezahlt werden kann, mindert den NAV
            cash = 0.0
        # Hurdle läuft auf ausstehendem Kapital plus unbezahltem Hurdle (jährlich verzinst)
        state.pref += (state.unreturned + state.pref) * p.hurdle
        state.unreturned += call
        lp_d, gp_d = distribute(state, cash, p)
        # Netto-NAV: hypothetische Liquidation zum NAV
        hypo = state.copy()
        lp_nav, gp_nav = distribute(hypo, nav, p)
        lp_flows.append(lp_d - call)
        gross_flows.append(dist_gross - invest)
        dist_cum = sum(r["lp_dist"] for r in rows) + lp_d
        interim = lp_flows[:-1] + [lp_flows[-1] + lp_nav]
        rows.append(dict(t=t, call=call, fee=fee_due, invest=invest, dist_gross=dist_gross, lp_dist=lp_d,
                         gp_carry=gp_d, nav=nav, net_nav=lp_nav, pic=pic, cum_net=dist_cum - pic,
                         dpi=dist_cum / pic, rvpi=lp_nav / pic, tvpi=(dist_cum + lp_nav) / pic,
                         irr=irr(interim) if t >= 2 else None))
    total_invest = sum(r["invest"] for r in rows)
    total_gross = sum(r["dist_gross"] for r in rows)
    summary = dict(gross_moic=total_gross / total_invest, gross_irr=irr(gross_flows),
                   net_tvpi=rows[-1]["tvpi"], net_irr=irr(lp_flows),
                   fees=sum(r["fee"] for r in rows), carry=sum(r["gp_carry"] for r in rows),
                   lp_flows=lp_flows)
    return rows, summary


# ---------------------------------------------------------------------------
# 2. Waterfall für einen Deal (Waterfall-Rechner, Modul 05)
# ---------------------------------------------------------------------------

def single_deal_waterfall(paid_in: float, moic: float, years: int, hurdle: float, carry: float,
                          catch_up: float) -> dict:
    total = paid_in * moic
    roc = min(total, paid_in); rest = total - roc
    pref_full = paid_in * ((1 + hurdle) ** years - 1)
    pref = min(rest, pref_full); rest -= pref
    x = carry * pref / (catch_up - carry) if catch_up > carry else 0.0
    cu = min(rest, x); rest -= cu
    gp3, lp3 = catch_up * cu, (1 - catch_up) * cu
    lp4, gp4 = (1 - carry) * rest, carry * rest
    lp = roc + pref + lp3 + lp4
    gp = gp3 + gp4
    return dict(roc=roc, pref=pref, pref_full=pref_full, catch_up=cu, gp_catch_up=gp3, lp_catch_up=lp3,
                lp_split=lp4, gp_split=gp4, lp=lp, gp=gp, lp_moic=lp / paid_in,
                lp_irr=(lp / paid_in) ** (1 / years) - 1,
                gp_share=gp / (total - paid_in) if total > paid_in else 0.0,
                hurdle_met=total >= paid_in + pref_full)


def american_vs_european() -> dict:
    """Zwei Deals à 500'000, beide in t = 0 investiert: A wird in Jahr 2 zu 2.0x verkauft,
    B in Jahr 5 zu 0.6x. Hurdle 8 %, Carry 20 %, 100 % Catch-up.

    American (Deal für Deal): A zahlt sofort Carry; am Ende darf der GP über den ganzen
    Fonds nur 20 % des Netto-Gewinns behalten, der Rest geht per Clawback zurück.
    European (ganzer Fonds): erst Kapital beider Deals und Hurdle, dann Carry.
    """
    a_in, a_out, a_t = 500_000.0, 1_000_000.0, 2
    b_in, b_out, b_t = 500_000.0, 300_000.0, 5
    h, k = 0.08, 0.20
    a = single_deal_waterfall(a_in, a_out / a_in, a_t, h, k, 1.0)
    american_gp_year2 = a["gp"]
    fund_profit = (a_out + b_out) - (a_in + b_in)          # +300'000
    allowed = max(0.0, k * fund_profit)                     # 60'000
    clawback = max(0.0, american_gp_year2 - allowed)        # 40'000
    p = FundParams(hurdle=h, carry=k, catch_up=1.0)
    st = WaterfallState(unreturned=a_in + b_in)
    euro_gp_by_year = {}
    for t in range(1, b_t + 1):
        st.pref += (st.unreturned + st.pref) * h
        cash = a_out if t == a_t else b_out if t == b_t else 0.0
        _, gp = distribute(st, cash, p)
        if gp > 0:
            euro_gp_by_year[t] = gp
    return dict(american_gp_year2=american_gp_year2, fund_profit=fund_profit, allowed=allowed,
                clawback=clawback, european_gp=sum(euro_gp_by_year.values()), european_gp_by_year=euro_gp_by_year,
                european_pref_paid=st.lp_profit)


# ---------------------------------------------------------------------------
# 3. LBO und Value-Creation-Bridge (Modul 04)
# ---------------------------------------------------------------------------

def lbo(ebitda0: float = 20.0, m_in: float = 10.0, lev: float = 5.0, g: float = 0.08, m_out: float = 10.0,
        years: int = 5, paydown: float = 0.08) -> dict:
    ev0 = ebitda0 * m_in
    debt0 = min(lev, m_in - 1) * ebitda0
    eq0 = ev0 - debt0
    ebitda_t = ebitda0 * (1 + g) ** years
    ev_t = ebitda_t * m_out
    debt_t = max(debt0 * (1 - paydown * years), 0.0)
    eq_t = max(ev_t - debt_t, 0.0)
    growth = (ebitda_t - ebitda0) * m_in
    multiple = (m_out - m_in) * ebitda_t
    delever = debt0 - debt_t
    moic = eq_t / eq0
    return dict(ev0=ev0, debt0=debt0, eq0=eq0, ebitda_t=ebitda_t, ev_t=ev_t, debt_t=debt_t, eq_t=eq_t,
                growth=growth, multiple=multiple, delever=delever, moic=moic, irr=moic ** (1 / years) - 1)


# ---------------------------------------------------------------------------
# 4. Kennzahlen (Modul 06)
# ---------------------------------------------------------------------------

def ks_pme(flows_c: list[float], flows_d: list[float], nav_end: float, index: list[float]) -> float:
    """Kaplan-Schoar-PME: (Summe D/I + NAV/I_end) / (Summe C/I). index[t] = Indexstand am Ende von t."""
    num = sum(d / index[t] for t, d in enumerate(flows_d)) + nav_end / index[-1]
    den = sum(c / index[t] for t, c in enumerate(flows_c))
    return num / den


def timing_examples() -> dict:
    return dict(
        irr_2x_3y=2.0 ** (1 / 3) - 1,
        irr_2x_7y=2.0 ** (1 / 7) - 1,
        irr_no_line=irr([-100.0, 0, 0, 0, 0, 200.0]),
        irr_with_line=irr([0.0, -105.0, 0, 0, 0, 200.0]),
        moic_with_line=200.0 / 105.0,
    )


# ---------------------------------------------------------------------------
# 5. Private Credit, Secondaries, Evergreen, Pacing (Module 08 bis 10)
# ---------------------------------------------------------------------------

def capital_stack_loss(ev_drop: float, tranches=(("Senior", 0.40), ("Mezzanine", 0.20), ("Equity", 0.40))) -> dict:
    """Verlust von unten nach oben: Equity trägt den ersten Verlust. ev_drop = Rückgang des EV in Prozent des EV."""
    loss = ev_drop
    out = {}
    for name, size in reversed(tranches):
        hit = min(loss, size)
        out[name] = hit / size
        loss -= hit
    return out


def coupon(base: float = 0.0375, spread: float = 0.0525) -> float:
    return base + spread


def expected_loss(pd: float = 0.02, lgd: float = 0.40) -> float:
    return pd * lgd


def secondary_discount(price_pct: float = 0.85, nav_growth: float = 0.08, years: int = 3) -> dict:
    proceeds = (1 + nav_growth) ** years
    moic = proceeds / price_pct
    return dict(moic=moic, irr=moic ** (1 / years) - 1, irr_at_par=(proceeds / 1.0) ** (1 / years) - 1)


def gate(requests_pct: float = 0.12, gate_pct: float = 0.05) -> dict:
    paid = min(requests_pct, gate_pct)
    return dict(paid=paid, fill=paid / requests_pct, queued=requests_pct - paid)


def pacing(commit_per_year: float = 400_000.0, years_committing: int = 6, horizon: int = 12,
           p: FundParams | None = None) -> list[float]:
    """NAV-Aufbau bei gleich grossen jährlichen Zusagen (Superposition einzelner Jahrgänge, ohne Gebühren)."""
    p = p or FundParams(fee_ip=0.0, fee_post=0.0)
    single = []
    nav = pic = 0.0
    for t in range(1, p.life + 1):
        call = p.rc[t - 1] * (1.0 - pic); pic += call
        grown = nav * (1 + p.growth)
        d = (t / p.life) ** p.bow * grown
        nav = grown + call - d
        single.append(nav)
    total = []
    for year in range(1, horizon + 1):
        s = 0.0
        for v in range(years_committing):
            age = year - v
            if 1 <= age <= p.life:
                s += commit_per_year * single[age - 1]
        total.append(s)
    return total


# ---------------------------------------------------------------------------
# Ausgabe
# ---------------------------------------------------------------------------

def main() -> None:
    p = FundParams()
    rows, s = simulate_fund(p)
    print("## 1 Beispielfonds (Takahashi-Alexander, Gebühren, European Waterfall)\n")
    print("| J | Abruf | Gebühr | investiert | Brutto-Aussch. | an LP | Carry GP | NAV brutto | NAV netto | kum. netto | DPI | RVPI | TVPI | IRR |")
    print("|---|---|---|---|---|---|---|---|---|---|---|---|---|---|")
    for r in rows:
        i = "–" if r["irr"] is None else f"{r['irr'] * 100:.2f} %"
        print(f"| {r['t']} | {fmt(r['call'], 0)} | {fmt(r['fee'], 0)} | {fmt(r['invest'], 0)} | {fmt(r['dist_gross'], 0)} | "
              f"{fmt(r['lp_dist'], 0)} | {fmt(r['gp_carry'], 0)} | {fmt(r['nav'], 0)} | {fmt(r['net_nav'], 0)} | "
              f"{fmt(r['cum_net'], 0)} | {r['dpi']:.3f} | {r['rvpi']:.3f} | {r['tvpi']:.3f} | {i} |")
    trough = min(rows, key=lambda r: r["cum_net"])
    be = next(r["t"] for r in rows if r["cum_net"] > 0)
    print(f"\nTiefpunkt J-Kurve: Jahr {trough['t']}, {fmt(trough['cum_net'], 0)} · Break-even: Jahr {be}")
    print(f"Brutto-MOIC {s['gross_moic']:.3f}x · Brutto-IRR {s['gross_irr'] * 100:.2f} % · "
          f"Netto-TVPI {s['net_tvpi']:.3f}x · Netto-IRR {s['net_irr'] * 100:.2f} %")
    print(f"Gebühren total {fmt(s['fees'], 0)} · Carry total {fmt(s['carry'], 0)}")
    idx = [1.07 ** t for t in range(p.life + 1)]
    calls = [0.0] + [r["call"] for r in rows]
    dists = [0.0] + [r["lp_dist"] for r in rows]
    print(f"KS-PME gegen Beispiel-Index 7 % p.a.: {ks_pme(calls, dists, 0.0, idx):.3f}")

    print("\n## 2 Waterfall-Rechner (ein Deal, pro USD 1'000'000)\n")
    for label, args in [("Basis 2.00x, 5 J., 8 %, 20 %, Catch-up 100 %", (2.0, 5, 0.08, 0.20, 1.0)),
                        ("Catch-up 50 %", (2.0, 5, 0.08, 0.20, 0.5)),
                        ("ohne Catch-up", (2.0, 5, 0.08, 0.20, 0.0)),
                        ("Brutto 1.30x (Hurdle verfehlt)", (1.3, 5, 0.08, 0.20, 1.0)),
                        ("Brutto 3.00x", (3.0, 5, 0.08, 0.20, 1.0))]:
        w = single_deal_waterfall(1_000_000.0, *args)
        print(f"- {label}: Kapital {fmt(w['roc'], 0)} · Hurdle {fmt(w['pref'], 0)} · Catch-up GP {fmt(w['gp_catch_up'], 0)} "
              f"/ LP {fmt(w['lp_catch_up'], 0)} · Split LP {fmt(w['lp_split'], 0)} / GP {fmt(w['gp_split'], 0)} · "
              f"LP total {fmt(w['lp'], 0)} ({w['lp_moic']:.3f}x, IRR {w['lp_irr'] * 100:.2f} %) · "
              f"GP total {fmt(w['gp'], 0)} ({w['gp_share'] * 100:.2f} % vom Gewinn) · Hurdle erreicht: {w['hurdle_met']}")
    ae = american_vs_european()
    print(f"- American vs. European (2 Deals): Carry American nach Jahr 2 {fmt(ae['american_gp_year2'], 0)} · "
          f"Fondsgewinn {fmt(ae['fund_profit'], 0)} · erlaubt {fmt(ae['allowed'], 0)} · Clawback {fmt(ae['clawback'], 0)} · "
          f"Carry European {fmt(ae['european_gp'], 0)} (fällig in Jahr {', '.join(str(t) for t in ae['european_gp_by_year'])}) · "
          f"LP-Gewinn European {fmt(ae['european_pref_paid'], 0)}")

    print("\n## 3 LBO (USD Mio.)\n")
    for label, kw in [("Basisfall", {}), ("Multiple -2x", dict(m_out=8.0)), ("Nullwachstum", dict(g=0.0)),
                      ("Mehr Hebel 6.5x", dict(lev=6.5))]:
        r = lbo(**kw)
        print(f"- {label}: EV rein {r['ev0']:.1f} · Schulden {r['debt0']:.1f} · Equity rein {r['eq0']:.1f} · "
              f"EBITDA Exit {r['ebitda_t']:.3f} · EV Exit {r['ev_t']:.2f} · Schulden Exit {r['debt_t']:.1f} · "
              f"Equity raus {r['eq_t']:.2f} · Bridge {r['growth']:+.2f} / {r['multiple']:+.2f} / {r['delever']:+.2f} · "
              f"MOIC {r['moic']:.3f}x · IRR {r['irr'] * 100:.2f} %")

    print("\n## 4 Kennzahlen\n")
    te = timing_examples()
    print(f"- 2.0x in 3 Jahren: IRR {te['irr_2x_3y'] * 100:.2f} % · in 7 Jahren: {te['irr_2x_7y'] * 100:.2f} %")
    print(f"- Subscription Line: ohne {te['irr_no_line'] * 100:.2f} % (2.000x) · mit 1 Jahr Brücke zu 5 %: "
          f"{te['irr_with_line'] * 100:.2f} % ({te['moic_with_line']:.3f}x)")

    print("\n## 5 Credit, Secondaries, Evergreen, Pacing\n")
    for drop in (0.2, 0.5, 0.7):
        cs = capital_stack_loss(drop)
        print(f"- EV -{drop * 100:.0f} %: Verlust Equity {cs['Equity'] * 100:.1f} % · Mezzanine {cs['Mezzanine'] * 100:.1f} % · "
              f"Senior {cs['Senior'] * 100:.1f} %")
    print(f"- Kupon Basiszins 3.75 % + Spread 5.25 % = {coupon() * 100:.2f} % · Erwarteter Verlust PD 2 % x LGD 40 % = "
          f"{expected_loss() * 100:.2f} %")
    sd = secondary_discount()
    print(f"- Secondary zu 85 % des NAV, NAV +8 % p.a., 3 Jahre: MOIC {sd['moic']:.3f}x · IRR {sd['irr'] * 100:.2f} % "
          f"(zum NAV gekauft: {sd['irr_at_par'] * 100:.2f} %)")
    gt = gate()
    print(f"- Gate 5 %, Anträge 12 %: ausbezahlt {gt['paid'] * 100:.1f} % des NAV · Quote {gt['fill'] * 100:.2f} % · "
          f"Warteschlange {gt['queued'] * 100:.1f} %")
    pc = pacing()
    print("- Pacing, 6 x USD 400'000 Zusage, NAV-Aufbau Jahr 1..12: " + ", ".join(fmt(v, 0) for v in pc))


if __name__ == "__main__":
    main()
