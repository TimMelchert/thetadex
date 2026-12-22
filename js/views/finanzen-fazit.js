// Fazit der Finanz-Auswertung: ein Satz, Einnahmen und Ausgaben je Kategorie als fertige Zahlen, dazu „Was auffällt“.
// Rechnet nur mit den Summen aus „Analyse Monate“ (Feld „kategorien“), nicht mit einzelnen Buchungen (docs/STAND.md, Abschnitt 4).
// Je Kategorie zählt der Unterschied aus Ausgaben und Einnahmen im gewählten Zeitraum: So sind Rückzahlungen abgezogen,
// und die Bilanz bleibt gleich. Keine Kategorie-Namen im Code.

import { el, leeren, euro } from '../ui/dom.js';

const rund = (v) => Math.round((Number(v) || 0) * 100) / 100;
const ganz = (v) => Math.round(Number(v) || 0).toLocaleString('de-DE') + ' €';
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

// w: gewählter Monat oder Jahr. info: { zeit, aktuell, stand, davor, letzte, monate }
//   zeit: „Dezember 2026“ oder „2026“; aktuell: aktueller Monat oder aktuelles Jahr (läuft noch)
//   stand: Vermögen am Ende des Zeitraums (oder heute), null = unbekannt
//   davor: { w, anzahl } Monate davor (nur beim Monat); letzte: { w, anzahl } letzte volle Monate; monate: Monate des Jahres
export function zeigeFazit(box, w, info) {
    leeren(box);
    const v = verrechne(w.kategorien);
    if (!v.ein.length && !v.aus.length) {
        box.append(el('p', { class: 'leise', text: 'Für diesen Zeitraum gibt es noch keine Buchungen.' }));
        return;
    }
    const bilanz = rund(v.einSumme - v.ausSumme);
    const wann = (w.istJahr ? '' : 'Im ') + info.zeit;
    const satz = Math.abs(bilanz) < 1
        ? wann + ' hast du genauso viel eingenommen wie ausgegeben.'
        : wann + ' hast du ' + ganz(Math.abs(bilanz)) + (bilanz > 0 ? ' mehr eingenommen als ausgegeben.' : ' mehr ausgegeben als eingenommen.');
    const stand = info.stand == null ? '' : info.aktuell
        ? ' Insgesamt hast du gerade ' + ganz(info.stand) + '.'
        : ' Am Ende hattest du insgesamt ' + ganz(info.stand) + '.';
    box.append(el('p', { class: 'finanz-fazit-satz', text: satz + stand }));

    const schnitt = w.istJahr
        ? (info.monate.length > 1 ? schnittVon(w, info.monate.length) : null)
        : (info.davor ? schnittVon(info.davor.w, info.davor.anzahl) : null);
    const schnittTitel = w.istJahr ? 'Ø Monat' : 'Ø davor';
    box.append(el('div', { class: 'finanz-fazit-tabellen' }, [
        tabelle('Ausgaben', v.aus, v.ausSumme, schnitt && schnitt.aus, schnitt && schnitt.ausSumme, schnittTitel),
        tabelle('Einnahmen', v.ein, v.einSumme, schnitt && schnitt.ein, schnitt && schnitt.einSumme, schnittTitel)
    ]));

    const punkte = [];
    if (info.aktuell) punkte.push((w.istJahr ? 'Das Jahr' : 'Der Monat') + ' läuft noch, es können Buchungen dazukommen.');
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
    if (info.aktuell && info.letzte) {
        const l = schnittVon(info.letzte.w, info.letzte.anzahl);
        const titel = info.letzte.anzahl > 1 ? 'Letzte ' + info.letzte.anzahl + ' volle Monate im Schnitt' : 'Letzter voller Monat';
        punkte.push(titel + ': ' + ganz(l.einSumme) + ' rein, ' + ganz(l.ausSumme) + ' raus.');
        if (info.stand > 0 && l.ausSumme > 0) {
            punkte.push('Ohne Einnahmen würde dein Geld damit noch etwa '
                + (info.stand / l.ausSumme).toLocaleString('de-DE', { maximumFractionDigits: 1 }) + ' Monate reichen.');
        }
    }
    box.append(el('h3', { class: 'finanz-fazit-titel', text: 'Was auffällt' }),
        el('ul', { class: 'finanz-fazit-punkte' }, punkte.map((t) => el('li', { text: t }))));

    box.append(el('p', { class: 'leise klein', text: 'Je Kategorie sind Rückzahlungen schon abgezogen. Ohne Abzug sind es '
        + euro(w.einnahmenGesamt) + ' Einnahmen und ' + euro(Math.abs(Number(w.ausgabenGesamt) || 0)) + ' Ausgaben, so stehen sie in den Abbildungen darunter. '
        + 'Geteilte Ausgaben zählen halb, auch wenn du alles bezahlt hast.' }));
}
