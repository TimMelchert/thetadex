// Overlay „Abos: wer schuldet was?“ in der Finanz-Auswertung (Wunsch der Person, 22.12.2026).
// Abos sind feste Ausgaben aus dem Blatt „Einstellungen“, bei denen Personen einen Soll-Betrag haben (auch in anderen Kategorien).
// Soll: der Betrag, der in jedem Monat galt (finanzen-preise.js), ab dem ersten Monat, in dem jemand für das Abo gezahlt hat, bis zum aktuellen Monat.
// Gezahlt: Einnahmen derselben Kategorie, in deren Zweck das Abo (erstes Wort des Postens) und der Name stehen.
// Das ist die einzige Stelle, an der die App Schulden aus einzelnen Buchungen rechnet (docs/STAND.md, Abschnitt 4). Nur lesen.

import { el, leeren, euro, MONATE } from '../ui/dom.js';
import { betragAm, hatBetrag } from './finanzen-preise.js';

const norm = (t) => String(t == null ? '' : t).trim().toLowerCase();
const rund = (v) => Math.round((Number(v) || 0) * 100) / 100;
const woerter = (t) => norm(t).split(/[^\p{L}\p{N}]+/u).filter(Boolean);

// Fortlaufender Monat einer Buchung (Jahr * 12 + Monat ab 0), Datum als „2026-12-01“ oder „01.12.2026“
function monatVon(datum) {
    const t = String(datum);
    const iso = /^(\d{4})-(\d{1,2})/.exec(t);
    if (iso) return Number(iso[1]) * 12 + Number(iso[2]) - 1;
    const de = /^\d{1,2}\.(\d{1,2})\.(\d{4})/.exec(t);
    return de ? Number(de[2]) * 12 + Number(de[1]) - 1 : null;
}

// Die festen Ausgaben, an denen sich andere beteiligen (posten aus festePosten)
export const abosVon = (posten) => posten.filter((p) => !p.einnahme && p.personen.some(hatBetrag));

// Stand je Abo: { name, betrag, eigen, seit, personen: [{ name, soll, faellig, gezahlt, offen }] }. offen < 0 = zu viel gezahlt.
export function abosRechnen(posten, buchungen, bis) {
    return abosVon(posten).map((p) => {
        const abo = woerter(p.zweck)[0];
        const beteiligt = p.personen.filter(hatBetrag);
        const zahlungen = buchungen.filter((b) => Number(b.ein) > 0 && norm(b.kategorie) === p.kategorie)
            .map((b) => ({ ein: Number(b.ein), monat: monatVon(b.datum), worte: woerter(b.zweck) }))
            .filter((b) => b.monat !== null && b.monat <= bis && b.worte.includes(abo));
        const von = beteiligt.map((x) => zahlungen.filter((b) => woerter(x.name).every((t) => b.worte.includes(t))));
        const seit = Math.min(bis, ...von.flat().map((b) => b.monat));
        const monate = [];
        for (let m = seit; m <= bis; m++) if (!Array.isArray(p.monate) || !p.monate.length || p.monate.includes((m % 12) + 1)) monate.push(m);
        return {
            name: p.name, betrag: p.betrag, eigen: rund(Math.max(0, p.betrag - p.zurueck)), seit,
            personen: beteiligt.map((x, i) => {
                const faellig = rund(monate.reduce((s, m) => s + (Number(betragAm(x, m)) || 0), 0));
                const gezahlt = rund(von[i].reduce((s, b) => s + b.ein, 0));
                return { name: x.name, soll: Number(betragAm(x, bis)) || 0, faellig, gezahlt, offen: rund(faellig - gezahlt) };
            })
        };
    });
}

const monatText = (m) => MONATE[m % 12] + ' ' + Math.floor(m / 12);
const offenText = (v) => (v > 0.005 ? euro(v) : v < -0.005 ? euro(-v) + ' zu viel' : '✓ bezahlt');
const offenKlasse = (v) => (v > 0.005 ? 'finanz-minus' : 'finanz-plus');

// laden(jahr) liefert die Buchungen eines Jahres. Gelesen werden das aktuelle Jahr und das davor.
export function abosDialog(laden) {
    const dialog = el('dialog', { class: 'besitz-dialog', attrs: { 'aria-labelledby': 'finanz-abos-titel' } });
    const inhalt = el('div');
    dialog.append(el('div', { class: 'besitz-dialog-inhalt' }, [
        el('div', { class: 'form-kopf' }, [
            el('h2', { text: 'Abos: wer schuldet was?', attrs: { id: 'finanz-abos-titel' } }),
            el('button', { class: 'form-zu', text: '×', attrs: { type: 'button', 'aria-label': 'Schließen' }, on: { click: () => dialog.close() } })
        ]),
        inhalt
    ]));

    function zeige(abos, bis) {
        leeren(inhalt);
        // Oben das Ergebnis: je Person über alle Abos zusammen
        const summen = new Map();
        abos.forEach((a) => a.personen.forEach((p) => {
            const s = summen.get(norm(p.name)) || { name: p.name, offen: 0 };
            s.offen = rund(s.offen + p.offen);
            summen.set(norm(p.name), s);
        }));
        const alle = [...summen.values()].sort((a, b) => b.offen - a.offen);
        const offen = rund(alle.reduce((s, p) => s + Math.max(0, p.offen), 0));
        inhalt.append(
            el('p', { class: 'finanz-fazit-satz', text: offen > 0 ? 'Offen sind zusammen ' + euro(offen) + '.' : 'Alle haben gezahlt.' }),
            el('ul', { class: 'finanz-haken' }, alle.map((p) => el('li', {}, [
                el('span', { text: p.name }), el('span', { class: 'finanz-haken-betrag ' + offenKlasse(p.offen), text: offenText(p.offen) })
            ])))
        );
        for (const a of abos) {
            inhalt.append(
                el('h3', { class: 'finanz-abo-titel', text: a.name }),
                el('p', { class: 'leise klein', text: euro(a.betrag) + ' im Monat, dein Anteil ' + euro(a.eigen) + '. Gerechnet von ' + monatText(a.seit) + ' bis ' + monatText(bis) + '.' }),
                el('ul', { class: 'finanz-abo-liste' }, a.personen.map((p) => el('li', {}, [
                    el('strong', { text: p.name }),
                    el('span', { class: 'finanz-haken-betrag ' + offenKlasse(p.offen), text: offenText(p.offen) + (p.offen > 0.005 ? ' offen' : '') }),
                    el('span', { class: 'leise klein', text: euro(p.soll) + ' im Monat, gezahlt ' + euro(p.gezahlt) + ' von ' + euro(p.faellig) })
                ])))
            );
        }
        inhalt.append(el('p', { class: 'leise klein', text: 'Der aktuelle Monat zählt schon mit. Gerechnet wird ab der ersten Zahlung für das Abo, mit dem Betrag, der im jeweiligen Monat galt (Einstellungen, „gilt ab“). Zahlungen ohne Namen oder ohne das Abo im Zweck fehlen hier.' }));
    }

    async function oeffne(posten, jahr, monat) {
        leeren(inhalt);
        inhalt.append(el('p', { class: 'leise', text: 'Buchungen werden geladen …', attrs: { role: 'status' } }));
        if (!dialog.open) dialog.showModal();
        dialog.scrollTop = 0;
        try {
            const buchungen = (await Promise.all([laden(jahr - 1), laden(jahr)])).flat();
            const bis = jahr * 12 + monat - 1;
            zeige(abosRechnen(posten, buchungen, bis), bis);
        } catch (e) {
            leeren(inhalt);
            inhalt.append(el('p', { class: 'meldung', text: 'Laden fehlgeschlagen: ' + e.message, attrs: { role: 'status' } }));
        }
    }

    return { dialog, oeffne };
}
