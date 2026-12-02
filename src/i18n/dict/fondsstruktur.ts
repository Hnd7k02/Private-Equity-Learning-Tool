import { defineDict } from '../types';

/** Struktur-Schema (lab «fondsstruktur», §8.10): nodes, flows, roles, LPA clauses. */
export const fondsstruktur = defineDict({
  de: {
    'sf.pillAmount': '{pill} · {amount}',
    'sf.title': 'Struktur-Schema',
    'sf.eyebrow': 'Beispielfonds · Limited Partnership · Beträge über die ganze Laufzeit',
    'sf.diagram': 'Schema der Fondsstruktur mit Knoten zum Antippen',
    'sf.chartLabel':
      'Geldfluss {n} von {total}: {flow} von {from} an {to}, im Beispielfonds {amount}. Die Pfeildicke folgt dem Betrag.',
    'sf.chartLabelAll':
      'Alle {total} Geldflüsse im Beispielfonds: Zusage {zusage}, Abruf {abruf}, Investition {investition}, Management Fee {fee}, Exit {exit}, Ausschüttung {ausschuettung}, Carry {carry}.',
    'sf.steps': 'Geldflüsse Schritt für Schritt',
    'sf.stepsHint': 'Ein Fluss nach dem anderen, so wie ein Fonds sie erlebt.',
    'sf.prev': 'Zurück',
    'sf.next': 'Weiter',
    'sf.all': 'Alle zeigen',
    'sf.stepOf': 'Schritt {n} von {total}',
    'sf.allTitle': 'Alle sieben Geldflüsse',
    'sf.allEyebrow': 'Übersicht',
    'sf.inExample': 'Im Beispielfonds',
    'sf.route': '{from} → {to}',
    'sf.thickness': 'Pfeildicke = Betrag im Beispielfonds',
    'sf.sum.paid': 'Von der LP abgerufen',
    'sf.sum.dist': 'An die LP ausgeschüttet',
    'sf.sum.net': 'Netto-Gewinn der LP',
    'sf.sum.lead': 'Die Bilanz der Beispiel-LP über die ganze Laufzeit.',
    'sf.legend': 'Legende',
    'sf.legend.call': 'Geld zum Fonds und in die Firmen',
    'sf.legend.dist': 'Geld zurück',
    'sf.legend.fee': 'Gebühr',
    'sf.legend.carry': 'Carry an den GP',
    'sf.legend.commit': 'Zusage (noch kein Geld)',
    'sf.static': 'selbe Gruppe',

    'node.lps': 'LPs',
    'node.lps.sub': 'Investoren',
    'node.gp': 'GP',
    'node.gp.sub': 'General Partner',
    'node.fonds': 'Fonds',
    'node.fonds.sub': 'Limited Partnership',
    'node.manco': 'Management Company',
    'node.manco.sub': 'Team und Verwaltung',
    'node.portfolio': 'Portfoliofirmen',
    'node.portfolio.sub': 'Firma A · B · C',
    'node.open': 'Rolle anzeigen',

    'flow.zusage': 'Zusage (Commitment)',
    'flow.abruf': 'Abruf (Capital Call)',
    'flow.investition': 'Investition',
    'flow.fee': 'Management Fee',
    'flow.exit': 'Exit',
    'flow.ausschuettung': 'Ausschüttung',
    'flow.carry': 'Carried Interest',
    'flow.zusage.pill': 'Zusage',
    'flow.abruf.pill': 'Abruf',
    'flow.investition.pill': 'Investition',
    'flow.fee.pill': 'Fee',
    'flow.exit.pill': 'Exit',
    'flow.ausschuettung.pill': 'Ausschüttung',
    'flow.carry.pill': 'Carry',
    'flow.zusage.text':
      'Die LPs verpflichten sich im Fondsvertrag, bis zu einem Betrag Kapital zu liefern. Noch fliesst kein Geld: Die Zusage ist ein Versprechen.',
    'flow.abruf.text':
      'Findet der GP eine Firma, ruft er einen Teil der Zusage ab. Die LPs zahlen innert einer kurzen Frist ein.',
    'flow.investition.text':
      'Der Fonds kauft mit dem abgerufenen Geld Anteile an Portfoliofirmen. Ein Teil jedes Abrufs deckt die Gebühren.',
    'flow.fee.text':
      'Der Fonds zahlt der Management Company jedes Jahr eine Gebühr für Team, Analyse und Verwaltung. Sie fällt an, egal wie gut der Fonds läuft.',
    'flow.exit.text':
      'Nach einigen Jahren verkauft der Fonds die Firmen: an einen Käufer, einen anderen Fonds oder an die Börse. Der Erlös fliesst zurück in den Fonds.',
    'flow.ausschuettung.text':
      'Der Fonds zahlt die Erlöse über den Waterfall aus: zuerst das eingezahlte Kapital, dann die Hurdle an die LPs.',
    'flow.carry.text':
      'Liegt der Gewinn über der Hurdle, bekommt der GP seinen Anteil: den Carried Interest. Er belohnt Erfolg, nicht Grösse.',
    'flow.zusage.amount': 'zugesagt von der Beispiel-LP',
    'flow.abruf.amount': 'abgerufen über {years}',
    'flow.investition.amount': 'in Firmen investiert, der Rest deckt Gebühren',
    'flow.fee.amount': 'Management Fees über die ganze Laufzeit',
    'flow.exit.amount': 'Erlöse brutto, {multiple} auf das investierte Kapital',
    'flow.ausschuettung.amount': 'an die LP, Netto-TVPI {multiple}',
    'flow.carry.amount': 'Carry an den GP',

    'role.eyebrow': 'Rolle',
    'role.hint':
      'Tippe auf einen Knoten im Schema: LPs, GP, Fonds, Management Company oder Portfoliofirmen.',
    'role.who': 'Wer',
    'role.does': 'Was',
    'role.earns': 'Verdient',
    'role.close': 'Rolle schliessen',
    'role.lps.name': 'Limited Partners (LPs)',
    'role.lps.who':
      'Pensionskassen, Versicherungen, Stiftungen, Staatsfonds, Family Offices und vermögende Privatanleger.',
    'role.lps.does':
      'Sie sagen Kapital zu und zahlen bei Abrufen ein. Ins Tagesgeschäft reden sie nicht hinein und haften nur mit ihrer Zusage.',
    'role.lps.earns':
      'Ausschüttungen nach Gebühren und Carry. Im Beispielfonds: Netto-TVPI {tvpi}.',
    'role.gp.name': 'General Partner (GP)',
    'role.gp.who':
      'Die Gesellschaft des Fondsmanagers, die den Fonds führt und unbeschränkt haftet.',
    'role.gp.does':
      'Wählt Firmen aus, kauft, entwickelt und verkauft sie. Ruft Kapital ab und entscheidet über Ausschüttungen.',
    'role.gp.earns':
      'Den Carried Interest: einen Anteil am Gewinn, sobald die LPs ihr Kapital plus Hurdle zurückhaben. Im Beispielfonds {carry} über {hurdle} Hurdle, dank vollem Catch-up auf den ganzen Gewinn.',
    'role.fonds.name': 'Fonds (Limited Partnership)',
    'role.fonds.who':
      'Eine Kommanditgesellschaft mit fester Laufzeit. GP und LPs sind ihre Gesellschafter.',
    'role.fonds.does':
      'Bündelt das Kapital und hält die Beteiligungen. Der Fondsvertrag regelt jeden Geldfluss.',
    'role.fonds.earns':
      'Nichts für sich selbst. Er leitet alle Erlöse an LPs und GP weiter (Pass-through).',
    'role.manco.name': 'Management Company',
    'role.manco.who':
      'Die Firma, bei der das Investment-Team angestellt ist. Sie gehört zur selben Gruppe wie der GP.',
    'role.manco.does':
      'Sucht und prüft Firmen, verhandelt Deals, begleitet das Portfolio und erstellt das Reporting.',
    'role.manco.earns':
      'Die Management Fee. Im Beispielfonds {ip} der Zusage in der Investitionsperiode, danach {post} des NAV.',
    'role.portfolio.name': 'Portfoliofirmen',
    'role.portfolio.who':
      'Die Firmen, die der Fonds kauft. Bei einem Buyout meist die Mehrheit, oft mit Kredit finanziert.',
    'role.portfolio.does':
      'Bekommen Eigenkapital und einen aktiven Eigentümer. Nach einigen Jahren werden sie verkauft.',
    'role.portfolio.earns':
      'Sie zahlen nichts aus dem Fonds, sie bringen ihm den Exit-Erlös. Im Beispielfonds brutto {gross}.',

    'wys.colors':
      'Orange heisst: Geld fliesst von der LP weg, in den Fonds und weiter in die Firmen. Blau heisst: Geld kommt zurück. Grau ist die Gebühr, doppelt orange der Carry des GP.',
    'wys.zusage':
      'Die Zusage ist nur gestrichelt: ein Vertrag, kein Geld. Bis zum Abruf bleibt das Kapital bei dir, als Dry Powder des Fonds.',
    'wys.abruf':
      'Der Abruf ist der erste echte Geldfluss. Im Beispielfonds wird die Zusage fast ganz abgerufen: {amount}.',
    'wys.investition':
      'Nicht der ganze Abruf landet in Firmen: Von {called} gehen {invested} in Beteiligungen, der Rest deckt Gebühren.',
    'wys.fee':
      'Die Fee ist der dünnste Pfeil, aber sie fliesst jedes Jahr: im Beispielfonds {amount} über die Laufzeit.',
    'wys.exit':
      'Der Exit-Pfeil ist der dickste: Die Firmen sind beim Verkauf mehr wert als beim Kauf, brutto {multiple}.',
    'wys.ausschuettung':
      'Blau zurück zur LP: {amount}, also netto {multiple} auf das eingezahlte Kapital.',
    'wys.carry':
      'Carry gibt es erst, wenn die Hurdle erreicht ist. Im Beispielfonds bekommt der GP {amount}.',
    'wys.all':
      'Brutto holt der Fonds {gross} aus den Firmen, netto kommen bei der LP {net} an. Die Differenz sind Gebühren und Carry: die dünnen Pfeile.',

    'table.caption': 'Die sieben Geldflüsse im Beispielfonds (ganze Laufzeit)',
    'table.step': 'Schritt',
    'table.flow': 'Geldfluss',
    'table.from': 'Von',
    'table.to': 'An',
    'table.amount': 'Betrag',

    'lpa.title': 'Der Fondsvertrag: die wichtigsten Klauseln',
    'lpa.lead':
      'Das Limited Partnership Agreement (LPA) regelt, wer was darf und wer was bekommt. Tippe eine Klausel an.',
    'lpa.example': 'Beispielfonds: {value}',
    'lpa.laufzeit.title': 'Laufzeit',
    'lpa.laufzeit.text':
      'Ein Closed-End-Fonds hat ein festes Ende, meist rund ein Jahrzehnt plus Verlängerungsoptionen. Bis dahin muss der GP alle Firmen verkauft haben. Für eine Verlängerung braucht er oft die Zustimmung der LPs.',
    'lpa.investitionsperiode.title': 'Investitionsperiode',
    'lpa.investitionsperiode.text':
      'In den ersten Jahren darf der GP neue Firmen kaufen. Danach sind nur noch Folgeinvestitionen in bestehende Firmen erlaubt. Mit dem Ende der Periode sinkt meist auch die Gebühr.',
    'lpa.fee.title': 'Management Fee',
    'lpa.fee.text':
      'Eine jährliche Gebühr für Team und Verwaltung. In der Investitionsperiode wird sie meist auf die Zusage berechnet, danach auf das investierte Kapital oder den NAV.',
    'lpa.fee.value': '{ip} Zusage, dann {post} NAV',
    'lpa.carry.title': 'Carry und Hurdle',
    'lpa.carry.text':
      'Der GP bekommt einen Anteil am Gewinn, aber erst, wenn die LPs ihr Kapital plus eine Mindestrendite zurückhaben: die Hurdle. Ein Catch-up holt danach den Rückstand des GP auf.',
    'lpa.carry.value': 'Carry {carry}, Hurdle {hurdle}',
    'lpa.gpCommitment.title': 'GP Commitment',
    'lpa.gpCommitment.text':
      'Der GP investiert eigenes Geld in den Fonds, meist einen kleinen Teil der Fondsgrösse. So sitzt er im selben Boot: Verluste treffen auch ihn.',
    'lpa.keyPerson.title': 'Key Person',
    'lpa.keyPerson.text':
      'Der Vertrag nennt die Schlüsselpersonen des Teams. Fallen zu viele weg, stoppt die Investitionsperiode, bis die LPs zustimmen oder Ersatz akzeptieren.',
    'lpa.noFault.title': 'No-Fault Divorce',
    'lpa.noFault.text':
      'Die LPs können den GP mit einer qualifizierten Mehrheit absetzen oder die Investitionsperiode beenden, auch ohne Fehlverhalten. Das ist die Notbremse, wenn das Vertrauen fehlt.',
    'lpa.sideLetter.title': 'Side Letter und MFN',
    'lpa.sideLetter.text':
      'Grosse LPs handeln Zusatzvereinbarungen aus, etwa tiefere Gebühren oder mehr Information. Die Meistbegünstigungsklausel (MFN) gibt anderen LPs das Recht auf dieselben Bedingungen, oft abgestuft nach Grösse der Zusage.',
    'lpa.qualitative': 'qualitativ',
  },
  en: {
    'sf.pillAmount': '{pill} · {amount}',
    'sf.title': 'Structure diagram',
    'sf.eyebrow': 'Example fund · limited partnership · amounts over the whole life',
    'sf.diagram': 'Diagram of the fund structure with nodes to tap',
    'sf.chartLabel':
      'Money flow {n} of {total}: {flow} from {from} to {to}, in the example fund {amount}. Arrow width follows the amount.',
    'sf.chartLabelAll':
      'All {total} money flows in the example fund: commitment {zusage}, capital call {abruf}, investment {investition}, management fee {fee}, exit {exit}, distribution {ausschuettung}, carry {carry}.',
    'sf.steps': 'Money flows step by step',
    'sf.stepsHint': 'One flow after the other, the way a fund lives through them.',
    'sf.prev': 'Back',
    'sf.next': 'Next',
    'sf.all': 'Show all',
    'sf.stepOf': 'Step {n} of {total}',
    'sf.allTitle': 'All seven money flows',
    'sf.allEyebrow': 'Overview',
    'sf.inExample': 'In the example fund',
    'sf.route': '{from} → {to}',
    'sf.thickness': 'Arrow width = amount in the example fund',
    'sf.sum.paid': 'Called from the LP',
    'sf.sum.dist': 'Distributed to the LP',
    'sf.sum.net': 'Net gain of the LP',
    'sf.sum.lead': 'The balance of the example LP over the whole fund life.',
    'sf.legend': 'Legend',
    'sf.legend.call': 'Money into the fund and the companies',
    'sf.legend.dist': 'Money back',
    'sf.legend.fee': 'Fee',
    'sf.legend.carry': 'Carry to the GP',
    'sf.legend.commit': 'Commitment (no money yet)',
    'sf.static': 'same group',

    'node.lps': 'LPs',
    'node.lps.sub': 'Investors',
    'node.gp': 'GP',
    'node.gp.sub': 'General partner',
    'node.fonds': 'Fund',
    'node.fonds.sub': 'Limited partnership',
    'node.manco': 'Management company',
    'node.manco.sub': 'Team and administration',
    'node.portfolio': 'Portfolio companies',
    'node.portfolio.sub': 'Company A · B · C',
    'node.open': 'Show role',

    'flow.zusage': 'Commitment',
    'flow.abruf': 'Capital call',
    'flow.investition': 'Investment',
    'flow.fee': 'Management fee',
    'flow.exit': 'Exit',
    'flow.ausschuettung': 'Distribution',
    'flow.carry': 'Carried interest',
    'flow.zusage.pill': 'Commitment',
    'flow.abruf.pill': 'Call',
    'flow.investition.pill': 'Investment',
    'flow.fee.pill': 'Fee',
    'flow.exit.pill': 'Exit',
    'flow.ausschuettung.pill': 'Distribution',
    'flow.carry.pill': 'Carry',
    'flow.zusage.text':
      'In the fund agreement the LPs promise to provide capital up to an amount. No money moves yet: the commitment is a promise.',
    'flow.abruf.text':
      'When the GP finds a company, it calls part of the commitment. The LPs pay within a short notice period.',
    'flow.investition.text':
      'The fund uses the called money to buy stakes in portfolio companies. Part of each call covers the fees.',
    'flow.fee.text':
      'Every year the fund pays the management company a fee for team, analysis and administration. It is due however well the fund does.',
    'flow.exit.text':
      'After some years the fund sells the companies: to a buyer, another fund or the stock market. The proceeds flow back into the fund.',
    'flow.ausschuettung.text':
      'The fund pays out the proceeds through the waterfall: first the paid-in capital, then the hurdle to the LPs.',
    'flow.carry.text':
      'If the gain is above the hurdle, the GP receives its share: the carried interest. It rewards success, not size.',
    'flow.zusage.amount': 'committed by the example LP',
    'flow.abruf.amount': 'called over {years}',
    'flow.investition.amount': 'invested in companies, the rest covers fees',
    'flow.fee.amount': 'management fees over the whole life',
    'flow.exit.amount': 'gross proceeds, {multiple} on invested capital',
    'flow.ausschuettung.amount': 'to the LP, net TVPI {multiple}',
    'flow.carry.amount': 'carry to the GP',

    'role.eyebrow': 'Role',
    'role.hint':
      'Tap a node in the diagram: LPs, GP, fund, management company or portfolio companies.',
    'role.who': 'Who',
    'role.does': 'What',
    'role.earns': 'Earns',
    'role.close': 'Close role',
    'role.lps.name': 'Limited partners (LPs)',
    'role.lps.who':
      'Pension funds, insurers, foundations, sovereign wealth funds, family offices and wealthy individuals.',
    'role.lps.does':
      'They commit capital and pay in on calls. They stay out of day-to-day decisions and are liable only up to their commitment.',
    'role.lps.earns': 'Distributions after fees and carry. In the example fund: net TVPI {tvpi}.',
    'role.gp.name': 'General partner (GP)',
    'role.gp.who': 'The fund manager’s entity that runs the fund and has unlimited liability.',
    'role.gp.does':
      'Selects, buys, develops and sells companies. Calls capital and decides on distributions.',
    'role.gp.earns':
      'The carried interest: a share of the gain once the LPs have their capital plus hurdle back. In the example fund {carry} over a {hurdle} hurdle, on the whole gain thanks to a full catch-up.',
    'role.fonds.name': 'Fund (limited partnership)',
    'role.fonds.who':
      'A limited partnership with a fixed life. The GP and the LPs are its partners.',
    'role.fonds.does':
      'Pools the capital and holds the stakes. The fund agreement governs every money flow.',
    'role.fonds.earns':
      'Nothing for itself. It passes all proceeds on to LPs and GP (pass-through).',
    'role.manco.name': 'Management company',
    'role.manco.who':
      'The firm that employs the investment team. It belongs to the same group as the GP.',
    'role.manco.does':
      'Sources and checks companies, negotiates deals, supports the portfolio and does the reporting.',
    'role.manco.earns':
      'The management fee. In the example fund {ip} of commitments in the investment period, then {post} of NAV.',
    'role.portfolio.name': 'Portfolio companies',
    'role.portfolio.who':
      'The companies the fund buys. In a buyout usually a majority, often financed with debt.',
    'role.portfolio.does':
      'They receive equity and an active owner. After some years they are sold.',
    'role.portfolio.earns':
      'They are not paid by the fund; they bring it the exit proceeds. In the example fund {gross} gross.',

    'wys.colors':
      'Orange means money leaves the LP, into the fund and on into the companies. Blue means money comes back. Grey is the fee, double orange the GP’s carry.',
    'wys.zusage':
      'The commitment is only dashed: a contract, not money. Until the call the capital stays with you, as the fund’s dry powder.',
    'wys.abruf':
      'The call is the first real money flow. In the example fund almost the whole commitment is called: {amount}.',
    'wys.investition':
      'Not all of a call ends up in companies: of {called}, {invested} go into stakes, the rest covers fees.',
    'wys.fee':
      'The fee is the thinnest arrow, but it flows every year: {amount} over the life of the example fund.',
    'wys.exit':
      'The exit arrow is the thickest: the companies are worth more when sold than when bought, {multiple} gross.',
    'wys.ausschuettung':
      'Blue back to the LP: {amount}, that is {multiple} net on paid-in capital.',
    'wys.carry':
      'Carry only comes once the hurdle is met. In the example fund the GP receives {amount}.',
    'wys.all':
      'Gross, the fund takes {gross} out of the companies; net, {net} reaches the LP. The difference is fees and carry: the thin arrows.',

    'table.caption': 'The seven money flows in the example fund (whole life)',
    'table.step': 'Step',
    'table.flow': 'Money flow',
    'table.from': 'From',
    'table.to': 'To',
    'table.amount': 'Amount',

    'lpa.title': 'The fund agreement: the key clauses',
    'lpa.lead':
      'The limited partnership agreement (LPA) sets out who may do what and who gets what. Tap a clause.',
    'lpa.example': 'Example fund: {value}',
    'lpa.laufzeit.title': 'Term',
    'lpa.laufzeit.text':
      'A closed-end fund has a fixed end, usually about a decade plus extension options. By then the GP must have sold all companies. An extension often needs the LPs’ consent.',
    'lpa.investitionsperiode.title': 'Investment period',
    'lpa.investitionsperiode.text':
      'In the first years the GP may buy new companies. After that only follow-on investments in existing companies are allowed. The fee usually falls when the period ends.',
    'lpa.fee.title': 'Management fee',
    'lpa.fee.text':
      'A yearly fee for team and administration. In the investment period it is usually charged on commitments, afterwards on invested capital or NAV.',
    'lpa.fee.value': '{ip} commitments, then {post} NAV',
    'lpa.carry.title': 'Carry and hurdle',
    'lpa.carry.text':
      'The GP gets a share of the gain, but only once the LPs have their capital back plus a minimum return: the hurdle. A catch-up then lets the GP make up its share.',
    'lpa.carry.value': 'Carry {carry}, hurdle {hurdle}',
    'lpa.gpCommitment.title': 'GP commitment',
    'lpa.gpCommitment.text':
      'The GP invests its own money in the fund, usually a small part of the fund size. So it sits in the same boat: losses hit it too.',
    'lpa.keyPerson.title': 'Key person',
    'lpa.keyPerson.text':
      'The agreement names the key people of the team. If too many leave, the investment period stops until the LPs agree or accept replacements.',
    'lpa.noFault.title': 'No-fault divorce',
    'lpa.noFault.text':
      'With a qualified majority the LPs can remove the GP or end the investment period, even without misconduct. It is the emergency brake when trust is gone.',
    'lpa.sideLetter.title': 'Side letter and MFN',
    'lpa.sideLetter.text':
      'Large LPs negotiate side agreements, for example lower fees or more information. The most-favoured-nation clause (MFN) gives other LPs the right to the same terms, often tiered by commitment size.',
    'lpa.qualitative': 'qualitative',
  },
});
