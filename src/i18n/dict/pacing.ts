import { defineDict } from '../types';

/** Strings of the lab «pacing»: Pacing-Planer (§8.8). */
export const pacing = defineDict({
  de: {
    'pc.title': 'Pacing-Planer',
    'pc.eyebrow': 'Programm mit {n} Jahrgängen · Beispielportfolio',
    'pc.scenarios': 'Szenarien',
    'pc.sc.basis': 'Basis',
    'pc.sc.basis.title': 'Zusage {commit} pro Jahr, Ziel {target}',
    'pc.sc.over': 'Zu viel zugesagt',
    'pc.sc.over.title': 'Doppelt so viel zusagen: {commit} pro Jahr',
    'pc.sc.vorsichtig': 'Zu vorsichtig',
    'pc.sc.vorsichtig.title': 'Halb so viel zusagen: {commit} pro Jahr',
    'pc.sc.korrektur': 'Börsenkorrektur',
    'pc.sc.korrektur.title': 'Basis mit Korrektur {drop} in {year}',

    'pc.portfolio': 'Portfoliogrösse',
    'pc.target': 'Zielquote Private Markets',
    'pc.growth': 'Wachstum übriges Portfolio p.a.',
    'pc.commit': 'Jährliche Zusage',
    'pc.commitHint': '{rate} des Start-Portfolios pro Jahr',
    'pc.solve': 'Zusage für Zielquote berechnen',
    'pc.solved': 'Gerechnet ohne Börsenkorrektur: Die Spitze der Quote trifft {target}.',
    'pc.unreachable': 'Zielquote {target} nicht erreichbar',
    'pc.shock': 'Börsenkorrektur {drop}',
    'pc.shockYear': 'Jahr der Korrektur',

    'pc.kpis': 'Ergebnisse des Pacing-Planers',
    'pc.kpi.peak': 'Spitzenquote',
    'pc.kpi.peakSub': '{year} · Ziel {target}',
    'pc.kpi.last': 'Quote in {year}',
    'pc.kpi.lastSub': 'NAV {nav}',
    'pc.kpi.commit': 'Jährliche Zusage, USD Mio.',
    'pc.kpi.commitSub': '{rate} des Portfolios',
    'pc.kpi.unfunded': 'Offene Zusagen, Spitze, USD Mio.',
    'pc.kpi.unfundedSub': '{year}',

    'pc.aria':
      'Pacing-Planer: Zusage {commit} pro Jahr über {n} Jahre. Spitzenquote {peak} in {year}, Ziel {target}, Quote in {lastYear} {last}. NAV des Programms bis {nav}, offene Zusagen bis {unfunded}',
    'pc.ariaShock': 'Börsenkorrektur {drop} in {year}: Die Quote springt um {jump} auf {share}.',
    'pc.ariaStrip':
      'Quote Private Markets pro Jahr gegen das Ziel {target}: Spitze {peak} in {year}, am Ende {last}.',
    'pc.chartTitle': 'NAV des Programms nach Jahrgang, in USD Mio.',
    'pc.stripTitle': 'Quote Private Markets',
    'pc.end.nav': 'NAV',
    'pc.end.target': 'Ziel',
    'pc.end.unfunded': 'Offen',
    'pc.shockLabel': 'Korrektur {drop}',
    'pc.jumpLabel': '{jump} ohne Kauf',
    'pc.peakLabel': 'Spitze {peak}',
    'pc.targetLabel': 'Ziel {target}',
    'pc.legend': 'Legende',
    'pc.lg.vintages': 'NAV nach Jahrgang (J1 unten)',
    'pc.lg.target': 'Zielquote als Betrag',
    'pc.lg.unfunded': 'Offene Zusagen',
    'pc.lg.share': 'Quote',
    'pc.lg.ghost': 'ohne Korrektur',
    'pc.lg.over': 'über dem Ziel',

    'pc.caption': 'Pacing-Plan pro Jahr. Beträge in USD.',
    'pc.th.year': 'Jahr',
    'pc.th.calls': 'Abrufe',
    'pc.th.dists': 'Ausschüttungen',
    'pc.th.nav': 'NAV Programm',
    'pc.th.unfunded': 'Offene Zusagen',
    'pc.th.other': 'Übriges Portfolio',
    'pc.th.total': 'Total',
    'pc.th.share': 'Quote',
    'pc.th.targetAmt': 'Ziel als Betrag',
    'pc.shockRow': 'Korrektur',

    'pc.see.over':
      'Die Quote steigt bis {peak} in {year}: über dem Ziel von {target}. Mit {commit} pro Jahr sagst du zu viel zu. Probier «Zusage für Zielquote berechnen».',
    'pc.see.under':
      'Die Quote erreicht höchstens {peak} in {year}: unter dem Ziel von {target}. Mit {commit} pro Jahr bist du zu vorsichtig.',
    'pc.see.on': 'Die Spitze der Quote trifft das Ziel: {peak} in {year}, Ziel {target}.',
    'pc.see.overShock':
      'Mit der Korrektur steigt die Quote bis {peak} in {year}: über dem Ziel von {target}. Ohne Korrektur wären es {without}.',
    'pc.see.ramp':
      'Zusagen wirken verzögert: Der GP ruft das Geld über Jahre ab, und die ersten Jahrgänge zahlen schon zurück. Die offenen Zusagen erreichen {unfunded} in {year}: Diese Liquidität musst du bereithalten.',
    'pc.see.shock':
      'Die Korrektur ({drop}) in {year} trifft nur das übrige Portfolio. Die Quote springt um {jump} auf {share}, obwohl du nichts gekauft hast: der Denominator-Effekt.',
    'pc.see.shockHint':
      'Schalte die Börsenkorrektur ({drop}) ein: Die Quote springt, ohne dass du etwas kaufst.',
  },
  en: {
    'pc.title': 'Pacing planner',
    'pc.eyebrow': 'Programme with {n} vintages · example portfolio',
    'pc.scenarios': 'Scenarios',
    'pc.sc.basis': 'Base',
    'pc.sc.basis.title': 'Commit {commit} per year, target {target}',
    'pc.sc.over': 'Committed too much',
    'pc.sc.over.title': 'Commit twice as much: {commit} per year',
    'pc.sc.vorsichtig': 'Too cautious',
    'pc.sc.vorsichtig.title': 'Commit half as much: {commit} per year',
    'pc.sc.korrektur': 'Market correction',
    'pc.sc.korrektur.title': 'Base with a correction of {drop} in {year}',

    'pc.portfolio': 'Portfolio size',
    'pc.target': 'Target private markets share',
    'pc.growth': 'Growth of the rest p.a.',
    'pc.commit': 'Annual commitment',
    'pc.commitHint': '{rate} of the start portfolio per year',
    'pc.solve': 'Solve commitment for the target',
    'pc.solved': 'Solved without a market correction: the peak share hits {target}.',
    'pc.unreachable': 'Target share {target} not reachable',
    'pc.shock': 'Market correction {drop}',
    'pc.shockYear': 'Year of the correction',

    'pc.kpis': 'Results of the pacing planner',
    'pc.kpi.peak': 'Peak share',
    'pc.kpi.peakSub': '{year} · target {target}',
    'pc.kpi.last': 'Share in {year}',
    'pc.kpi.lastSub': 'NAV {nav}',
    'pc.kpi.commit': 'Annual commitment, USD m',
    'pc.kpi.commitSub': '{rate} of the portfolio',
    'pc.kpi.unfunded': 'Unfunded commitments, peak, USD m',
    'pc.kpi.unfundedSub': '{year}',

    'pc.aria':
      'Pacing planner: commitment {commit} per year for {n} years. Peak share {peak} in {year}, target {target}, share in {lastYear} {last}. Programme NAV up to {nav}, unfunded commitments up to {unfunded}',
    'pc.ariaShock': 'Market correction {drop} in {year}: the share jumps by {jump} to {share}.',
    'pc.ariaStrip':
      'Private markets share per year against the target {target}: peak {peak} in {year}, {last} at the end.',
    'pc.chartTitle': 'Programme NAV by vintage, in USD m',
    'pc.stripTitle': 'Private markets share',
    'pc.end.nav': 'NAV',
    'pc.end.target': 'Target',
    'pc.end.unfunded': 'Unfunded',
    'pc.shockLabel': 'Correction {drop}',
    'pc.jumpLabel': '{jump} without buying',
    'pc.peakLabel': 'Peak {peak}',
    'pc.targetLabel': 'Target {target}',
    'pc.legend': 'Legend',
    'pc.lg.vintages': 'NAV by vintage (Y1 at the bottom)',
    'pc.lg.target': 'Target share as an amount',
    'pc.lg.unfunded': 'Unfunded commitments',
    'pc.lg.share': 'Share',
    'pc.lg.ghost': 'without correction',
    'pc.lg.over': 'above target',

    'pc.caption': 'Pacing plan per year. Amounts in USD.',
    'pc.th.year': 'Year',
    'pc.th.calls': 'Capital calls',
    'pc.th.dists': 'Distributions',
    'pc.th.nav': 'Programme NAV',
    'pc.th.unfunded': 'Unfunded',
    'pc.th.other': 'Rest of portfolio',
    'pc.th.total': 'Total',
    'pc.th.share': 'Share',
    'pc.th.targetAmt': 'Target as amount',
    'pc.shockRow': 'Correction',

    'pc.see.over':
      'The share rises to {peak} in {year}: above the target of {target}. With {commit} per year you commit too much. Try «Solve commitment for the target».',
    'pc.see.under':
      'The share peaks at {peak} in {year}: below the target of {target}. With {commit} per year you are too cautious.',
    'pc.see.on': 'The peak share hits the target: {peak} in {year}, target {target}.',
    'pc.see.overShock':
      'With the correction the share rises to {peak} in {year}: above the target of {target}. Without it, it would be {without}.',
    'pc.see.ramp':
      'Commitments work with a delay: the GP calls the money over years, and the first vintages already pay back. Unfunded commitments reach {unfunded} in {year}: you must keep this liquidity ready.',
    'pc.see.shock':
      'The correction ({drop}) in {year} hits only the rest of the portfolio. The share jumps by {jump} to {share}, although you bought nothing: the denominator effect.',
    'pc.see.shockHint':
      'Switch on the market correction ({drop}): the share jumps without you buying anything.',
  },
});
