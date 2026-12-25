// Jahres-Fazit im Reiter Tracking (ab 1.13.56, Wunsch der Person, 25.12.2026), gewählt im Dropdown „Monat“ der Übersicht.
// Rechnet nur im Gerät aus den Einträgen, die die Übersicht schon geladen hat. Feldnamen kommen aus dem Blatt „Einstellungen“.

import { el, datumText, MONATE } from '../ui/dom.js';
import { farbRegeln } from '../ui/farben.js';

const MIN_TAGE = 5;       // so viele Tage braucht jede Seite eines Vergleichs
const MIN_ABSTAND = 0.055; // Anteil an der Skala (1 bis 10: 0,5), kleinere Unterschiede zeigt das Fazit nicht
const MAX_SAETZE = 5;     // so viele Verbindungen je Feld, die deutlichsten zuerst
const REIHENFOLGE = ['dunkelgruen', 'gruen', 'hellgruen', 'blau', 'gelb', 'orange', 'rosa', 'violett', 'grau', 'rot', 'dunkelrot'];

const schnitt = (werte) => werte.reduce((s, v) => s + v, 0) / werte.length;
const kurz = (v) => v.toLocaleString('de-DE', { maximumFractionDigits: 1 });
export const prozent = (teil, ganz) => Math.round((teil / ganz) * 100) + ' %';
export const zahlOderNull = (roh) => {
    if (roh == null || roh === '') return null;
    const v = Number(String(roh).trim().replace(',', '.'));
    return isFinite(v) ? v : null;
};

// Balken: Anteil der Tage je Farbe, wie in der Tabelle. Tage ohne Farbe (neutral) bleiben leer.
export function balken(feld, rohwerte) {
    const regel = farbRegeln(feld.farben, feld.optionen);
    const teile = new Map();
    for (const roh of rohwerte) {
        const f = regel(roh);
        const name = f ? f.klasse || f.farbe : '';
        if (!teile.has(name)) teile.set(name, { f, anzahl: 0, wert: zahlOderNull(roh) || 0 });
        teile.get(name).anzahl++;
    }
    const rang = (t) => (!t.f ? 99 : t.f.klasse ? REIHENFOLGE.indexOf(t.f.klasse) : 0);
    const box = el('div', { class: 'tracking-fazit-balken', attrs: { 'aria-hidden': 'true' } });
    for (const t of [...teile.values()].sort((a, b) => rang(a) - rang(b) || b.wert - a.wert)) {
        const s = el('span', { class: t.f && t.f.klasse ? 'zelle-' + t.f.klasse : '' });
        s.style.flexGrow = String(t.anzahl);
        if (t.f && t.f.farbe) s.style.backgroundColor = t.f.farbe;
        box.append(s);
    }
    return box;
}

// Ein Feld in Worten: { wert (rechts neben dem Namen), zusatz (kleine Zeile darunter) }
export function inWorten(feld, rohwerte) {
    const n = rohwerte.length;
    const zahlen = rohwerte.map(zahlOderNull).filter((v) => v != null);
    if (feld.art === 'haken') {
        const ja = zahlen.filter((v) => v > 0).length;
        return { wert: ja + ' von ' + n + ' Tagen', zusatz: prozent(ja, n) };
    }
    if (feld.art === 'auswahl' && feld.optionen.length <= 6) {
        const teile = feld.optionen
            .map((o) => [o.text, rohwerte.filter((r) => String(r).trim() === o.wert).length])
            .filter(([, anzahl]) => anzahl);
        const oben = [...teile].sort((a, b) => b[1] - a[1])[0];
        return {
            wert: oben ? 'meist „' + oben[0] + '“' : '–',
            zusatz: teile.map(([text, anzahl]) => text + ': ' + anzahl + ' (' + prozent(anzahl, n) + ')').join(' · ')
        };
    }
    if (!zahlen.length) return { wert: '–', zusatz: '' };
    return { wert: 'Ø ' + kurz(schnitt(zahlen)), zusatz: 'von ' + kurz(Math.min(...zahlen)) + ' bis ' + kurz(Math.max(...zahlen)) };
}

// „Stimmungsfelder“ sind Felder mit Farbverlauf („skala“) oder einer Auswahl aus mindestens fünf Zahlen.
// Mit ihnen vergleicht das Fazit alle anderen Felder.
function stimmungsSpanne(f) {
    if (f.art !== 'auswahl') return 0;
    const werte = f.optionen.map((o) => zahlOderNull(o.wert)).filter((v) => v != null);
    if (werte.length < 5 && !/skala/i.test(f.farben || '')) return 0;
    return Math.max(...werte) - Math.min(...werte);
}

// Teilt die Tage nach einem Feld in Gruppen: Haken Ja/Nein, Auswahl je Stufe, Zahl 0/mehr als 0 oder grün/nicht grün
function gruppeVon(f) {
    if (f.art === 'haken') return (roh) => (zahlOderNull(roh) > 0 ? 'Ja' : 'Nein');
    if (f.art === 'auswahl') {
        if (f.optionen.length > 6) return null;
        return (roh) => (f.optionen.find((o) => o.wert === String(roh).trim()) || {}).text;
    }
    const regel = farbRegeln(f.farben, f.optionen);
    const gruen = (roh) => /gruen$/.test((regel(roh) || {}).klasse || '');
    return gruen(0) || !/grün|gruen/i.test(f.farben || '') || !regel(0)
        ? (roh) => (zahlOderNull(roh) > 0 ? 'mehr als 0' : '0')
        : (roh) => (gruen(roh) ? 'im grünen Bereich' : 'außerhalb');
}

function streuung(werte, mitte) {
    return werte.reduce((s, v) => s + (v - mitte) ** 2, 0) / Math.max(1, werte.length - 1);
}

// Vergleicht die Gruppe mit dem höchsten und die mit dem niedrigsten Schnitt.
// Gezeigt wird nur, was groß genug und kaum noch Zufall ist (mindestens der doppelte Standardfehler).
function verbindung(f, k, mitWert, spanne) {
    const gruppe = gruppeVon(f);
    if (!gruppe) return null;
    const gruppen = new Map();
    for (const x of mitWert) {
        const roh = x.t.werte[k];
        const name = roh == null || roh === '' ? null : gruppe(roh);
        if (!name) continue;
        if (!gruppen.has(name)) gruppen.set(name, []);
        gruppen.get(name).push(x.v);
    }
    const reihe = [...gruppen].filter(([, w]) => w.length >= MIN_TAGE)
        .map(([name, w]) => ({ name, n: w.length, wert: schnitt(w), streuung: streuung(w, schnitt(w)) }))
        .sort((a, b) => b.wert - a.wert);
    if (reihe.length < 2) return null;
    const hoch = reihe[0], tief = reihe[reihe.length - 1];
    const abstand = hoch.wert - tief.wert;
    if (abstand < MIN_ABSTAND * spanne || abstand < 2 * Math.sqrt(hoch.streuung / hoch.n + tief.streuung / tief.n)) return null;
    return { f, hoch, tief, abstand };
}

// Sätze zu den Stimmungsfeldern: bester und schwächster Monat, Verbindungen mit den anderen Feldern
function auffaelliges(felder, tage) {
    const saetze = [];
    felder.forEach((f, i) => {
        const spanne = stimmungsSpanne(f);
        if (!spanne) return;
        const mitWert = tage.map((t) => ({ t, v: zahlOderNull(t.werte[i]) })).filter((x) => x.v != null);

        const monate = MONATE.map((name, m) => {
            const werte = mitWert.filter((x) => Number(x.t.datum.slice(5, 7)) === m + 1).map((x) => x.v);
            return werte.length >= 3 ? { name, wert: schnitt(werte) } : null;
        }).filter(Boolean).sort((a, b) => b.wert - a.wert);
        if (monate.length > 1 && kurz(monate[0].wert) !== kurz(monate[monate.length - 1].wert)) {
            const hoch = monate[0], tief = monate[monate.length - 1];
            saetze.push('„' + f.feld + '“ war im ' + hoch.name + ' am höchsten (Ø ' + kurz(hoch.wert) + ') und im ' + tief.name + ' am niedrigsten (Ø ' + kurz(tief.wert) + ').');
        }

        felder.map((g, k) => (k === i ? null : verbindung(g, k, mitWert, spanne))).filter(Boolean)
            .sort((a, b) => b.abstand - a.abstand)
            .slice(0, MAX_SAETZE)
            .forEach((x) => saetze.push('„' + f.feld + '“ und „' + x.f.feld + '“: Ø ' + kurz(x.hoch.wert) + ' bei „' + x.hoch.name + '“, Ø ' + kurz(x.tief.wert) + ' bei „' + x.tief.name + '“.'));
    });
    return saetze;
}

// d = Antwort der Aktion „tabelle“; laufend = das Jahr ist noch nicht vorbei
export function zeichneFazit(d, laufend) {
    // Steht ein Tag aus früherer Zeit doppelt im Sheet, zählt die letzte Zeile
    const jeTag = new Map();
    for (const z of d.zeilen) jeTag.set(z.datum, { datum: z.datum, werte: Array.isArray(z.werte) ? z.werte : [] });
    const tage = [...jeTag.values()];
    const titel = el('h2', { class: 'tracking-monat-titel', text: 'Fazit ' + d.jahr + (laufend ? ' bis heute' : '') });
    if (!tage.length) return el('section', {}, [titel, el('p', { text: 'In ' + d.jahr + ' gibt es keine Einträge.' })]);

    const saetze = auffaelliges(d.felder, tage);
    const gruppen = new Map();
    d.felder.forEach((f, i) => {
        const rohwerte = tage.map((t) => t.werte[i]).filter((r) => r != null && r !== '');
        if (!rohwerte.length) return;
        const { wert, zusatz } = inWorten(f, rohwerte);
        const name = f.gruppe || 'Weiteres';
        if (!gruppen.has(name)) gruppen.set(name, []);
        gruppen.get(name).push(el('li', {}, [
            el('div', { class: 'tracking-fazit-zeile' }, [el('span', { text: f.feld }), el('strong', { text: wert })]),
            balken(f, rohwerte),
            zusatz ? el('p', { class: 'leise klein', text: zusatz }) : null
        ]));
    });

    return el('section', { class: 'tracking-fazit' }, [
        titel,
        el('p', { text: tage.length + (tage.length === 1 ? ' Tag' : ' Tage') + ' eingetragen, der erste am ' + datumText(tage[0].datum) + '.' }),
        tage.length < 30 ? el('p', { class: 'leise klein', text: 'Das sind noch wenige Tage. Die Zahlen sind nur ein grober Eindruck.' }) : null,
        saetze.length ? el('div', { class: 'karte' }, [
            el('h3', { text: 'Was auffällt' }),
            el('ul', { class: 'tracking-fazit-saetze' }, saetze.map((s) => el('li', { text: s }))),
            el('p', { class: 'leise klein', text: 'Das zeigt nur, was zusammen vorkommt, nicht was die Ursache ist.' })
        ]) : null,
        ...[...gruppen].map(([name, zeilen]) => el('div', { class: 'karte' }, [
            el('h3', { text: name }),
            el('ul', { class: 'tracking-fazit-liste' }, zeilen)
        ]))
    ]);
}
