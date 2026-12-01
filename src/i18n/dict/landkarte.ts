import { defineDict } from '../types';

/** Landkarte (module 01, §8.12): asset-class map, Public vs. Private, market treemap. */
export const landkarte = defineDict({
  de: {
    'lk.map.eyebrow': 'Landkarte der Private Markets',
    'lk.map.title': 'Equity oder Debt, Unternehmen oder Sachwerte',
    'lk.map.hint': 'Tippe auf ein Feld: Was steckt drin, und wo geht es weiter?',
    'lk.map.grid': 'Anlageklassen der Private Markets, zwei mal zwei Felder',
    'lk.map.equity': 'Equity',
    'lk.map.equitySub': 'Eigentum: Gewinn nach oben offen, zuletzt bezahlt',
    'lk.map.debt': 'Debt',
    'lk.map.debtSub': 'Kredit: Zins und Rückzahlung, zuerst bezahlt',
    'lk.map.company': 'Unternehmen',
    'lk.map.real': 'Sachwerte',
    'lk.map.cellContext': '{claim} · {underlying}: ',
    'lk.map.more': 'Mehr dazu',
    'lk.map.module': 'Modul {n}, Abschnitt {s}: {title}',
    'lk.cell.pe.title': 'Private Equity',
    'lk.cell.pe.profile':
      'Du kaufst Anteile an nicht kotierten Firmen: von jungen Start-ups (Venture) über wachsende Firmen (Growth) bis zur Übernahme ganzer Firmen (Buyout).',
    'lk.cell.credit.title': 'Private Credit',
    'lk.cell.credit.profile':
      'Ein Fonds leiht Firmen direkt Geld, ohne Bank dazwischen, und verdient an Zinsen; Senior steht im Rang vorne, Mezzanine dahinter.',
    'lk.cell.real-equity.title': 'Infrastruktur und Real Estate',
    'lk.cell.real-equity.profile':
      'Du besitzt Sachwerte wie Stromnetze, Häfen oder Gebäude und verdienst an Nutzungsentgelten, Mieten und Wertsteigerung.',
    'lk.cell.real-debt.title': 'Infrastructure und Real Estate Debt',
    'lk.cell.real-debt.profile':
      'Kredite, die mit Sachwerten besichert sind, etwa für den Bau eines Windparks oder die Finanzierung eines Bürogebäudes.',
    'lk.sub.venture': 'Venture',
    'lk.sub.growth': 'Growth',
    'lk.sub.buyout': 'Buyout',
    'lk.sub.directLending': 'Direct Lending',
    'lk.sub.mezzanine': 'Mezzanine',
    'lk.sub.infra': 'Infrastruktur',
    'lk.sub.realestate': 'Real Estate',
    'lk.sub.infraDebt': 'Infrastructure Debt',
    'lk.sub.reDebt': 'Real Estate Debt',

    'lk.pp.eyebrow': 'Public vs. Private',
    'lk.pp.title': 'Was du gewinnst und was du aufgibst',
    'lk.pp.toggle': 'Seite wählen',
    'lk.pp.public': 'Public · Börse',
    'lk.pp.private': 'Private · nicht kotiert',
    'lk.pp.list': 'Vergleich in sieben Punkten, Ansicht {side}',
    'lk.pp.note': 'Qualitativer Vergleich: typische Ausprägung, keine Marktdaten.',
    'lk.pp.dim.liquiditaet': 'Liquidität',
    'lk.pp.dim.bewertung': 'Bewertung',
    'lk.pp.dim.information': 'Information',
    'lk.pp.dim.gebuehren': 'Gebühren',
    'lk.pp.dim.zugang': 'Zugang',
    'lk.pp.dim.mindestbetraege': 'Mindestbeträge',
    'lk.pp.dim.kontrolle': 'Kontrolle',
    'lk.pp.liquiditaet.public': 'Kaufen und verkaufen an jedem Börsentag, zum aktuellen Kurs.',
    'lk.pp.liquiditaet.private':
      'Das Geld ist jahrelang gebunden. Früher raus geht nur über einen Verkauf am Secondary-Markt, oft mit Abschlag.',
    'lk.pp.bewertung.public':
      'Der Markt setzt jeden Tag einen Preis. Schwankungen siehst du sofort.',
    'lk.pp.bewertung.private':
      'Bewertet wird meist quartalsweise, mit Modellen und Vergleichen. Die Werte wirken ruhiger, als das Risiko ist: Bewertungsglättung.',
    'lk.pp.information.public':
      'Pflicht zur Offenlegung für alle: Quartalsberichte, Ad-hoc-Meldungen, Analysten.',
    'lk.pp.information.private':
      'Der GP sieht alles, du bekommst Berichte mit Verzögerung. Wissen ist ungleich verteilt.',
    'lk.pp.gebuehren.public': 'Tief, vor allem mit Indexfonds.',
    'lk.pp.gebuehren.private':
      'Hoch: Management Fee auf die Zusage plus Carried Interest auf den Gewinn.',
    'lk.pp.zugang.public': 'Für alle mit einem Depot.',
    'lk.pp.zugang.private':
      'Lange vor allem für Institutionelle; Privatanleger kommen über Evergreen-Fonds und Feeder dazu.',
    'lk.pp.mindestbetraege.public': 'Ab einer einzigen Aktie oder einem Fondsanteil.',
    'lk.pp.mindestbetraege.private':
      'Hohe Mindestzusagen in klassischen Fonds; tiefere Einstiege nur über spezielle Vehikel.',
    'lk.pp.kontrolle.public':
      'Viele kleine Aktionäre, wenig Einfluss. Das Management ist weit weg vom Eigentümer.',
    'lk.pp.kontrolle.private':
      'Der Fonds hält oft die Mehrheit, sitzt im Verwaltungsrat und kann das Management direkt führen.',
    'lk.pp.sketchTitle': 'Skizze: derselbe Wert, zwei Sichtweisen',
    'lk.pp.sketchPublic': 'Börsenkurs: täglich neu, springt',
    'lk.pp.sketchPrivate': 'Bewertung: quartalsweise, geglättet',
    'lk.pp.sketchLabel':
      'Skizze ohne Marktdaten: Der Börsenkurs schwankt täglich. Die quartalsweise Bewertung folgt ihm verzögert und glatter.',
    'lk.pp.sketchNote': 'Skizze, keine Marktdaten',

    'lk.tm.eyebrow': 'Marktgrösse',
    'lk.tm.title': 'Wie gross sind die Private Markets?',
    'lk.tm.empty': 'Quelle folgt',
    'lk.tm.emptyText':
      'Diese Grafik zeigt Zahlen erst mit belegter Quelle und Stand. Die Recherche läuft noch.',
    'lk.tm.total': 'Total {value}',
    'lk.tm.share': '{share} des Totals',
    'lk.tm.chartLabel': 'Treemap der Marktgrösse, {asOf}: {list}.',
    'lk.tm.tile': '{label}: {value}, {share}',
    'lk.tm.tileMore': ', {share}',
    'lk.tm.caption': 'Fläche proportional zum verwalteten Vermögen.',
    'lk.tm.source': 'Quelle',
    'lk.tm.sources': 'Quellen',
    'lk.tm.hint': 'Tippe auf eine Kachel für den Anteil.',
    'lk.tm.table': 'Werte als Tabelle',
    'lk.tm.tableCaption': 'Marktgrösse nach Segment',
    'lk.tm.col.segment': 'Segment',
    'lk.tm.col.value': 'Volumen',
    'lk.tm.col.share': 'Anteil',
    'lk.tm.col.asOf': 'Stand',
    'lk.tm.col.source': 'Quelle',
    'lk.tm.tableScroll': 'Tabelle (seitlich scrollbar)',
  },
  en: {
    'lk.map.eyebrow': 'Map of private markets',
    'lk.map.title': 'Equity or debt, companies or real assets',
    'lk.map.hint': 'Tap a field: what is inside, and where to go next?',
    'lk.map.grid': 'Asset classes of private markets, two by two fields',
    'lk.map.equity': 'Equity',
    'lk.map.equitySub': 'Ownership: open-ended gain, paid last',
    'lk.map.debt': 'Debt',
    'lk.map.debtSub': 'Lending: interest and repayment, paid first',
    'lk.map.company': 'Companies',
    'lk.map.real': 'Real assets',
    'lk.map.cellContext': '{claim} · {underlying}: ',
    'lk.map.more': 'Read more',
    'lk.map.module': 'Module {n}, section {s}: {title}',
    'lk.cell.pe.title': 'Private equity',
    'lk.cell.pe.profile':
      'You buy stakes in unlisted companies: from young start-ups (venture) via growing companies (growth) to taking over whole companies (buyout).',
    'lk.cell.credit.title': 'Private credit',
    'lk.cell.credit.profile':
      'A fund lends directly to companies, without a bank in between, and earns interest; senior ranks first, mezzanine behind it.',
    'lk.cell.real-equity.title': 'Infrastructure and real estate',
    'lk.cell.real-equity.profile':
      'You own real assets such as power grids, ports or buildings and earn usage fees, rents and value growth.',
    'lk.cell.real-debt.title': 'Infrastructure and real estate debt',
    'lk.cell.real-debt.profile':
      'Loans secured by real assets, for example to build a wind farm or to finance an office building.',
    'lk.sub.venture': 'Venture',
    'lk.sub.growth': 'Growth',
    'lk.sub.buyout': 'Buyout',
    'lk.sub.directLending': 'Direct lending',
    'lk.sub.mezzanine': 'Mezzanine',
    'lk.sub.infra': 'Infrastructure',
    'lk.sub.realestate': 'Real estate',
    'lk.sub.infraDebt': 'Infrastructure debt',
    'lk.sub.reDebt': 'Real estate debt',

    'lk.pp.eyebrow': 'Public vs. private',
    'lk.pp.title': 'What you gain and what you give up',
    'lk.pp.toggle': 'Choose a side',
    'lk.pp.public': 'Public · listed',
    'lk.pp.private': 'Private · unlisted',
    'lk.pp.list': 'Comparison in seven points, view {side}',
    'lk.pp.note': 'Qualitative comparison: typical features, not market data.',
    'lk.pp.dim.liquiditaet': 'Liquidity',
    'lk.pp.dim.bewertung': 'Valuation',
    'lk.pp.dim.information': 'Information',
    'lk.pp.dim.gebuehren': 'Fees',
    'lk.pp.dim.zugang': 'Access',
    'lk.pp.dim.mindestbetraege': 'Minimums',
    'lk.pp.dim.kontrolle': 'Control',
    'lk.pp.liquiditaet.public': 'Buy and sell on every trading day, at the current price.',
    'lk.pp.liquiditaet.private':
      'The money is locked up for years. Leaving early only works by selling on the secondary market, often at a discount.',
    'lk.pp.bewertung.public': 'The market sets a price every day. You see swings at once.',
    'lk.pp.bewertung.private':
      'Valuations are mostly quarterly, with models and comparables. The values look calmer than the risk is: appraisal smoothing.',
    'lk.pp.information.public':
      'Disclosure duties for everyone: quarterly reports, ad hoc announcements, analysts.',
    'lk.pp.information.private':
      'The GP sees everything, you get reports with a delay. Knowledge is unevenly spread.',
    'lk.pp.gebuehren.public': 'Low, especially with index funds.',
    'lk.pp.gebuehren.private':
      'High: management fee on commitments plus carried interest on the gain.',
    'lk.pp.zugang.public': 'Open to anyone with a brokerage account.',
    'lk.pp.zugang.private':
      'Long mostly for institutions; private investors join via evergreen funds and feeders.',
    'lk.pp.mindestbetraege.public': 'From a single share or fund unit.',
    'lk.pp.mindestbetraege.private':
      'High minimum commitments in classic funds; lower entry points only via special vehicles.',
    'lk.pp.kontrolle.public':
      'Many small shareholders, little influence. Management is far from the owner.',
    'lk.pp.kontrolle.private':
      'The fund often holds the majority, sits on the board and can steer management directly.',
    'lk.pp.sketchTitle': 'Sketch: the same value, two views',
    'lk.pp.sketchPublic': 'Share price: new every day, jumpy',
    'lk.pp.sketchPrivate': 'Valuation: quarterly, smoothed',
    'lk.pp.sketchLabel':
      'Sketch without market data: the share price moves daily. The quarterly valuation follows it with a lag and more smoothly.',
    'lk.pp.sketchNote': 'Sketch, not market data',

    'lk.tm.eyebrow': 'Market size',
    'lk.tm.title': 'How big are private markets?',
    'lk.tm.empty': 'Source to follow',
    'lk.tm.emptyText':
      'This chart only shows figures with a documented source and date. The research is still running.',
    'lk.tm.total': 'Total {value}',
    'lk.tm.share': '{share} of the total',
    'lk.tm.chartLabel': 'Treemap of market size, {asOf}: {list}.',
    'lk.tm.tile': '{label}: {value}, {share}',
    'lk.tm.tileMore': ', {share}',
    'lk.tm.caption': 'Area proportional to assets under management.',
    'lk.tm.source': 'Source',
    'lk.tm.sources': 'Sources',
    'lk.tm.hint': 'Tap a tile for its share.',
    'lk.tm.table': 'Values as a table',
    'lk.tm.tableCaption': 'Market size by segment',
    'lk.tm.col.segment': 'Segment',
    'lk.tm.col.value': 'Volume',
    'lk.tm.col.share': 'Share',
    'lk.tm.col.asOf': 'As of',
    'lk.tm.col.source': 'Source',
    'lk.tm.tableScroll': 'Table (scrolls sideways)',
  },
});
