// Jahres-Fazit im Reiter Tracking (ab 1.13.56, Wunsch der Person, 25.12.2026), gewählt im Dropdown „Monat“ der Übersicht.
// Rechnet nur im Gerät aus den Einträgen, die die Übersicht schon geladen hat. Feldnamen kommen aus dem Blatt „Einstellungen“.

import { el, datumText, MONATE } from '../ui/dom.js';
import { farbRegeln } from '../ui/farben.js';

const MIN_TAGE = 5;       // so viele Tage braucht jede Seite eines Vergleichs
const MIN_ABSTAND = 0.5;  // kleinere Unterschiede sind Zufall
const REIHENFOLGE = ['dunkelgruen', 'gruen', 'hellgruen', 'blau', 'gelb', 'rosa', 'grau', 'rot', 'dunkelrot'];

const schnitt = (werte) => werte.reduce((s, v) => s + v, 0) / werte.length;
const kurz = (v) => v.toLocaleString('de-DE', { maximumFractionDigits: 1 });
const prozent = (teil, ganz) => Math.round((teil / ganz) * 100) + ' %';
const zahlOderNull = (roh) => {
    if (roh == null || roh === '') return null;
    const v = Number(String(roh).trim().replace(',', '.'));
    return isFinite(v) ? v : null;
};

// Balken: Anteil der Tage je Farbe, wie in der Tabelle. Tage ohne Farbe (neutral) bleiben leer.
function balken(feld, rohwerte) {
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
function inWorten(feld, rohwerte) {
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

// Sätze zu Feldern mit Farbverlauf („skala“): bester und schwächster Monat, Zusammenhang mit den Haken
function auffaelliges(felder, tage) {
    const saetze = [];
    felder.forEach((f, i) => {
        if (!/skala/i.test(f.farben || '')) return;
        const mitWert = tage.map((t) => ({ t, v: zahlOderNull(t.werte[i]) })).filter((x) => x.v != null);

        const monate = MONATE.map((name, m) => {
            const werte = mitWert.filter((x) => Number(x.t.datum.slice(5, 7)) === m + 1).map((x) => x.v);
            return werte.length >= 3 ? { name, wert: schnitt(werte) } : null;
        }).filter(Boolean).sort((a, b) => b.wert - a.wert);
        if (monate.length > 1 && kurz(monate[0].wert) !== kurz(monate[monate.length - 1].wert)) {
            const hoch = monate[0], tief = monate[monate.length - 1];
            saetze.push('„' + f.feld + '“ war im ' + hoch.name + ' am höchsten (Ø ' + kurz(hoch.wert) + ') und im ' + tief.name + ' am niedrigsten (Ø ' + kurz(tief.wert) + ').');
        }

        felder.map((h, k) => {
            if (h.art !== 'haken') return null;
            const mit = [], ohne = [];
            for (const x of mitWert) {
                const haken = zahlOderNull(x.t.werte[k]);
                if (haken != null) (haken > 0 ? mit : ohne).push(x.v);
            }
            if (mit.length < MIN_TAGE || ohne.length < MIN_TAGE) return null;
            return { h, mit: schnitt(mit), ohne: schnitt(ohne) };
        }).filter((x) => x && Math.abs(x.mit - x.ohne) >= MIN_ABSTAND)
            .sort((a, b) => Math.abs(b.mit - b.ohne) - Math.abs(a.mit - a.ohne))
            .slice(0, 3)
            .forEach((x) => saetze.push('An Tagen mit „' + x.h.feld + '“ lag „' + f.feld + '“ bei Ø ' + kurz(x.mit) + ', an Tagen ohne bei Ø ' + kurz(x.ohne) + '.'));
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
