// Fazit der Finanz-Auswertung: Was bleibt übrig, wo lässt sich sparen, geht es ohne einen Zuschuss, „Was auffällt“
// und alle Zahlen je Kategorie. Feste Einnahmen und Fixkosten kommen aus dem Blatt „Einstellungen“ (Zwecke mit Betrag).
// Rechnet nur mit den Summen aus „Analyse Monate“ (Feld „kategorien“), nicht mit einzelnen Buchungen (docs/STAND.md, Abschnitt 4).
// Je Kategorie zählt der Unterschied aus Ausgaben und Einnahmen im gewählten Zeitraum: So sind Rückzahlungen abgezogen,
// und die Bilanz bleibt gleich. Keine Kategorie-Namen im Code.

import { el, leeren, euro } from '../ui/dom.js';

const rund = (v) => Math.round((Number(v) || 0) * 100) / 100;
const ganz = (v) => Math.round(Number(v) || 0).toLocaleString('de-DE') + ' €';
const norm = (t) => String(t == null ? '' : t).trim().toLowerCase();
const summe = (liste) => rund(liste.reduce((s, [, v]) => s + v, 0));

// Kategorien verrechnen. Ergebnis: ein und aus als Listen [Name, Betrag], größter Betrag zuerst.
export function verrechne(kategorien) {
    const k = kategorien || {};
    const saldo = new Map();
    for (const [n, v] of Object.entries(k.ein || {})) saldo.set(n, (saldo.get(n) || 0) + (Number(v) || 0));
    for (const [n, v] of Object.entries(k.aus || {})) saldo.set(n, (saldo.get(n) || 0) - (Number(v) || 0));
    const liste = [...saldo].map(([n, v]) => [n, rund(v)]);
    const ein = liste.filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
    const aus = liste.filter(([, v]) => v < 0).map(([n, v]) => [n, -v]).sort((a, b) => b[1] - a[1]);
    return { ein, aus, einSumme: summe(ein), ausSumme: summe(aus) };
}

// Durchschnitt mehrerer Monate (erst zusammenzählen, dann verrechnen, damit späte Rückzahlungen passen)
function schnittVon(w, anzahl) {
    const v = verrechne(w.kategorien);
    const teile = (liste) => new Map(liste.map(([n, x]) => [n, x / anzahl]));
    return { ein: teile(v.ein), aus: teile(v.aus), einSumme: v.einSumme / anzahl, ausSumme: v.ausSumme / anzahl };
}

function tabelle(titel, liste, gesamt, schnitt, schnittGesamt, schnittTitel) {
    const kopf = [titel, 'Betrag', ...(schnitt ? [schnittTitel] : [])];
    return el('table', { class: 'finanz-tabelle finanz-fazit-tabelle' }, [
        el('thead', {}, [el('tr', {}, kopf.map((t) => el('th', { text: t, attrs: { scope: 'col' } })))]),
        el('tbody', {}, liste.map(([n, v]) => el('tr', {}, [
            el('th', { text: n, attrs: { scope: 'row' } }), el('td', { text: euro(v) }),
            schnitt ? el('td', { class: 'leise', text: euro(schnitt.get(n) || 0) }) : null
        ]))),
        el('tfoot', {}, [el('tr', {}, [
            el('th', { text: 'Zusammen', attrs: { scope: 'row' } }), el('td', { text: euro(gesamt) }),
            schnitt ? el('td', { text: euro(schnittGesamt) }) : null
        ])])
    ]);
}

// Feste Posten (Zwecke mit Betrag) in Einnahmen und Fixkosten aufteilen.
// Einnahme ist ein Posten, dessen Kategorie es nur bei den Einnahmen gibt (zum Beispiel Job), der bisher nur Einnahmen hatte
// oder den jemand ganz bezahlt, ohne dass es je eine Ausgabe dazu gab (Zuschuss, „zuschuss“ = true).
export function festePosten(e, daten) {
    const katAus = new Set(), katEin = new Set();
    for (const m of daten.monate || []) {
        Object.keys((m.kategorien || {}).aus || {}).forEach((k) => katAus.add(norm(k)));
        Object.keys((m.kategorien || {}).ein || {}).forEach((k) => katEin.add(norm(k)));
    }
    const jemals = (quelle, name) => Object.values(quelle || {}).some((mon) => Number(mon[norm(name)]) > 0);
    const rueck = Array.isArray((e || {}).rueckzahlungen) ? e.rueckzahlungen : [];
    return (Array.isArray((e || {}).zwecke) ? e.zwecke : []).filter((z) => Number(z.betrag) > 0).map((z) => {
        const kat = norm(z.kategorie);
        const personen = rueck.filter((p) => norm(p.kategorie) === kat && norm(p.zweck).startsWith(norm(z.name) + ' '));
        const zurueck = personen.reduce((s, p) => s + (Number(p.betrag) || 0), 0);
        const nieAus = !jemals(daten.zweckAusgaben, z.name);
        const nurEin = (katEin.has(kat) && !katAus.has(kat)) || (nieAus && jemals(daten.zweckEinnahmen, z.name));
        const zuschuss = !nurEin && nieAus && zurueck >= Number(z.betrag);
        return {
            name: zuschuss && personen.length === 1 ? personen[0].zweck : z.name,
            zweck: z.name, kategorie: kat, betrag: Number(z.betrag), monate: z.monate, einnahme: nurEin || zuschuss, zuschuss, personen, zurueck,
            // Im Schnitt pro Monat, bei Fixkosten nur der eigene Anteil
            proMonat: (nurEin || zuschuss ? Number(z.betrag) : Math.max(0, Number(z.betrag) - zurueck))
                * (Array.isArray(z.monate) && z.monate.length ? z.monate.length / 12 : 1)
        };
    });
}

// Was in einem Monat (Schlüssel „2026-11“) für einen Zuschuss eingegangen ist
export function zuschussGebucht(posten, daten, schluessel) {
    const mon = (daten.rueckzahlungen || {})[schluessel] || {};
    return posten.personen.reduce((s, p) => s + (Number(mon[norm(p.zweck) + '|' + posten.kategorie]) || 0), 0);
}

// Ausgaben ohne Fixkosten je Kategorie, im Schnitt pro Monat, größter Betrag zuerst.
// Ein gebuchter Zuschuss zählt nicht als Rückzahlung seiner Kategorie.
function freieAusgaben(buendel, posten, daten) {
    const saldo = new Map();
    const plus = (n, v) => saldo.set(n, (saldo.get(n) || 0) + (Number(v) || 0));
    const k = buendel.w.kategorien;
    Object.entries(k.aus || {}).forEach(([n, v]) => plus(n, v));
    Object.entries(k.ein || {}).forEach(([n, v]) => plus(n, -v));
    return [...saldo].map(([n, v]) => {
        const hier = posten.filter((p) => p.kategorie === norm(n));
        const fix = hier.filter((p) => !p.einnahme).reduce((s, p) => s + p.proMonat, 0);
        const zuschuss = hier.filter((p) => p.zuschuss)
            .reduce((s, p) => s + buendel.schluessel.reduce((t, m) => t + zuschussGebucht(p, daten, m), 0), 0);
        return [n, rund((v + zuschuss) / buendel.anzahl - fix)];
    }).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
}

// Was für eine Fixkosten-Position im Monat abgegangen ist. Mit den Buchungen des Monats zählt auch „<Posten> …“
// (zum Beispiel „<Posten> (PayPal)“), ohne sie nur der genau gleiche Zweck aus dem Skript.
export function fixGebucht(p, daten, schluessel, buchungen) {
    if (!buchungen) return Number(((daten.zweckAusgaben || {})[schluessel] || {})[norm(p.zweck)]) || 0;
    const name = norm(p.zweck);
    return rund(buchungen.filter((b) => norm(b.kategorie) === p.kategorie && (norm(b.zweck) === name || norm(b.zweck).startsWith(name + ' ')))
        .reduce((s, b) => s + (Number(b.aus) || 0), 0));
}

// Das Monatsbudget in Teilen: Fixkosten bezahlt und offen (eigener Anteil), übrige Ausgaben, was noch frei ist.
// Offene Fixkosten gibt es nur im aktuellen Monat, weil die Posten den heutigen Stand zeigen.
export function budgetTeile(w, posten, daten, schluessel, buchungen, aktuell) {
    const monatNr = Number(schluessel.split('-')[1]);
    const abzug = new Map();  // Kategorie -> Anteil der bezahlten Fixkosten, minus gebuchter Zuschuss
    let bezahlt = 0, offen = 0;
    for (const p of posten) {
        if (p.zuschuss) abzug.set(p.kategorie, (abzug.get(p.kategorie) || 0) - zuschussGebucht(p, daten, schluessel));
        if (p.einnahme) continue;
        const ist = fixGebucht(p, daten, schluessel, buchungen);
        const anteil = Math.max(0, (ist > 0 ? ist : p.betrag) - p.zurueck);
        if (ist > 0) {
            bezahlt += anteil;
            abzug.set(p.kategorie, (abzug.get(p.kategorie) || 0) + anteil);
        } else if (aktuell && (!Array.isArray(p.monate) || !p.monate.length || p.monate.includes(monatNr))) offen += anteil;
    }
    const k = w.kategorien || {};
    const namen = new Set([...Object.keys(k.aus || {}), ...Object.keys(k.ein || {})]);
    const uebrige = [...namen].reduce((s, n) => s + Math.max(0,
        (Number((k.aus || {})[n]) || 0) - (Number((k.ein || {})[n]) || 0) - (abzug.get(norm(n)) || 0)), 0);
    const budget = Number(w.budgetMonat) || 0;
    const teile = { bezahlt: rund(bezahlt), offen: rund(offen), uebrige: rund(uebrige), budget };
    teile.zusammen = rund(teile.bezahlt + teile.offen + teile.uebrige);
    teile.frei = rund(budget - teile.zusammen);
    return teile;
}

const liste = (punkte) => el('ul', { class: 'finanz-fazit-punkte' }, punkte.map((t) => el('li', { text: t })));
const titel = (text) => el('h3', { class: 'finanz-fazit-titel', text });

// „Dein normaler Monat“, „Hier kannst du sparen“: nur beim aktuellen Monat oder Jahr, weil die festen Posten den heutigen Stand zeigen
function zeigePlan(box, w, info, posten, daten) {
    const einnahmen = posten.filter((p) => p.einnahme);
    if (!einnahmen.length || !info.letzte) {
        box.append(el('p', { class: 'leise', text: 'Wie viel übrig bleibt, steht hier, sobald unter dem Zahnrad feste Einnahmen mit Betrag eingetragen sind und es einen vollen Monat mit Buchungen gibt.' }));
        return;
    }
    const zusammen = (l) => rund(l.reduce((s, p) => s + p.proMonat, 0));
    const ein = zusammen(einnahmen);
    const fix = zusammen(posten.filter((p) => !p.einnahme));
    const leben = rund(ein - fix);
    const frei = freieAusgaben(info.letzte, posten, daten);
    const uebrig = rund(leben - summe(frei));

    if (w.istJahr) {
        box.append(el('p', { class: 'finanz-fazit-satz', text: uebrig >= 0
            ? 'In einem normalen Monat bleiben dir etwa ' + ganz(uebrig) + ' übrig.'
            : 'In einem normalen Monat fehlen dir etwa ' + ganz(-uebrig) + '.' }));
    } else {
        // Mit einem Budget, das mindestens die Fixkosten deckt, zählt das Budget (gleiche Zahl wie am Balken), sonst die festen Einnahmen
        const t = info.budget;
        const mitBudget = t.budget > t.bezahlt + t.offen;
        const offen = mitBudget ? t.frei : rund(ein - t.zusammen);
        box.append(el('p', { class: 'finanz-fazit-satz', text: offen >= 0
            ? 'Im ' + w.monat + ' kannst du noch ' + ganz(offen) + ' ausgeben' + (mitBudget ? ', dann bleibst du in deinem Budget von ' + ganz(t.budget) + '.' : ', ohne ins Minus zu kommen.')
            : 'Im ' + w.monat + ' hast du ' + ganz(-offen) + ' mehr ausgegeben, als ' + (mitBudget ? 'dein Budget von ' + ganz(t.budget) + ' erlaubt.' : 'nach den Fixkosten übrig ist.') }));
    }

    const wort = info.letzte.anzahl > 1 ? 'Ø letzte ' + info.letzte.anzahl + ' volle Monate' : 'letzter voller Monat';
    const zeile = (t, v, klasse) => el('tr', { class: klasse || '' }, [el('th', { text: t, attrs: { scope: 'row' } }), el('td', { text: euro(v) })]);
    const plan = el('div', {}, [titel('Dein normaler Monat'), el('table', { class: 'finanz-tabelle finanz-fazit-tabelle' }, [el('tbody', {}, [
        zeile('Feste Einnahmen', ein), zeile('Fixkosten (dein Anteil)', -fix), zeile('Bleibt zum Leben', leben, 'finanz-fazit-summe'),
        zeile('Übrige Ausgaben (' + wort + ')', -summe(frei)), zeile('Bleibt übrig', uebrig, 'finanz-fazit-summe')
    ])])]);
    for (const z of einnahmen.filter((p) => p.zuschuss)) {
        const ohne = rund(uebrig - z.proMonat);
        plan.append(el('p', { class: 'finanz-fazit-frage', text: 'Ohne „' + z.name + '“ (' + ganz(z.proMonat) + ') ' + (ohne >= 0
            ? 'blieben dir noch etwa ' + ganz(ohne) + ' im Monat. Du kommst also auch ohne aus.'
            : 'fehlten dir etwa ' + ganz(-ohne) + ' im Monat. Du brauchst das Geld also gerade.') }));
    }

    // Sparen: Kategorien, die zuletzt mindestens 10 € im Monat teurer waren als in den Monaten davor
    const punkte = [];
    if (info.vorher) {
        const vorher = new Map(freieAusgaben(info.vorher, posten, daten));
        frei.map(([n, v]) => [n, v, vorher.get(n) || 0]).filter(([, v, a]) => v - a >= 10)
            .sort((a, b) => (b[1] - b[2]) - (a[1] - a[2])).slice(0, 3)
            .forEach(([n, v, a]) => punkte.push(n + ': zuletzt ' + ganz(v) + ' im Monat, davor ' + ganz(a) + '. Wie davor wären das ' + ganz(v - a) + ' weniger.'));
    }
    if (frei.length) punkte.push('Größter Posten nach den Fixkosten ist ' + frei[0][0] + '. 10 % weniger sind ' + ganz(frei[0][1] / 10) + ' im Monat.');
    box.append(el('div', { class: 'finanz-fazit-tabellen' }, [plan, el('div', {}, [titel('Hier kannst du sparen'), liste(punkte)])]));
}

// w: gewählter Monat oder Jahr. einst: Einstellungen (feste Posten). daten: Antwort von „analyse“.
// info: { aktuell, schluessel, stand, davor, letzte, vorher, monate }
//   aktuell: aktueller Monat oder aktuelles Jahr (läuft noch); schluessel: „2026-12“ beim Monat; stand: Vermögen heute, null = unbekannt
//   davor: Monate vor dem gewählten; letzte: letzte volle Monate; vorher: die Monate vor diesen (je { w, anzahl, schluessel })
//   monate: Monate des gewählten Jahres; budget: Ergebnis von budgetTeile (nur beim Monat)
export function zeigeFazit(box, w, info, einst, daten) {
    leeren(box);
    const v = verrechne(w.kategorien);
    if (info.aktuell) zeigePlan(box, w, info, festePosten(einst, daten), daten);
    if (!v.ein.length && !v.aus.length) {
        box.append(el('p', { class: 'leise', text: 'Für diesen Zeitraum gibt es noch keine Buchungen.' }));
        return;
    }

    const schnitt = w.istJahr
        ? (info.monate.length > 1 ? schnittVon(w, info.monate.length) : null)
        : (info.davor ? schnittVon(info.davor.w, info.davor.anzahl) : null);
    const punkte = [];
    if (v.aus.length) {
        punkte.push('Am meisten kostet dich ' + v.aus[0][0] + ': ' + ganz(v.aus[0][1]) + ', das sind '
            + Math.round((v.aus[0][1] / v.ausSumme) * 100) + ' % deiner Ausgaben.');
    }
    if (w.istJahr) {
        const teuer = info.monate.map((m) => [m.monat, verrechne(m.kategorien).ausSumme]).sort((a, b) => b[1] - a[1])[0];
        if (teuer && info.monate.length > 1) punkte.push('Teuerster Monat: ' + teuer[0] + ' mit ' + ganz(teuer[1]) + '.');
    } else if (schnitt) {
        // Deutlich mehr oder weniger als sonst: mindestens 20 € und ein Viertel Unterschied
        const jetzt = new Map(v.aus);
        const anders = [...new Set([...jetzt.keys(), ...schnitt.aus.keys()])]
            .map((n) => [n, (jetzt.get(n) || 0) - (schnitt.aus.get(n) || 0), schnitt.aus.get(n) || 0])
            .filter(([, d, s]) => Math.abs(d) >= 20 && Math.abs(d) >= s / 4);
        anders.filter(([, d]) => d > 0).sort((a, b) => b[1] - a[1]).slice(0, 2)
            .forEach(([n, d]) => punkte.push(n + ': ' + ganz(d) + ' mehr als im Schnitt der Monate davor.'));
        // Im laufenden Monat wäre „weniger“ noch keine Aussage
        if (!info.aktuell) {
            anders.filter(([, d]) => d < 0).sort((a, b) => a[1] - b[1]).slice(0, 1)
                .forEach(([n, d]) => punkte.push(n + ': ' + ganz(-d) + ' weniger als im Schnitt der Monate davor.'));
        }
    }
    if (info.aktuell && info.letzte && info.stand > 0) {
        const raus = schnittVon(info.letzte.w, info.letzte.anzahl).ausSumme;
        if (raus > 0) {
            punkte.push('Ganz ohne Einnahmen würde dein Geld noch etwa '
                + (info.stand / raus).toLocaleString('de-DE', { maximumFractionDigits: 1 }) + ' Monate reichen.');
        }
    }
    box.append(titel('Was auffällt'), liste(punkte));

    const schnittTitel = w.istJahr ? 'Ø Monat' : 'Ø davor';
    box.append(el('details', { class: 'finanz-aufklapp', attrs: { open: true } }, [
        el('summary', { text: 'Alle Zahlen je Kategorie' }),
        el('div', { class: 'finanz-fazit-tabellen' }, [
            tabelle('Ausgaben', v.aus, v.ausSumme, schnitt && schnitt.aus, schnitt && schnitt.ausSumme, schnittTitel),
            tabelle('Einnahmen', v.ein, v.einSumme, schnitt && schnitt.ein, schnitt && schnitt.einSumme, schnittTitel)
        ]),
        el('p', { class: 'leise klein', text: 'Je Kategorie sind Rückzahlungen schon abgezogen, darum sind die Summen kleiner als oben bei „Eingenommen“ und „Ausgegeben“. '
            + 'Geteilte Ausgaben zählen halb, auch wenn du alles bezahlt hast.' })
    ]));
}
