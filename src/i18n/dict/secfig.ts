import { defineDict } from '../types';

/** Section figures (src/components/figures/sec): light sketches inside the reading column. */
export const secfig = defineDict({
  de: {
    'sf.eyebrow': 'Skizze · {sec}',
    'sf.see': 'Du solltest sehen:',
    'sf.table': 'Werte als Tabelle',
    'sf.text': 'Ablauf als Text',
    'sf.lp': 'LP',
    'sf.gp': 'GP',

    /* 05/2 Vier Becken */
    'becken.title': 'Vier Becken: Wohin der Exit-Erlös fliesst',
    'becken.legend': 'Brutto-Multiple des Deals',
    'becken.legendShort': 'Multiple',
    'becken.st0': 'Hurdle verfehlt',
    'becken.st1': 'Catch-up läuft',
    'becken.st2': 'Basisfall',
    'becken.st3': 'Home-Run',
    'becken.roc': 'Kapital zurück',
    'becken.pref': 'Hurdle',
    'becken.cu': 'Catch-up',
    'becken.split': 'Split',
    'becken.rule.roc': 'alles an die LP',
    'becken.rule.pref': '{hurdle} p.a. an LP',
    'becken.rule.cu': '{cu} an GP',
    'becken.rule.split': '{lp} LP · {carry} GP',
    'becken.label':
      'Vier Becken als Treppe. Basisfall {moic}, Erlös {proceeds}: Kapital zurück {roc} an die LP, Hurdle {pref} an die LP, Catch-up {cu} an den GP, Split {lpSplit} an die LP und {gpSplit} an den GP.',
    'becken.see0':
      'Das Geld reicht nur für Becken 1 und einen Teil von Becken 2. Die Hurdle ist nicht voll, der GP bekommt nichts.',
    'becken.see1':
      'Kapital und Hurdle sind gedeckt. Jetzt geht jeder weitere Dollar an den GP, bis er seinen Carry-Anteil aufgeholt hat. Der Split ist noch leer.',
    'becken.see2':
      'Becken 1 bis 3 sind voll. Erst der Überlauf aus der Hurdle füllt den Catch-up des GP, der Rest wird im Split geteilt.',
    'becken.see3':
      'Die ersten drei Becken bleiben gleich voll. Jeder zusätzliche Dollar landet im Split.',
    'becken.th.tier': 'Stufe',
    'becken.empty': 'leer',

    /* 02/3 Zusage-Speicher */
    'commit.title': 'Deine Zusage als Speicher',
    'commit.legend': 'Stand nach Fondsjahr',
    'commit.legendShort': 'Jahr',
    'commit.invested': 'investiert',
    'commit.fees': 'Fees',
    'commit.open': 'offene Zusage (Dry Powder)',
    'commit.openShort': 'offen',
    'commit.pic': 'abgerufen',
    'commit.calls': 'Abruf pro Jahr',
    'commit.total': 'Zusage {amount}',
    'commit.label':
      'Balken der Zusage von {commitment} nach Jahr 3: {invested} investiert, {fees} Fees, {open} offene Zusage. Die Abrufe sind in Jahr 1 bis 3 gleich gross und werden danach kleiner.',
    'commit.see':
      'Abgerufen ist nicht gleich investiert: Ein Teil jedes Abrufs geht als Fee weg. Und der gestrichelte Rest ist noch gar nicht bezahlt.',
    'commit.th.year': 'Jahr',

    /* 04/1 Kaufpreis-Stapel */
    'stack.title': 'Der Kaufpreis als Stapel aus Jahresgewinnen',
    'stack.ebitda': 'EBITDA',
    'stack.block': 'ein Jahres-EBITDA',
    'stack.times': 'mal Multiple {m}',
    'stack.ev': 'Enterprise Value',
    'stack.debt': 'Schulden',
    'stack.equity': 'Equity des Fonds',
    'stack.house.debt': 'wie die Hypothek',
    'stack.house.equity': 'wie die Eigenmittel',
    'stack.debtNote': '{lev} EBITDA · {share}',
    'stack.equityNote': '{share} des Kaufpreises',
    'stack.label':
      'Säule aus {n} EBITDA-Blöcken zu je {ebitda}: Enterprise Value {ev}. Die unteren {d} Blöcke sind Schulden ({debt}), die oberen sind die Equity des Fonds ({equity}, {share}).',
    'stack.see':
      'Der Multiple zählt, wie viele Jahresgewinne der Käufer bezahlt. Die Schulden tragen den unteren Teil, der Fonds bringt nur den oberen selbst mit.',

    /* 04/2 Hebel-Puffer */
    'lever.title': 'Gleicher Unternehmenswert, anderer Hebel',
    'lever.legend': 'Szenario',
    'lever.st0': 'Basisfall',
    'lever.st1': 'Abschwung',
    'lever.lev': 'Leverage {lev}',
    'lever.buffer': 'Puffer {b}',
    'lever.debt': 'Schulden',
    'lever.equity': 'Equity',
    'lever.gain': 'Wertzuwachs',
    'lever.loss': 'Wertverlust',
    'lever.evLine': 'EV beim Exit {ev} ({chg})',
    'lever.ev0': 'EV beim Kauf {ev}',
    'lever.eqChange': 'Equity',
    'lever.label':
      'Drei Säulen mit gleichem Unternehmenswert und Leverage {l0}, {l5} und {l65}. Puffer {b0}, {b5} und {b65}. Im Abschwung fällt der Unternehmenswert um {evDown}, die Equity um {d0}, {d5} und {d65}. Im Basisfall steigt sie um {u0}, {u5} und {u65}.',
    'lever.see0':
      'Der Zuwachs ist für alle drei gleich hoch. Weil die Equity rechts kleiner ist, wird daraus ein grösserer Prozentsatz.',
    'lever.see1':
      'Der Verlust frisst sich von oben in die Equity. Je dünner die Equity-Schicht, desto grösser der Anteil, der weg ist.',
    'lever.th.lev': 'Leverage',

    /* 05/1 Wohin der Gewinn geht */
    'split.title': 'Wohin der Bruttogewinn geht',
    'split.gross': 'Bruttogewinn {amount}',
    'split.lp': 'LP: dein Nettogewinn',
    'split.carry': 'GP: Carried Interest',
    'split.fees': 'GP: Management Fees',
    'split.gp': 'GP zusammen {pct}',
    'split.rate': 'Carry-Satz {pct}',
    'split.label':
      'Balken des Bruttogewinns von {gross}: LP-Nettogewinn {lp} ({lpPct}), Carry {carry} ({carryPct}), Fees {fees} ({feesPct}). Fee und Carry zusammen {gpPct}.',
    'split.see':
      'Der GP bekommt mehr als den Carry-Satz: Zum Carry kommen die Fees, die auch in schlechten Jahren laufen.',
    'split.th.who': 'Wer',
    'split.th.amount': 'Betrag',
    'split.th.share': 'Anteil',

    /* 07/1 Potenzgesetz */
    'power.title': 'Zehn Firmen, ein Treffer',
    'power.legend': 'Portfolio',
    'power.st0': 'mit Treffer',
    'power.st1': 'ohne Treffer',
    'power.loss': 'Totalverlust',
    'power.back': 'Geld zurück',
    'power.good': 'Solider Exit',
    'power.top': 'Grosser Treffer',
    'power.firms': 'Je {ticket} in eine Firma',
    'power.flows': 'Rückfluss nach Ergebnis',
    'power.invested': 'eingesetzt {amount}',
    'power.moic': 'Portfolio {moic}',
    'power.label':
      'Zehn Kacheln, je eine Firma: {loss} Totalverluste, {back} mit Geld zurück, {good} solide Exits, {top} grosser Treffer. Der Treffer bringt {topShare} des Rückflusses von {proceeds}. Portfolio {moic}, ohne den Treffer {without}.',
    'power.see0':
      'Eine einzige Kachel liefert den grössten Teil des Balkens. Die Hälfte der Firmen bringt gar nichts zurück.',
    'power.see1':
      'Ohne den einen Treffer reicht der Rückfluss nicht einmal für das eingesetzte Geld.',
    'power.th.group': 'Ergebnis',
    'power.th.count': 'Firmen',
    'power.th.proceeds': 'Rückfluss',
    'power.th.share': 'Anteil',

    /* 08/3 Renditetreppe */
    'stairs.title': 'Vom Basiszins zur Netto-Rendite',
    'stairs.base': 'Basiszins',
    'stairs.spread': 'Spread',
    'stairs.coupon': 'Kupon',
    'stairs.fee': 'Fee pro Jahr',
    'stairs.el': 'Erwarteter Verlust',
    'stairs.net': 'Netto-Rendite',
    'stairs.elNote': 'PD {pd} × LGD {lgd}',
    'stairs.feeNote': 'verteilt auf {years}',
    'stairs.label':
      'Brückendiagramm pro Jahr: Basiszins {base} plus Spread {spread} ergibt den Kupon {coupon}. Plus Fee {fee}, minus erwarteter Verlust {el}, ergibt die Netto-Rendite {net}.',
    'stairs.see':
      'Der erwartete Verlust ist eine kleine Stufe nach unten, aber er kommt jedes Jahr. Die Fee hebt die Rendite nur, weil sie über die Laufzeit verteilt wird.',
    'stairs.th.item': 'Posten',
    'stairs.th.pa': 'pro Jahr',

    /* 10/3 Denominator-Effekt */
    'denom.title': 'Die Quote steigt, ohne dass du kaufst',
    'denom.legend': 'Rückgang der Börse',
    'denom.legendShort': 'Börse',
    'denom.before': 'vorher',
    'denom.after': 'nach dem Rückgang',
    'denom.pm': 'Private Markets',
    'denom.rest': 'Börse',
    'denom.per100': 'pro 100 Portfolio',
    'denom.total': 'Portfolio {v}',
    'denom.share': 'Quote {v}',
    'denom.target': 'Ziel {v}',
    'denom.label':
      'Zwei Balken pro 100 Portfolio. Vorher {pm} privat und {rest} Börse, Quote {before}. Nach einem Rückgang der Börse um {drop}: Börse {restAfter}, Portfolio {total}, Quote {after}.',
    'denom.see':
      'Der private Block bleibt gleich gross. Weil der Rest schrumpft, nimmt er im kleineren Portfolio mehr Platz ein.',
    'denom.th.drop': 'Börse',

    /* 09/2 GP-led */
    'gpled.title': 'So läuft ein GP-led Secondary',
    'gpled.old': 'Alter Fonds',
    'gpled.oldNote': 'Laufzeit fast vorbei',
    'gpled.new': 'Continuation Fund',
    'gpled.newNote': 'neue Fee, neuer Carry',
    'gpled.buyers': 'Secondary-Käufer',
    'gpled.buyersNote': 'Lead Investor verhandelt den Preis',
    'gpled.firm': 'Firma',
    'gpled.gp': 'GP',
    'gpled.gpNote': 'auf beiden Seiten',
    'gpled.cash': 'Verkaufen: Cash',
    'gpled.roll': 'Mitgehen: Roll-over',
    'gpled.lps': 'LPs des alten Fonds',
    'gpled.money': 'Geld',
    'gpled.sale': 'Kauf der Firma',
    'gpled.conflict': 'Konflikt',
    'gpled.label':
      'Schema in fünf Schritten: Der alte Fonds hält eine Firma. Der GP gründet einen Continuation Fund, Secondary-Käufer bringen Geld. Der Continuation Fund kauft die Firma. Jede LP wählt Cash oder Roll-over. Der GP sitzt auf beiden Seiten.',
    'gpled.see':
      'Die Firma wechselt nur den Fonds, der GP bleibt derselbe. Darum braucht der Preis Schutz: Er verkauft und kauft zugleich.',
    'gpled.s1': 'Der alte Fonds endet bald, die Firma braucht noch Zeit.',
    'gpled.s2': 'Der GP gründet den Continuation Fund, Secondary-Käufer bringen das Geld.',
    'gpled.s3': 'Der Continuation Fund kauft die Firma vom alten Fonds.',
    'gpled.s4': 'Jede LP wählt: Cash oder Roll-over.',
    'gpled.s5': 'Der GP führt die Firma weiter, mit neuer Fee und neuem Carry.',
  },
  en: {
    'sf.eyebrow': 'Sketch · {sec}',
    'sf.see': 'What you should see:',
    'sf.table': 'Values as a table',
    'sf.text': 'Steps as text',
    'sf.lp': 'LP',
    'sf.gp': 'GP',

    'becken.title': 'Four basins: where the exit proceeds flow',
    'becken.legend': 'Gross multiple of the deal',
    'becken.legendShort': 'Multiple',
    'becken.st0': 'Hurdle missed',
    'becken.st1': 'Catch-up running',
    'becken.st2': 'Base case',
    'becken.st3': 'Home run',
    'becken.roc': 'Return of capital',
    'becken.pref': 'Hurdle',
    'becken.cu': 'Catch-up',
    'becken.split': 'Split',
    'becken.rule.roc': 'all to the LP',
    'becken.rule.pref': '{hurdle} p.a. to the LP',
    'becken.rule.cu': '{cu} to the GP',
    'becken.rule.split': '{lp} LP · {carry} GP',
    'becken.label':
      'Four basins as a staircase. Base case {moic}, proceeds {proceeds}: return of capital {roc} to the LP, hurdle {pref} to the LP, catch-up {cu} to the GP, split {lpSplit} to the LP and {gpSplit} to the GP.',
    'becken.see0':
      'The money only fills basin 1 and part of basin 2. The hurdle is not met, the GP gets nothing.',
    'becken.see1':
      'Capital and hurdle are covered. Now every further dollar goes to the GP until the carry share is caught up. The split is still empty.',
    'becken.see2':
      'Basins 1 to 3 are full. Only the overflow from the hurdle fills the GP catch-up; the rest is split.',
    'becken.see3':
      'The first three basins stay equally full. Every extra dollar lands in the split.',
    'becken.th.tier': 'Tier',
    'becken.empty': 'empty',

    'commit.title': 'Your commitment as a tank',
    'commit.legend': 'Status after fund year',
    'commit.legendShort': 'Year',
    'commit.invested': 'invested',
    'commit.fees': 'Fees',
    'commit.open': 'unfunded commitment (dry powder)',
    'commit.openShort': 'open',
    'commit.pic': 'called',
    'commit.calls': 'Call per year',
    'commit.total': 'Commitment {amount}',
    'commit.label':
      'Bar of the commitment of {commitment} after year 3: {invested} invested, {fees} fees, {open} unfunded. Calls are equal in years 1 to 3 and smaller afterwards.',
    'commit.see':
      'Called is not invested: part of each call goes out as a fee. And the dashed rest has not been paid at all yet.',
    'commit.th.year': 'Year',

    'stack.title': 'The purchase price as a stack of annual profits',
    'stack.ebitda': 'EBITDA',
    'stack.block': 'one year of EBITDA',
    'stack.times': 'times multiple {m}',
    'stack.ev': 'Enterprise value',
    'stack.debt': 'Debt',
    'stack.equity': 'Fund equity',
    'stack.house.debt': 'like the mortgage',
    'stack.house.equity': 'like the down payment',
    'stack.debtNote': '{lev} EBITDA · {share}',
    'stack.equityNote': '{share} of the price',
    'stack.label':
      'Column of {n} EBITDA blocks of {ebitda} each: enterprise value {ev}. The lower {d} blocks are debt ({debt}), the upper ones are fund equity ({equity}, {share}).',
    'stack.see':
      'The multiple counts how many years of profit the buyer pays. Debt carries the lower part; the fund brings only the upper part itself.',

    'lever.title': 'Same enterprise value, different leverage',
    'lever.legend': 'Scenario',
    'lever.st0': 'Base case',
    'lever.st1': 'Downturn',
    'lever.lev': 'Leverage {lev}',
    'lever.buffer': 'Buffer {b}',
    'lever.debt': 'Debt',
    'lever.equity': 'Equity',
    'lever.gain': 'Value gain',
    'lever.loss': 'Value loss',
    'lever.evLine': 'EV at exit {ev} ({chg})',
    'lever.ev0': 'EV at entry {ev}',
    'lever.eqChange': 'Equity',
    'lever.label':
      'Three columns with the same enterprise value and leverage {l0}, {l5} and {l65}. Buffer {b0}, {b5} and {b65}. In the downturn EV falls by {evDown}, equity by {d0}, {d5} and {d65}. In the base case it rises by {u0}, {u5} and {u65}.',
    'lever.see0':
      'The gain is the same for all three. Because the equity on the right is smaller, it becomes a larger percentage.',
    'lever.see1':
      'The loss eats into the equity from the top. The thinner the equity layer, the larger the share that is gone.',
    'lever.th.lev': 'Leverage',

    'split.title': 'Where the gross profit goes',
    'split.gross': 'Gross profit {amount}',
    'split.lp': 'LP: your net profit',
    'split.carry': 'GP: carried interest',
    'split.fees': 'GP: management fees',
    'split.gp': 'GP together {pct}',
    'split.rate': 'Carry rate {pct}',
    'split.label':
      'Bar of the gross profit of {gross}: LP net profit {lp} ({lpPct}), carry {carry} ({carryPct}), fees {fees} ({feesPct}). Fees and carry together {gpPct}.',
    'split.see':
      'The GP gets more than the carry rate: on top of the carry come the fees, which run in bad years too.',
    'split.th.who': 'Who',
    'split.th.amount': 'Amount',
    'split.th.share': 'Share',

    'power.title': 'Ten companies, one hit',
    'power.legend': 'Portfolio',
    'power.st0': 'with the hit',
    'power.st1': 'without the hit',
    'power.loss': 'Total loss',
    'power.back': 'Money back',
    'power.good': 'Solid exit',
    'power.top': 'Big hit',
    'power.firms': '{ticket} into each company',
    'power.flows': 'Proceeds by outcome',
    'power.invested': 'invested {amount}',
    'power.moic': 'Portfolio {moic}',
    'power.label':
      'Ten tiles, one per company: {loss} total losses, {back} money back, {good} solid exits, {top} big hit. The hit brings {topShare} of the proceeds of {proceeds}. Portfolio {moic}, without the hit {without}.',
    'power.see0':
      'One single tile delivers most of the bar. Half of the companies return nothing at all.',
    'power.see1': 'Without the one hit the proceeds do not even cover the money invested.',
    'power.th.group': 'Outcome',
    'power.th.count': 'Companies',
    'power.th.proceeds': 'Proceeds',
    'power.th.share': 'Share',

    'stairs.title': 'From base rate to net yield',
    'stairs.base': 'Base rate',
    'stairs.spread': 'Spread',
    'stairs.coupon': 'Coupon',
    'stairs.fee': 'Fee per year',
    'stairs.el': 'Expected loss',
    'stairs.net': 'Net yield',
    'stairs.elNote': 'PD {pd} × LGD {lgd}',
    'stairs.feeNote': 'spread over {years}',
    'stairs.label':
      'Bridge per year: base rate {base} plus spread {spread} gives the coupon {coupon}. Plus fee {fee}, minus expected loss {el}, gives the net yield {net}.',
    'stairs.see':
      'The expected loss is a small step down, but it comes every year. The fee only lifts the yield because it is spread over the term.',
    'stairs.th.item': 'Item',
    'stairs.th.pa': 'per year',

    'denom.title': 'Your allocation rises without a purchase',
    'denom.legend': 'Market drop',
    'denom.legendShort': 'Market',
    'denom.before': 'before',
    'denom.after': 'after the drop',
    'denom.pm': 'Private markets',
    'denom.rest': 'Listed',
    'denom.per100': 'per 100 of portfolio',
    'denom.total': 'Portfolio {v}',
    'denom.share': 'Allocation {v}',
    'denom.target': 'Target {v}',
    'denom.label':
      'Two bars per 100 of portfolio. Before {pm} private and {rest} listed, allocation {before}. After a market drop of {drop}: listed {restAfter}, portfolio {total}, allocation {after}.',
    'denom.see':
      'The private block stays the same size. Because the rest shrinks, it takes up more room in the smaller portfolio.',
    'denom.th.drop': 'Market',

    'gpled.title': 'How a GP-led secondary works',
    'gpled.old': 'Old fund',
    'gpled.oldNote': 'term almost over',
    'gpled.new': 'Continuation fund',
    'gpled.newNote': 'new fee, new carry',
    'gpled.buyers': 'Secondary buyers',
    'gpled.buyersNote': 'lead investor negotiates the price',
    'gpled.firm': 'Company',
    'gpled.gp': 'GP',
    'gpled.gpNote': 'on both sides',
    'gpled.cash': 'Sell: cash',
    'gpled.roll': 'Stay: roll-over',
    'gpled.lps': 'LPs of the old fund',
    'gpled.money': 'Money',
    'gpled.sale': 'Purchase of the company',
    'gpled.conflict': 'Conflict',
    'gpled.label':
      'Diagram in five steps: the old fund holds a company. The GP sets up a continuation fund, secondary buyers bring money. The continuation fund buys the company. Each LP chooses cash or roll-over. The GP sits on both sides.',
    'gpled.see':
      'The company only changes funds; the GP stays the same. That is why the price needs protection: the GP sells and buys at once.',
    'gpled.s1': 'The old fund ends soon, the company still needs time.',
    'gpled.s2': 'The GP sets up the continuation fund; secondary buyers bring the money.',
    'gpled.s3': 'The continuation fund buys the company from the old fund.',
    'gpled.s4': 'Each LP chooses: cash or roll-over.',
    'gpled.s5': 'The GP keeps running the company, with a new fee and new carry.',
  },
});

/** Section figures, second set (P2): cash flows, timelines and schematics. */
export const secfig2 = defineDict({
  de: {
    /* 03/2 Kassenbuch */
    'cash.title': 'Das Kassenbuch des Beispielfonds',
    'cash.call': 'Abruf (Geld raus)',
    'cash.dist': 'Ausschüttung (Geld zurück)',
    'cash.cum': 'J-Kurve (kumuliert)',
    'cash.trough': 'Tiefpunkt {v}',
    'cash.breakEven': 'Break-even',
    'cash.label':
      'Säulen pro Jahr über {life}: Abrufe nach unten, Ausschüttungen nach oben. Die J-Kurve fällt bis {troughYear} auf {trough} und kreuzt in {breakEven} die Nulllinie.',
    'cash.see':
      'Die ersten Jahre bestehen fast nur aus orangen Abrufen. Die blauen Ausschüttungen kommen später, und erst dann dreht die schwarze Linie nach oben.',
    'cash.th.year': 'Jahr',

    /* 01/1 Gebundenes Geld */
    'tied.title': 'Wie lange dein Geld gebunden ist',
    'tied.fund': 'Fonds',
    'tied.fundNote': 'eingezahlt, noch nicht zurück',
    'tied.listed': 'Börse',
    'tied.listedNote': 'jeden Handelstag verkaufbar',
    'tied.peak': 'am meisten gebunden: {v}',
    'tied.free': 'ab {y} zurück im Plus',
    'tied.label':
      'Säulen über {life}: Geld, das im Beispielfonds eingezahlt, aber noch nicht zurückgeflossen ist. Am meisten in {troughYear} mit {trough}, ab {breakEven} ist alles zurück. Darunter die Börse: jeden Tag verkaufbar.',
    'tied.see':
      'Im Fonds steckt dein Geld über Jahre fest, zuerst immer mehr. An der Börse kannst du an jedem Tag aussteigen.',

    /* 03/4 Frühe IRR */
    'irr.title': 'Die Interim-IRR im Lauf der Jahre',
    'irr.final': 'Netto-IRR am Ende {v}',
    'irr.neg': 'negativ',
    'irr.pos': 'positiv',
    'irr.label':
      'Säulen der Interim-IRR des Beispielfonds pro Jahr: in {y2} {irr2}, danach steigend bis zur Netto-IRR von {net} am Ende.',
    'irr.see':
      'In Jahr 2 liegt die IRR unter null, danach steigt sie Jahr für Jahr gegen die Netto-IRR. Derselbe Fonds sieht früh schwächer aus, als er am Ende ist.',
    'irr.th.year': 'Jahr',
    'irr.th.irr': 'Interim-IRR',
    'irr.th.dpi': 'DPI',
    'irr.th.tvpi': 'TVPI',

    /* 05/4 Zwei Deals */
    'two.title': 'Zwei Deals, zwei Abrechnungen',
    'two.deals': 'Deals',
    'two.american': 'American',
    'two.european': 'European',
    'two.exitA': 'Deal A: {v} ({m})',
    'two.exitB': 'Deal B: {v} ({m})',
    'two.carry': 'Carry {v}',
    'two.claw': 'Clawback −{v}',
    'two.keeps': 'GP behält {v}',
    'two.each': 'je {v} investiert',
    'two.label':
      'Zeitachse mit zwei Deals zu je {dealIn}: Deal A bringt in {aYear} {aOut}, Deal B in {bYear} nur {bOut}. American zahlt nach Deal A {amCarry} Carry und holt in {bYear} {claw} zurück. European zahlt erst in {bYear} {euCarry}.',
    'two.see':
      'American zahlt früh und muss zurückholen. European wartet, bis der ganze Fonds abgerechnet ist: Am Ende ist der Carry gleich, nur der Zeitpunkt nicht.',

    /* 06/4 IRR-Kosmetik */
    'sl.title': 'Gleicher Deal, spätere Einzahlung',
    'sl.without': 'ohne Linie',
    'sl.with': 'mit Linie',
    'sl.pay': 'Einzahlung {v}',
    'sl.back': 'Rückfluss {v}',
    'sl.irr': 'IRR {v}',
    'sl.moic': 'Multiple {v}',
    'sl.label':
      'Zwei Zeitachsen über {years}: Ohne Linie zahlst du {base} sofort ein, mit Linie {paid} nach {delay}. Beide Male kommen {back} zurück. IRR {irr0} gegen {irr1}, Multiple {m0} gegen {m1}.',
    'sl.see':
      'Der Rückfluss ist gleich, nur dein Geld arbeitet kürzer. Die IRR springt nach oben, der Multiple sinkt, weil die Linie Zins kostet.',

    /* 08/4 PIK */
    'pik.title': 'Bar bezahlt oder zur Schuld geschlagen',
    'pik.cash': 'Zins bar bezahlt',
    'pik.pik': 'Zins als PIK',
    'pik.label':
      'Säulen pro Jahr: Ein Kredit über {loan} bleibt mit bar bezahltem Zins gleich hoch. Mit {rate} PIK-Zins wächst er in {years} auf {end}.',
    'pik.see':
      'Die graue Schuld bleibt flach. Die orange wächst jedes Jahr etwas schneller, weil auch auf den Zins Zins anfällt.',
    'pik.th.year': 'Jahr',
  },
  en: {
    'cash.title': 'The cash book of the example fund',
    'cash.call': 'Call (money out)',
    'cash.dist': 'Distribution (money back)',
    'cash.cum': 'J-curve (cumulative)',
    'cash.trough': 'Low point {v}',
    'cash.breakEven': 'Break-even',
    'cash.label':
      'Columns per year over {life}: calls down, distributions up. The J-curve falls until {troughYear} to {trough} and crosses zero in {breakEven}.',
    'cash.see':
      'The first years are almost only orange calls. The blue distributions come later, and only then does the black line turn up.',
    'cash.th.year': 'Year',

    'tied.title': 'How long your money is tied up',
    'tied.fund': 'Fund',
    'tied.fundNote': 'paid in, not yet back',
    'tied.listed': 'Listed',
    'tied.listedNote': 'can be sold every trading day',
    'tied.peak': 'most tied up: {v}',
    'tied.free': 'back in profit from {y}',
    'tied.label':
      'Columns over {life}: money paid into the example fund that has not yet come back. Most in {troughYear} with {trough}; from {breakEven} everything is back. Below, the stock market: can be sold every day.',
    'tied.see':
      'In the fund your money is locked for years, more and more at first. On the stock market you can exit on any day.',

    'irr.title': 'The interim IRR over the years',
    'irr.final': 'Net IRR at the end {v}',
    'irr.neg': 'negative',
    'irr.pos': 'positive',
    'irr.label':
      'Columns of the interim IRR of the example fund per year: {irr2} in {y2}, then rising to the net IRR of {net} at the end.',
    'irr.see':
      'In year 2 the IRR is below zero, then it rises year by year towards the net IRR. The same fund looks weaker early on than it is at the end.',
    'irr.th.year': 'Year',
    'irr.th.irr': 'Interim IRR',
    'irr.th.dpi': 'DPI',
    'irr.th.tvpi': 'TVPI',

    'two.title': 'Two deals, two settlements',
    'two.deals': 'Deals',
    'two.american': 'American',
    'two.european': 'European',
    'two.exitA': 'Deal A: {v} ({m})',
    'two.exitB': 'Deal B: {v} ({m})',
    'two.carry': 'Carry {v}',
    'two.claw': 'Clawback −{v}',
    'two.keeps': 'GP keeps {v}',
    'two.each': '{v} invested each',
    'two.label':
      'Timeline with two deals of {dealIn} each: deal A returns {aOut} in {aYear}, deal B only {bOut} in {bYear}. American pays {amCarry} carry after deal A and claws back {claw} in {bYear}. European pays {euCarry} only in {bYear}.',
    'two.see':
      'American pays early and has to claw back. European waits until the whole fund is settled: in the end the carry is the same, only the timing is not.',

    'sl.title': 'Same deal, later payment',
    'sl.without': 'without line',
    'sl.with': 'with line',
    'sl.pay': 'Payment {v}',
    'sl.back': 'Proceeds {v}',
    'sl.irr': 'IRR {v}',
    'sl.moic': 'Multiple {v}',
    'sl.label':
      'Two timelines over {years}: without the line you pay {base} at once, with the line {paid} after {delay}. Both times {back} comes back. IRR {irr0} vs. {irr1}, multiple {m0} vs. {m1}.',
    'sl.see':
      'The proceeds are the same, your money just works for a shorter time. The IRR jumps up, the multiple falls because the line costs interest.',

    'pik.title': 'Paid in cash or added to the debt',
    'pik.cash': 'Interest paid in cash',
    'pik.pik': 'Interest as PIK',
    'pik.label':
      'Columns per year: a loan of {loan} stays flat with interest paid in cash. With {rate} PIK interest it grows to {end} in {years}.',
    'pik.see':
      'The grey debt stays flat. The orange one grows a little faster every year, because interest accrues on the interest too.',
    'pik.th.year': 'Year',
  },
});

/** Section figures, third set: qualitative schematics (no numbers or only registered ones). */
export const secfig3 = defineDict({
  de: {
    /* 02/1 Rollen */
    'roles.title': 'Wer bringt Geld, wer führt, wer verdient',
    'roles.lps': 'LPs',
    'roles.lpsNote': 'Investoren, haften bis zur Zusage',
    'roles.lpac': 'LPAC: genehmigt Konflikte',
    'roles.fund': 'Fonds',
    'roles.fundNote': 'Limited Partnership auf Zeit',
    'roles.gp': 'GP',
    'roles.gpNote': 'führt den Fonds, haftet unbeschränkt',
    'roles.ic': 'Investment Committee: gibt Deals frei',
    'roles.manco': 'Management Company',
    'roles.mancoNote': 'beschäftigt das Team',
    'roles.firms': 'Portfolio-Firmen',
    'roles.capital': 'Kapital',
    'roles.dist': 'Ausschüttungen',
    'roles.carry': 'Carry {v}',
    'roles.fee': 'Fee {v}',
    'roles.buys': 'kauft und verkauft',
    'roles.label':
      'Schema: LPs geben dem Fonds Kapital und bekommen Ausschüttungen. Der GP führt den Fonds und erhält den Carry, im Beispielfonds {carry}. Die Management Company erhält die Fee, {fees}. Der Fonds kauft die Portfolio-Firmen.',
    'roles.see':
      'Zwei Geldflüsse gehen an die Seite des Managers: die Fee an die Management Company, der Carry an den GP. Die LPs bekommen, was danach übrig bleibt.',

    /* 02/4 Closing */
    'close.title': 'Vom ersten bis zum letzten Closing',
    'close.marketing': 'Marketing',
    'close.marketingNote': 'Strategie zeigen, LPs prüfen',
    'close.first': 'First Close',
    'close.firstNote': 'erste Zusagen bindend, investieren erlaubt',
    'close.more': 'weitere Closes',
    'close.moreNote': 'neue LPs zahlen nach, plus Ausgleichszins',
    'close.final': 'Final Close',
    'close.finalNote': 'Fonds geschlossen, kein Ein- und Ausstieg',
    'close.cap': 'Hard Cap',
    'close.lps': 'LPs mit Zusage',
    'close.label':
      'Zeitachse in vier Etappen: Marketing, First Close, weitere Closes, Final Close. Mit jeder Etappe kommen LPs dazu, bis zum Hard Cap. Späte LPs zahlen einen Ausgleich an die frühen.',
    'close.see':
      'Der Fonds kann schon nach dem First Close investieren. Wer später kommt, kauft sich ein und gleicht den frühen LPs die Zeit aus.',

    /* 04/4 Wege */
    'ways.title': 'Wege hinein, Wege hinaus',
    'ways.in': 'Einstieg',
    'ways.hold': 'Haltedauer: Wert schaffen',
    'ways.out': 'Ausstieg',
    'ways.carve': 'Carve-out',
    'ways.carveNote': 'Sparte eines Konzerns',
    'ways.take': 'Take-private',
    'ways.takeNote': 'von der Börse genommen',
    'ways.build': 'Buy-and-Build',
    'ways.buildNote': 'Plattform plus Add-ons',
    'ways.succ': 'Nachfolge',
    'ways.succNote': 'Familie verkauft',
    'ways.trade': 'Trade Sale',
    'ways.tradeNote': 'an einen Strategen',
    'ways.sbo': 'Secondary Buyout',
    'ways.sboNote': 'an einen anderen Fonds',
    'ways.ipo': 'IPO',
    'ways.ipoNote': 'an die Börse, in Tranchen',
    'ways.recap': 'Dividend Recap',
    'ways.recapNote': 'Teil-Ausstieg mit neuen Schulden',
    'ways.cv': 'Continuation Fund',
    'ways.cvNote': 'vom alten in den neuen Fonds',
    'ways.label':
      'Zwei Spalten: vier Wege hinein (Carve-out, Take-private, Buy-and-Build, Nachfolge) und fünf Wege hinaus (Trade Sale, Secondary Buyout, IPO, Dividend Recap, Continuation Fund), verbunden durch die Haltedauer.',
    'ways.see':
      'Jeder Deal hat einen Anfang und ein Ende. Ein Dividend Recap ist nur ein halber Ausstieg: Die Firma bleibt im Fonds.',

    /* 07/2 Spektrum */
    'spec.title': 'Drei Stile auf einer Achse',
    'spec.vc': 'Venture',
    'spec.growth': 'Growth',
    'spec.buyout': 'Buyout',
    'spec.axis': 'jung und unsicher → reif und planbar',
    'spec.stake': 'Anteil',
    'spec.lev': 'Hebel',
    'spec.loss': 'Verluste',
    'spec.src': 'Rendite aus',
    'spec.stake.vc': 'Minderheit',
    'spec.stake.growth': 'meist Minderheit',
    'spec.stake.buyout': 'Mehrheit',
    'spec.lev.vc': 'keiner',
    'spec.lev.growth': 'wenig',
    'spec.lev.buyout': 'hoch',
    'spec.loss.vc': 'häufig',
    'spec.loss.growth': 'seltener',
    'spec.loss.buyout': 'selten total',
    'spec.src.vc': 'wenigen Treffern',
    'spec.src.growth': 'Umsatzwachstum',
    'spec.src.buyout': 'Gewinn, Multiple, Schuldenabbau',
    'spec.label':
      'Achse von Venture über Growth zu Buyout mit vier Spuren: Anteil von Minderheit zu Mehrheit, Hebel von keiner zu hoch, Verluste von häufig zu selten total, Rendite aus Treffern, Wachstum oder Gewinn, Multiple und Schuldenabbau.',
    'spec.see':
      'Je weiter rechts, desto mehr Kontrolle und Hebel, desto seltener der Totalverlust. Je weiter links, desto mehr hängt an wenigen Treffern.',

    /* 07/3 Ertragsmodelle */
    'inc.title': 'Wer den Preis bestimmt',
    'inc.axis': 'planbar → schwankend',
    'inc.reg': 'Reguliert',
    'inc.regWho': 'eine Behörde',
    'inc.regEx': 'Netze, Wasser',
    'inc.con': 'Konzession',
    'inc.conWho': 'der Staat, auf Zeit',
    'inc.conEx': 'Maut, Flughafen',
    'inc.ctr': 'Vertrag',
    'inc.ctrWho': 'ein Abnehmer',
    'inc.ctrEx': 'Windpark, Datenzentrum',
    'inc.mkt': 'Markt',
    'inc.mktWho': 'Angebot und Nachfrage',
    'inc.mktEx': 'Kraftwerk, Hafen',
    'inc.styles': 'Core · Core-Plus · Value-add · Opportunistic',
    'inc.label':
      'Vier Ertragsmodelle von planbar bis schwankend: Reguliert (eine Behörde setzt die Rendite), Konzession (der Staat auf Zeit), Vertrag (ein Abnehmer), Markt (Angebot und Nachfrage).',
    'inc.see':
      'Links bestimmt jemand anders den Preis, dafür ist der Ertrag planbar. Rechts bestimmt ihn der Markt: mehr Chance, mehr Schwankung.',

    /* 08/1 Zwei Wege zum Kredit */
    'lend.title': 'Zwei Wege zum Kredit',
    'lend.synd': 'Syndizierter Kredit',
    'lend.direct': 'Direct Lending',
    'lend.firm': 'Firma',
    'lend.bank': 'Bank arrangiert',
    'lend.investors': 'viele Investoren',
    'lend.traded': 'handelbar, Marktpreis',
    'lend.fund': 'Kreditfonds',
    'lend.held': 'gehalten bis zum Ende',
    'lend.label':
      'Zwei Schemata: Beim syndizierten Kredit arrangiert eine Bank und verteilt den Kredit auf viele Investoren, er ist handelbar. Beim Direct Lending leiht ein Kreditfonds der Firma direkt und hält den Kredit bis zum Ende.',
    'lend.see':
      'Oben läuft der Kredit über eine Bank zu vielen Händen. Unten gibt es nur eine Verbindung: Fonds und Firma verhandeln direkt.',

    /* 10/1 Quoten */
    'quota.title': 'Wie viel Private Markets wer verträgt',
    'quota.low': 'tief',
    'quota.mid': 'mittel',
    'quota.high': 'hoch',
    'quota.endow': 'Stiftungen',
    'quota.pension': 'Pensionskassen',
    'quota.insur': 'Versicherungen',
    'quota.family': 'Family Offices',
    'quota.private': 'Privatanleger',
    'quota.horizon': 'Horizont',
    'quota.share': 'Quote',
    'quota.label':
      'Fünf Anlegertypen mit Horizont und typischer Quote als Stufen tief, mittel, hoch: Stiftungen hoch, Pensionskassen mittel, Versicherungen eher tief, Family Offices oft hoch, Privatanleger meist tief.',
    'quota.see':
      'Wer lange warten kann und wenig Vorschriften hat, trägt eine hohe Quote. Wer kurzfristig Geld braucht, bleibt tief.',

    /* 09/4 Liquiditätsversprechen */
    'promise.title': 'Das Liquiditätsversprechen',
    'promise.fund': 'Rücknahmefenster der Hülle',
    'promise.assets': 'Verkauf der Firmen im Fonds',
    'promise.window': 'Quartal',
    'promise.sale': 'Exit über Jahre',
    'promise.gap': 'Lücke: viele wollen raus, wenig ist verkauft',
    'promise.label':
      'Zwei Zeitspuren: oben ein Rücknahmefenster in jedem Quartal, unten Firmen, die sich nur über Jahre verkaufen lassen. In einer Krise öffnet sich dazwischen eine Lücke.',
    'promise.see':
      'Die Hülle verspricht kurze Fenster, die Firmen darin brauchen Jahre. Solange wenige zurückwollen, passt das. Wollen viele gleichzeitig raus, greift das Gate.',

    /* 10/4 Due Diligence */
    'dd.title': 'Zehn Fragen in sechs Feldern',
    'dd.team': 'Team',
    'dd.track': 'Track Record',
    'dd.strategy': 'Strategie',
    'dd.terms': 'Terms',
    'dd.ops': 'Operations',
    'dd.esg': 'ESG',
    'dd.q': 'Nr. {list}',
    'dd.center': 'Fonds',
    'dd.label':
      'Ring aus sechs Feldern der Due Diligence: Team mit Fragen 1 und 2, Track Record 3 und 4, Strategie 5 und 6, Terms 7, Operations 8 und 9, ESG 10.',
    'dd.see':
      'Kein Feld reicht allein. Ein starker Track Record hilft wenig, wenn das Team zerfällt oder die Terms nicht passen.',
  },
  en: {
    'roles.title': 'Who brings money, who runs it, who earns',
    'roles.lps': 'LPs',
    'roles.lpsNote': 'investors, liable up to their commitment',
    'roles.lpac': 'LPAC: approves conflicts',
    'roles.fund': 'Fund',
    'roles.fundNote': 'limited partnership for a fixed term',
    'roles.gp': 'GP',
    'roles.gpNote': 'runs the fund, unlimited liability',
    'roles.ic': 'Investment committee: approves deals',
    'roles.manco': 'Management company',
    'roles.mancoNote': 'employs the team',
    'roles.firms': 'Portfolio companies',
    'roles.capital': 'Capital',
    'roles.dist': 'Distributions',
    'roles.carry': 'Carry {v}',
    'roles.fee': 'Fee {v}',
    'roles.buys': 'buys and sells',
    'roles.label':
      'Diagram: LPs give the fund capital and receive distributions. The GP runs the fund and receives the carry, {carry} in the example fund. The management company receives the fee, {fees}. The fund buys the portfolio companies.',
    'roles.see':
      'Two money flows go to the manager side: the fee to the management company, the carry to the GP. The LPs get what is left after that.',

    'close.title': 'From the first to the last closing',
    'close.marketing': 'Marketing',
    'close.marketingNote': 'present the strategy, LPs review',
    'close.first': 'First close',
    'close.firstNote': 'first commitments binding, investing allowed',
    'close.more': 'Further closes',
    'close.moreNote': 'new LPs catch up, plus equalisation interest',
    'close.final': 'Final close',
    'close.finalNote': 'fund closed, no entry or exit',
    'close.cap': 'Hard cap',
    'close.lps': 'LPs with a commitment',
    'close.label':
      'Timeline in four stages: marketing, first close, further closes, final close. LPs join at every stage up to the hard cap. Late LPs pay equalisation to the early ones.',
    'close.see':
      'The fund can invest after the first close. Whoever comes later buys in and compensates the early LPs for the time.',

    'ways.title': 'Ways in, ways out',
    'ways.in': 'Entry',
    'ways.hold': 'Holding period: create value',
    'ways.out': 'Exit',
    'ways.carve': 'Carve-out',
    'ways.carveNote': 'division of a group',
    'ways.take': 'Take-private',
    'ways.takeNote': 'taken off the exchange',
    'ways.build': 'Buy-and-build',
    'ways.buildNote': 'platform plus add-ons',
    'ways.succ': 'Succession',
    'ways.succNote': 'a family sells',
    'ways.trade': 'Trade sale',
    'ways.tradeNote': 'to a strategic buyer',
    'ways.sbo': 'Secondary buyout',
    'ways.sboNote': 'to another fund',
    'ways.ipo': 'IPO',
    'ways.ipoNote': 'listed, sold in tranches',
    'ways.recap': 'Dividend recap',
    'ways.recapNote': 'partial exit with new debt',
    'ways.cv': 'Continuation fund',
    'ways.cvNote': 'from the old to the new fund',
    'ways.label':
      'Two columns: four ways in (carve-out, take-private, buy-and-build, succession) and five ways out (trade sale, secondary buyout, IPO, dividend recap, continuation fund), linked by the holding period.',
    'ways.see':
      'Every deal has a beginning and an end. A dividend recap is only half an exit: the company stays in the fund.',

    'spec.title': 'Three styles on one axis',
    'spec.vc': 'Venture',
    'spec.growth': 'Growth',
    'spec.buyout': 'Buyout',
    'spec.axis': 'young and uncertain → mature and predictable',
    'spec.stake': 'Stake',
    'spec.lev': 'Leverage',
    'spec.loss': 'Losses',
    'spec.src': 'Return from',
    'spec.stake.vc': 'minority',
    'spec.stake.growth': 'mostly minority',
    'spec.stake.buyout': 'majority',
    'spec.lev.vc': 'none',
    'spec.lev.growth': 'little',
    'spec.lev.buyout': 'high',
    'spec.loss.vc': 'frequent',
    'spec.loss.growth': 'less frequent',
    'spec.loss.buyout': 'rarely total',
    'spec.src.vc': 'a few hits',
    'spec.src.growth': 'revenue growth',
    'spec.src.buyout': 'profit, multiple, debt paydown',
    'spec.label':
      'Axis from venture via growth to buyout with four tracks: stake from minority to majority, leverage from none to high, losses from frequent to rarely total, return from hits, growth or profit, multiple and debt paydown.',
    'spec.see':
      'The further right, the more control and leverage and the rarer the total loss. The further left, the more depends on a few hits.',

    'inc.title': 'Who sets the price',
    'inc.axis': 'predictable → volatile',
    'inc.reg': 'Regulated',
    'inc.regWho': 'a regulator',
    'inc.regEx': 'grids, water',
    'inc.con': 'Concession',
    'inc.conWho': 'the state, for a term',
    'inc.conEx': 'toll road, airport',
    'inc.ctr': 'Contract',
    'inc.ctrWho': 'one offtaker',
    'inc.ctrEx': 'wind farm, data centre',
    'inc.mkt': 'Market',
    'inc.mktWho': 'supply and demand',
    'inc.mktEx': 'power plant, port',
    'inc.styles': 'Core · Core-plus · Value-add · Opportunistic',
    'inc.label':
      'Four revenue models from predictable to volatile: regulated (a regulator sets the return), concession (the state for a term), contract (one offtaker), market (supply and demand).',
    'inc.see':
      'On the left someone else sets the price, and income is predictable. On the right the market sets it: more upside, more volatility.',

    'lend.title': 'Two ways to a loan',
    'lend.synd': 'Syndicated loan',
    'lend.direct': 'Direct lending',
    'lend.firm': 'Company',
    'lend.bank': 'Bank arranges',
    'lend.investors': 'many investors',
    'lend.traded': 'traded, market price',
    'lend.fund': 'Credit fund',
    'lend.held': 'held to maturity',
    'lend.label':
      'Two diagrams: in a syndicated loan a bank arranges and spreads the loan over many investors; it is traded. In direct lending a credit fund lends to the company directly and holds the loan to maturity.',
    'lend.see':
      'Above, the loan runs through a bank to many hands. Below there is only one link: fund and company negotiate directly.',

    'quota.title': 'How much private markets who can carry',
    'quota.low': 'low',
    'quota.mid': 'medium',
    'quota.high': 'high',
    'quota.endow': 'Endowments',
    'quota.pension': 'Pension funds',
    'quota.insur': 'Insurers',
    'quota.family': 'Family offices',
    'quota.private': 'Private investors',
    'quota.horizon': 'Horizon',
    'quota.share': 'Allocation',
    'quota.label':
      'Five investor types with horizon and typical allocation as low, medium, high: endowments high, pension funds medium, insurers rather low, family offices often high, private investors mostly low.',
    'quota.see':
      'Whoever can wait long and has few rules carries a high allocation. Whoever needs money at short notice stays low.',

    'promise.title': 'The liquidity promise',
    'promise.fund': 'Redemption windows of the wrapper',
    'promise.assets': 'Sale of the companies in the fund',
    'promise.window': 'Quarter',
    'promise.sale': 'Exit over years',
    'promise.gap': 'Gap: many want out, little is sold',
    'promise.label':
      'Two time tracks: above, a redemption window every quarter; below, companies that can only be sold over years. In a crisis a gap opens in between.',
    'promise.see':
      'The wrapper promises short windows; the companies inside need years. While few want out, it fits. If many want out at once, the gate applies.',

    'dd.title': 'Ten questions in six fields',
    'dd.team': 'Team',
    'dd.track': 'Track record',
    'dd.strategy': 'Strategy',
    'dd.terms': 'Terms',
    'dd.ops': 'Operations',
    'dd.esg': 'ESG',
    'dd.q': 'No. {list}',
    'dd.center': 'Fund',
    'dd.label':
      'Ring of six due diligence fields: team with questions 1 and 2, track record 3 and 4, strategy 5 and 6, terms 7, operations 8 and 9, ESG 10.',
    'dd.see':
      'No field is enough on its own. A strong track record helps little if the team falls apart or the terms do not fit.',
  },
});
