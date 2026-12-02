import { defineDict } from '../types';

/** Risiko-Rendite-Karte (lab «risiko-rendite», §8.9): strategies, levels, profiles. */
export const riskreturn = defineDict({
  de: {
    'rr.title': 'Risiko-Rendite-Karte',
    'rr.eyebrow': 'Einordnung qualitativ · eigene Einschätzung',
    'rr.filter': 'Nach Familie filtern',
    'rr.filter.all': 'Alle',
    'rr.map': 'Karte der Strategien zum Antippen',
    'rr.chartLabel':
      'Qualitative Karte mit {n} Strategien: rechts mehr Illiquidität und Laufzeit, oben ein höheres Renditeziel. Ausgewählt: {name}, Illiquidität {illiq}, Renditeziel {ret}.',
    'rr.fieldLabel': '{family} {name}',
    'rr.axis.x': 'Illiquidität / Laufzeit',
    'rr.axis.y': 'Renditeziel',
    'rr.zone.low': 'niedrig',
    'rr.zone.mid': 'mittel',
    'rr.zone.high': 'hoch',
    'rr.band': 'Core → Opportunistic',
    'rr.empty':
      'Hier bleibt die Karte leer: Ein höheres Renditeziel gibt es nur mit mehr Bindung und mehr Risiko.',

    'rr.fam.pe': 'Private Equity',
    'rr.fam.credit': 'Private Credit',
    'rr.fam.infra': 'Infrastruktur',
    'rr.fam.re': 'Real Estate',
    'rr.fam.sec': 'Secondaries',
    'rr.famShort.pe': 'PE',
    'rr.famShort.credit': 'Credit',
    'rr.famShort.infra': 'Infra',
    'rr.famShort.re': 'RE',
    'rr.famShort.sec': 'Sec',

    'rr.level.low': 'niedrig',
    'rr.level.lowMid': 'niedrig bis mittel',
    'rr.level.mid': 'mittel',
    'rr.level.midHigh': 'mittel bis hoch',
    'rr.level.high': 'hoch',

    'rr.name.buyout': 'Buyout',
    'rr.name.growth': 'Growth',
    'rr.name.venture': 'Venture',
    'rr.name.credit-senior': 'Senior',
    'rr.name.credit-mezz': 'Mezzanine',
    'rr.name.infra-core': 'Core',
    'rr.name.infra-coreplus': 'Core-Plus',
    'rr.name.infra-valueadd': 'Value-add',
    'rr.name.infra-opp': 'Opportunistic',
    'rr.name.re-core': 'Core',
    'rr.name.re-coreplus': 'Core-Plus',
    'rr.name.re-valueadd': 'Value-add',
    'rr.name.re-opp': 'Opportunistic',
    'rr.name.secondaries': 'Secondaries',
    'rr.short.infra-opp': 'Opportun.',
    'rr.short.re-opp': 'Opportun.',

    'rr.full.buyout': 'Buyout',
    'rr.full.growth': 'Growth Equity',
    'rr.full.venture': 'Venture Capital',
    'rr.full.credit-senior': 'Private Credit Senior',
    'rr.full.credit-mezz': 'Private Credit Mezzanine',
    'rr.full.infra-core': 'Infrastruktur Core',
    'rr.full.infra-coreplus': 'Infrastruktur Core-Plus',
    'rr.full.infra-valueadd': 'Infrastruktur Value-add',
    'rr.full.infra-opp': 'Infrastruktur Opportunistic',
    'rr.full.re-core': 'Real Estate Core',
    'rr.full.re-coreplus': 'Real Estate Core-Plus',
    'rr.full.re-valueadd': 'Real Estate Value-add',
    'rr.full.re-opp': 'Real Estate Opportunistic',
    'rr.full.secondaries': 'Secondaries',

    'rr.card.illiq': 'Illiquidität',
    'rr.card.ret': 'Renditeziel',
    'rr.card.what': 'Was es ist',
    'rr.card.risks': 'Risikotreiber',
    'rr.card.liquidity': 'Liquidität',
    'rr.card.investors': 'Typische Investoren',
    'rr.card.atlas': 'Im GP-Atlas',
    'rr.card.atlasLead': 'Häuser, deren Profil diese Strategie nennt',
    'rr.card.atlasLeadCredit': 'Häuser mit einer Credit-Plattform im Profil',
    'rr.card.modules': 'Im Lernpfad',
    'rr.card.module': 'Modul {n} · {title}',
    'rr.card.note':
      'Einordnung qualitativ, eigene Einschätzung. Keine Renditezahlen, keine Empfehlung.',

    'rr.buyout.what':
      'Mehrheitsübernahme reifer, profitabler Firmen, oft zu einem guten Teil mit Kredit finanziert (LBO).',
    'rr.buyout.risks':
      'Hebel, Einstiegsbewertung, Exit-Multiple und die operative Umsetzung des Plans.',
    'rr.buyout.liquidity':
      'Closed-End-Fonds über rund ein Jahrzehnt; jede Firma bleibt einige Jahre im Portfolio.',
    'rr.buyout.investors':
      'Pensionskassen, Versicherungen, Staatsfonds, Stiftungen; zunehmend Privatanleger über Evergreen-Vehikel.',
    'rr.growth.what':
      'Minderheitsbeteiligungen an schnell wachsenden Firmen, die schon Umsatz haben; meist ohne Hebel.',
    'rr.growth.risks':
      'Das Wachstum bleibt aus, die Bewertung war zu hoch, als Minderheit wenig Kontrolle.',
    'rr.growth.liquidity':
      'Lange Bindung; der Exit hängt oft an einem Börsengang oder an einem strategischen Käufer.',
    'rr.growth.investors': 'Institutionelle Investoren, Family Offices und Crossover-Fonds.',
    'rr.venture.what':
      'Kapital für junge Firmen in frühen Finanzierungsrunden, von der Idee bis zum Marktdurchbruch.',
    'rr.venture.risks':
      'Viele Firmen scheitern; wenige grosse Treffer tragen den Fonds (Potenzgesetz).',
    'rr.venture.liquidity': 'Sehr lange Bindung; Exits kommen oft erst nach vielen Jahren.',
    'rr.venture.investors':
      'Stiftungen und Universitätsvermögen (Endowments), Family Offices, Dachfonds.',
    'rr.credit-senior.what':
      'Direkte Kredite an mittelgrosse Firmen, erstrangig besichert und meist variabel verzinst (Direct Lending).',
    'rr.credit-senior.risks':
      'Zahlungsausfall, schwächere Covenants, sinkende Zinsen drücken den Ertrag.',
    'rr.credit-senior.liquidity': 'Kürzer als Equity; laufende Zinsen bringen früh Geld zurück.',
    'rr.credit-senior.investors':
      'Versicherungen, Pensionskassen; zunehmend Privatanleger über Evergreen-Vehikel.',
    'rr.credit-mezz.what':
      'Nachrangige Finanzierung zwischen Senior-Kredit und Eigenkapital, oft mit PIK-Zins oder Optionen auf Eigenkapital.',
    'rr.credit-mezz.risks':
      'Steht im Rang hinter Senior: Nach dem Eigenkapital verliert Mezzanine als Nächstes.',
    'rr.credit-mezz.liquidity':
      'Mittlere Laufzeit; ein Teil des Zinses kommt oft erst am Ende (PIK).',
    'rr.credit-mezz.investors': 'Versicherungen, Pensionskassen, spezialisierte Credit-Fonds.',
    'rr.infra-core.what':
      'Bestehende, regulierte oder vertraglich gesicherte Anlagen: Netze, Versorger, Mautstrassen.',
    'rr.infra-core.risks': 'Regulierung, Zinsniveau und politische Eingriffe.',
    'rr.infra-core.liquidity': 'Sehr lange Haltedauer; oft offene Fonds mit begrenzten Rücknahmen.',
    'rr.infra-core.investors':
      'Pensionskassen und Versicherungen mit langfristigen Verpflichtungen.',
    'rr.infra-coreplus.what':
      'Core-nahe Anlagen mit etwas mehr Nachfrage- oder Marktrisiko, etwa Häfen, Flughäfen oder Rechenzentren.',
    'rr.infra-coreplus.risks':
      'Die Nachfrage schwankt mit der Wirtschaft; Verträge laufen aus; mehr Hebel.',
    'rr.infra-coreplus.liquidity': 'Lange Haltedauer in offenen oder geschlossenen Fonds.',
    'rr.infra-coreplus.investors': 'Pensionskassen, Versicherungen, Staatsfonds.',
    'rr.infra-valueadd.what':
      'Bestehende Anlagen ausbauen oder umbauen: neue Kapazität, Erweiterungen, bessere Abläufe.',
    'rr.infra-valueadd.risks': 'Bau- und Ausführungsrisiko, Kostenüberschreitungen, Nachfrage.',
    'rr.infra-valueadd.liquidity': 'Closed-End-Fonds, ähnlich wie Private Equity.',
    'rr.infra-valueadd.investors':
      'Institutionelle Investoren, die mehr Rendite als bei Core suchen.',
    'rr.infra-opp.what':
      'Neubauprojekte (Greenfield), Sondersituationen und Firmen mit infrastrukturnahen Geschäftsmodellen.',
    'rr.infra-opp.risks':
      'Bau, Bewilligung, Technologie und Markt; näher an Private Equity als an Core.',
    'rr.infra-opp.liquidity': 'Closed-End-Fonds; Erlöse erst nach Fertigstellung oder Verkauf.',
    'rr.infra-opp.investors':
      'Institutionelle Investoren mit einem Risikobudget wie für Private Equity.',
    'rr.re-core.what':
      'Vollvermietete, gut gelegene Gebäude mit langen Mietverträgen und wenig Hebel.',
    'rr.re-core.risks': 'Zinsniveau und Bewertungen, Leerstand bei einem Mieterwechsel.',
    'rr.re-core.liquidity':
      'Oft offene Fonds; Rücknahmen können in Stressphasen begrenzt werden (Gate).',
    'rr.re-core.investors': 'Pensionskassen, Versicherungen, Privatanleger über Immobilienfonds.',
    'rr.re-coreplus.what':
      'Gute Gebäude mit kleinem Verbesserungsbedarf: Neuvermietung, leichte Renovation, etwas mehr Hebel.',
    'rr.re-coreplus.risks':
      'Die Vermietung dauert länger als geplant; der Hebel verstärkt Wertschwankungen.',
    'rr.re-coreplus.liquidity': 'Offene oder geschlossene Fonds.',
    'rr.re-coreplus.investors': 'Pensionskassen und Versicherungen.',
    'rr.re-valueadd.what':
      'Gebäude mit Schwächen kaufen und aufwerten: Renovation, Umnutzung, Neuvermietung.',
    'rr.re-valueadd.risks': 'Bau- und Vermietungsrisiko, höherer Hebel, Zeitpunkt des Verkaufs.',
    'rr.re-valueadd.liquidity': 'Closed-End-Fonds; Erlöse erst nach Umbau und Verkauf.',
    'rr.re-valueadd.investors': 'Institutionelle Investoren und Family Offices.',
    'rr.re-opp.what':
      'Projektentwicklungen, notleidende Objekte, Sondersituationen und neue Märkte.',
    'rr.re-opp.risks': 'Entwicklungs-, Bewilligungs- und Marktrisiko, hoher Hebel.',
    'rr.re-opp.liquidity': 'Closed-End-Fonds mit langer Bindung; Rückflüsse kommen spät.',
    'rr.re-opp.investors': 'Institutionelle Investoren mit hohem Risikobudget.',
    'rr.secondaries.what':
      'Bestehende Fondsanteile von anderen LPs kaufen (LP-led) oder Firmen über Continuation Funds übernehmen (GP-led).',
    'rr.secondaries.risks':
      'Kaufpreis gegenüber dem NAV, Qualität der übernommenen Firmen, Konzentration bei GP-led.',
    'rr.secondaries.liquidity': 'Kürzere Restlaufzeit; die J-Kurve ist zum Teil schon durchlaufen.',
    'rr.secondaries.investors':
      'Pensionskassen, Versicherungen; zunehmend Privatanleger über Evergreen-Vehikel.',

    'rr.wys.pos': '{name} liegt bei Illiquidität «{illiq}» und Renditeziel «{ret}».',
    'rr.wys.rule':
      'Je weiter rechts ein Feld liegt, desto länger ist dein Geld gebunden. Je weiter oben, desto höher das Renditeziel und das Risiko.',
    'rr.wys.pe':
      'Private Equity liegt oben rechts: Von Buyout über Growth zu Venture steigt das Risiko, dass einzelne Firmen scheitern.',
    'rr.wys.credit':
      'Credit liegt links unten: Zinsen statt Wertsteigerung, kürzere Laufzeit. Mezzanine steht im Rang hinter Senior und verlangt deshalb mehr.',
    'rr.wys.infra':
      'Bei Infrastruktur bleibt die Bindung über alle Stufen lang. Von Core zu Opportunistic kommen Bau-, Entwicklungs- und Marktrisiko dazu.',
    'rr.wys.re':
      'Bei Real Estate steigt von Core bis Opportunistic beides: mehr Bau- und Vermietungsrisiko, mehr Hebel, längere Bindung.',
    'rr.wys.sec':
      'Secondaries liegen weiter links als Buyout: Du kaufst später in bestehende Fonds ein, das Geld kommt früher zurück.',
    'rr.wys.filter': 'Der Filter zeigt nur {family}; die übrigen Felder sind ausgegraut.',

    'rr.table.caption': 'Strategien auf der Karte (qualitativ, eigene Einschätzung)',
    'rr.table.strategy': 'Strategie',
    'rr.table.family': 'Familie',
    'rr.table.illiq': 'Illiquidität',
    'rr.table.ret': 'Renditeziel',
  },
  en: {
    'rr.title': 'Risk-return map',
    'rr.eyebrow': 'Qualitative placement · own assessment',
    'rr.filter': 'Filter by family',
    'rr.filter.all': 'All',
    'rr.map': 'Map of strategies to tap',
    'rr.chartLabel':
      'Qualitative map with {n} strategies: further right more illiquidity and duration, higher up a higher return target. Selected: {name}, illiquidity {illiq}, return target {ret}.',
    'rr.fieldLabel': '{family} {name}',
    'rr.axis.x': 'Illiquidity / duration',
    'rr.axis.y': 'Return target',
    'rr.zone.low': 'low',
    'rr.zone.mid': 'medium',
    'rr.zone.high': 'high',
    'rr.band': 'Core → opportunistic',
    'rr.empty':
      'The map stays empty here: a higher return target only comes with longer lock-up and more risk.',

    'rr.fam.pe': 'Private equity',
    'rr.fam.credit': 'Private credit',
    'rr.fam.infra': 'Infrastructure',
    'rr.fam.re': 'Real estate',
    'rr.fam.sec': 'Secondaries',
    'rr.famShort.pe': 'PE',
    'rr.famShort.credit': 'Credit',
    'rr.famShort.infra': 'Infra',
    'rr.famShort.re': 'RE',
    'rr.famShort.sec': 'Sec',

    'rr.level.low': 'low',
    'rr.level.lowMid': 'low to medium',
    'rr.level.mid': 'medium',
    'rr.level.midHigh': 'medium to high',
    'rr.level.high': 'high',

    'rr.name.buyout': 'Buyout',
    'rr.name.growth': 'Growth',
    'rr.name.venture': 'Venture',
    'rr.name.credit-senior': 'Senior',
    'rr.name.credit-mezz': 'Mezzanine',
    'rr.name.infra-core': 'Core',
    'rr.name.infra-coreplus': 'Core-plus',
    'rr.name.infra-valueadd': 'Value-add',
    'rr.name.infra-opp': 'Opportunistic',
    'rr.name.re-core': 'Core',
    'rr.name.re-coreplus': 'Core-plus',
    'rr.name.re-valueadd': 'Value-add',
    'rr.name.re-opp': 'Opportunistic',
    'rr.name.secondaries': 'Secondaries',
    'rr.short.infra-opp': 'Opportun.',
    'rr.short.re-opp': 'Opportun.',

    'rr.full.buyout': 'Buyout',
    'rr.full.growth': 'Growth equity',
    'rr.full.venture': 'Venture capital',
    'rr.full.credit-senior': 'Private credit senior',
    'rr.full.credit-mezz': 'Private credit mezzanine',
    'rr.full.infra-core': 'Infrastructure core',
    'rr.full.infra-coreplus': 'Infrastructure core-plus',
    'rr.full.infra-valueadd': 'Infrastructure value-add',
    'rr.full.infra-opp': 'Infrastructure opportunistic',
    'rr.full.re-core': 'Real estate core',
    'rr.full.re-coreplus': 'Real estate core-plus',
    'rr.full.re-valueadd': 'Real estate value-add',
    'rr.full.re-opp': 'Real estate opportunistic',
    'rr.full.secondaries': 'Secondaries',

    'rr.card.illiq': 'Illiquidity',
    'rr.card.ret': 'Return target',
    'rr.card.what': 'What it is',
    'rr.card.risks': 'Risk drivers',
    'rr.card.liquidity': 'Liquidity',
    'rr.card.investors': 'Typical investors',
    'rr.card.atlas': 'In the GP atlas',
    'rr.card.atlasLead': 'Houses whose profile names this strategy',
    'rr.card.atlasLeadCredit': 'Houses with a credit platform in their profile',
    'rr.card.modules': 'In the learning path',
    'rr.card.module': 'Module {n} · {title}',
    'rr.card.note': 'Qualitative placement, own assessment. No return figures, no recommendation.',

    'rr.buyout.what':
      'Majority takeover of mature, profitable companies, often financed largely with debt (LBO).',
    'rr.buyout.risks':
      'Leverage, entry valuation, exit multiple and the operational execution of the plan.',
    'rr.buyout.liquidity':
      'Closed-end funds over about a decade; each company stays in the portfolio for some years.',
    'rr.buyout.investors':
      'Pension funds, insurers, sovereign wealth funds, foundations; increasingly private investors via evergreen vehicles.',
    'rr.growth.what':
      'Minority stakes in fast-growing companies that already have revenue; usually without leverage.',
    'rr.growth.risks':
      'Growth fails to come, the valuation was too high, little control as a minority.',
    'rr.growth.liquidity': 'Long lock-up; the exit often depends on an IPO or a strategic buyer.',
    'rr.growth.investors': 'Institutional investors, family offices and crossover funds.',
    'rr.venture.what':
      'Capital for young companies in early funding rounds, from the idea to the market breakthrough.',
    'rr.venture.risks': 'Many companies fail; a few big winners carry the fund (power law).',
    'rr.venture.liquidity': 'Very long lock-up; exits often come only after many years.',
    'rr.venture.investors':
      'Foundations and university endowments, family offices, funds of funds.',
    'rr.credit-senior.what':
      'Direct loans to mid-sized companies, senior secured and mostly floating rate (direct lending).',
    'rr.credit-senior.risks': 'Defaults, weaker covenants, falling rates reduce the income.',
    'rr.credit-senior.liquidity': 'Shorter than equity; ongoing interest returns money early.',
    'rr.credit-senior.investors':
      'Insurers, pension funds; increasingly private investors via evergreen vehicles.',
    'rr.credit-mezz.what':
      'Subordinated financing between senior debt and equity, often with PIK interest or equity options.',
    'rr.credit-mezz.risks': 'Ranks behind senior: after equity, mezzanine is next to lose.',
    'rr.credit-mezz.liquidity':
      'Medium term; part of the interest often comes only at the end (PIK).',
    'rr.credit-mezz.investors': 'Insurers, pension funds, specialised credit funds.',
    'rr.infra-core.what': 'Existing, regulated or contracted assets: grids, utilities, toll roads.',
    'rr.infra-core.risks': 'Regulation, interest rates and political intervention.',
    'rr.infra-core.liquidity':
      'Very long holding periods; often open-ended funds with limited redemptions.',
    'rr.infra-core.investors': 'Pension funds and insurers with long-term liabilities.',
    'rr.infra-coreplus.what':
      'Near-core assets with somewhat more demand or market risk, such as ports, airports or data centres.',
    'rr.infra-coreplus.risks': 'Demand moves with the economy; contracts expire; more leverage.',
    'rr.infra-coreplus.liquidity': 'Long holding periods in open-ended or closed-end funds.',
    'rr.infra-coreplus.investors': 'Pension funds, insurers, sovereign wealth funds.',
    'rr.infra-valueadd.what':
      'Expanding or converting existing assets: new capacity, extensions, better operations.',
    'rr.infra-valueadd.risks': 'Construction and execution risk, cost overruns, demand.',
    'rr.infra-valueadd.liquidity': 'Closed-end funds, similar to private equity.',
    'rr.infra-valueadd.investors': 'Institutional investors looking for more return than core.',
    'rr.infra-opp.what':
      'New-build projects (greenfield), special situations and companies with infrastructure-like business models.',
    'rr.infra-opp.risks':
      'Construction, permits, technology and market; closer to private equity than to core.',
    'rr.infra-opp.liquidity': 'Closed-end funds; proceeds only after completion or sale.',
    'rr.infra-opp.investors': 'Institutional investors with a risk budget like for private equity.',
    'rr.re-core.what': 'Fully let, well-located buildings with long leases and little leverage.',
    'rr.re-core.risks': 'Interest rates and valuations, vacancy when a tenant leaves.',
    'rr.re-core.liquidity': 'Often open-ended funds; redemptions can be limited in stress (gate).',
    'rr.re-core.investors': 'Pension funds, insurers, private investors via property funds.',
    'rr.re-coreplus.what':
      'Good buildings with small improvements to make: re-letting, light refurbishment, a bit more leverage.',
    'rr.re-coreplus.risks': 'Letting takes longer than planned; leverage amplifies value swings.',
    'rr.re-coreplus.liquidity': 'Open-ended or closed-end funds.',
    'rr.re-coreplus.investors': 'Pension funds and insurers.',
    'rr.re-valueadd.what':
      'Buying buildings with weaknesses and upgrading them: refurbishment, change of use, re-letting.',
    'rr.re-valueadd.risks': 'Construction and letting risk, higher leverage, timing of the sale.',
    'rr.re-valueadd.liquidity': 'Closed-end funds; proceeds only after works and sale.',
    'rr.re-valueadd.investors': 'Institutional investors and family offices.',
    'rr.re-opp.what': 'Developments, distressed assets, special situations and new markets.',
    'rr.re-opp.risks': 'Development, permit and market risk, high leverage.',
    'rr.re-opp.liquidity': 'Closed-end funds with long lock-up; cash comes back late.',
    'rr.re-opp.investors': 'Institutional investors with a high risk budget.',
    'rr.secondaries.what':
      'Buying existing fund stakes from other LPs (LP-led) or taking over companies via continuation funds (GP-led).',
    'rr.secondaries.risks':
      'Price versus NAV, quality of the acquired companies, concentration in GP-led deals.',
    'rr.secondaries.liquidity': 'Shorter remaining life; part of the J-curve is already behind.',
    'rr.secondaries.investors':
      'Pension funds, insurers; increasingly private investors via evergreen vehicles.',

    'rr.wys.pos': '{name} sits at illiquidity «{illiq}» and return target «{ret}».',
    'rr.wys.rule':
      'The further right a field, the longer your money is locked up. The higher up, the higher the return target and the risk.',
    'rr.wys.pe':
      'Private equity sits top right: from buyout via growth to venture the risk that single companies fail rises.',
    'rr.wys.credit':
      'Credit sits bottom left: interest instead of value growth, shorter terms. Mezzanine ranks behind senior and therefore asks for more.',
    'rr.wys.infra':
      'In infrastructure the lock-up stays long at every stage. From core to opportunistic, construction, development and market risk are added.',
    'rr.wys.re':
      'In real estate both rise from core to opportunistic: more construction and letting risk, more leverage, longer lock-up.',
    'rr.wys.sec':
      'Secondaries sit further left than buyout: you buy into existing funds later, so the money comes back sooner.',
    'rr.wys.filter': 'The filter shows only {family}; the other fields are greyed out.',

    'rr.table.caption': 'Strategies on the map (qualitative, own assessment)',
    'rr.table.strategy': 'Strategy',
    'rr.table.family': 'Family',
    'rr.table.illiq': 'Illiquidity',
    'rr.table.ret': 'Return target',
  },
});
