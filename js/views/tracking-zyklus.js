// Zyklus im Jahres-Fazit (ab 1.13.58, Wunsch der Person, 25.12.2026).
// Welche Felder das sind, steht nur im Blatt „Einstellungen“, Spalte „rolle“: „zyklus“ = Haken an jedem Tag der Periode,
// „phase“ = Felder, die je Phase verglichen werden. Dahinter stehen die schwierigen Werte, zum Beispiel „phase: a, b“,
// denn die Farben sind dort ohne Wertung (ab 1.13.62). Gerechnet wird nur im Gerät, gespeichert wird nichts.

import { el, datumText } from '../ui/dom.js';
import { balken, inWorten, prozent, zahlOderNull } from './tracking-fazit.js';

const TAG = 24 * 60 * 60 * 1000;
const PAUSE = 10;              // so viele Tage ohne Haken, dann ist der nächste Haken ein neuer Beginn
const KURZ = 18, LANG = 45;    // Abstände außerhalb zählen nicht: Da fehlt wahrscheinlich ein Eintrag
const MIN_TAGE = 5;
const MIN_ABSTAND = 0.2;       // Anteil der Tage, ab dem ein Unterschied genannt wird

const alsNr = (iso) => Math.round(Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8))) / TAG);
const alsIso = (nr) => new Date(nr * TAG).toISOString().slice(0, 10);

// Beginne aus allen Tagen mit Haken (als Tageszahl, aufsteigend)
function beginne(antworten) {
    const tage = new Set();
    for (const d of antworten) {
        const i = d.felder.findIndex((f) => f.rolle === 'zyklus');
        if (i !== -1) for (const z of d.zeilen) if (zahlOderNull(z.werte[i]) > 0) tage.add(alsNr(z.datum));
    }
    return [...tage].sort((a, b) => a - b).filter((t, i, alle) => !i || t - alle[i - 1] > PAUSE);
}

// Phase eines Tages. Die Zeit nach dem Eisprung dauert etwa 14 Tage, darum zählt der Abstand zum nächsten Beginn.
const PHASEN = ['Periode (Tag 1 bis 5)', 'Danach', 'Rund um den Eisprung', 'Nach dem Eisprung', 'Letzte 7 Tage vor der Periode'];
function phase(tag, starts, laenge) {
    let i = starts.length - 1;
    while (i >= 0 && starts[i] > tag) i--;
    if (i < 0) return null;
    let ende = starts[i + 1];
    if (ende == null || ende - starts[i] > LANG) ende = laenge ? starts[i] + laenge : null;
    if (tag - starts[i] < 5) return PHASEN[0];
    if (ende == null || tag >= ende || ende - starts[i] < KURZ) return null;
    const rest = ende - tag;
    return rest <= 7 ? PHASEN[4] : rest <= 11 ? PHASEN[3] : rest <= 16 ? PHASEN[2] : PHASEN[1];
}

function jePhase(f, i, zeilen, starts, laenge) {
    const gruppen = new Map(PHASEN.map((p) => [p, []]));
    for (const z of new Map(zeilen.map((x) => [x.datum, x])).values()) {
        const roh = z.werte[i];
        const p = roh == null || roh === '' ? null : phase(alsNr(z.datum), starts, laenge);
        if (p) gruppen.get(p).push(roh);
    }
    const belegt = [...gruppen].filter(([, w]) => w.length);
    if (!belegt.length) return [];

    const liste = f.rolle.slice(f.rolle.indexOf(':') + 1).split(',').map((t) => t.trim()).filter(Boolean);
    const namen = f.optionen.filter((o) => liste.includes(o.wert.toLowerCase())).map((o) => o.text);
    const schwierig = (w) => w.filter((roh) => liste.includes(String(roh).trim().toLowerCase())).length;
    const vor = gruppen.get(PHASEN[4]);
    const sonst = [1, 2, 3].flatMap((n) => gruppen.get(PHASEN[n]));
    let urteil = 'Ob das typische Muster passt, lässt sich noch nicht sagen. Es braucht mindestens ' + MIN_TAGE + ' Tage vor der Periode und ' + MIN_TAGE + ' Tage dazwischen.';
    if (vor.length >= MIN_TAGE && sonst.length >= MIN_TAGE) {
        const a = schwierig(vor), b = schwierig(sonst);
        const abstand = a / vor.length - b / sonst.length;
        urteil = 'Oft heißt es, die Stimmung sei vor der Periode schlechter. Hier waren in den letzten 7 Tagen davor ' + a + ' von ' + vor.length + ' Tagen schwierig (' + prozent(a, vor.length)
            + '), in der Zeit dazwischen ' + b + ' von ' + sonst.length + ' (' + prozent(b, sonst.length) + '). '
            + (abstand >= MIN_ABSTAND ? 'Das passt zum typischen Muster.' : abstand <= -MIN_ABSTAND ? 'Hier ist es eher umgekehrt.' : 'Ein klarer Unterschied ist nicht zu sehen.');
    }
    return [
        el('h4', { text: f.feld + ' je Phase' }),
        el('ul', { class: 'tracking-fazit-liste' }, belegt.map(([name, w]) => {
            const { wert, zusatz } = inWorten(f, w);
            return el('li', {}, [
                el('div', { class: 'tracking-fazit-zeile' }, [el('span', { text: name }), el('strong', { text: wert })]),
                balken(f, w),
                zusatz ? el('p', { class: 'leise klein', text: zusatz }) : null
            ]);
        })),
        ...(namen.length ? [el('p', { text: urteil }),
        el('p', { class: 'leise klein', text: 'Schwierig heißt hier: ' + namen.join(', ') + '. In Studien zeigt sich das typische Muster nur bei einem Teil.' })] : [])
    ];
}

// d = gewähltes Jahr, vorjahr = Antwort für das Jahr davor oder null, heuteIso nur im laufenden Jahr
export function zeichneZyklus(d, vorjahr, heuteIso) {
    const starts = beginne(vorjahr ? [vorjahr, d] : [d]);
    const kinder = [el('h3', { text: 'Zyklus' })];
    if (!starts.length) return el('div', { class: 'karte' }, [...kinder, el('p', { text: 'Noch kein Beginn eingetragen.' })]);

    const laengen = starts.slice(1).map((s, i) => s - starts[i]).filter((l) => l >= KURZ && l <= LANG).slice(-6);
    const laenge = laengen.length ? Math.round(laengen.reduce((s, l) => s + l, 0) / laengen.length) : null;
    const letzter = starts[starts.length - 1];
    kinder.push(el('p', { text: 'Letzter Beginn: ' + datumText(alsIso(letzter)) + '.' }));
    if (!laenge) {
        kinder.push(el('p', { class: 'leise', text: 'Für Länge und nächsten Termin braucht es zwei Beginne im Abstand von ' + KURZ + ' bis ' + LANG + ' Tagen.' }));
    } else {
        const min = Math.min(...laengen), max = Math.max(...laengen);
        kinder.push(el('p', {
            text: 'Länge: ' + (laengen.length === 1 ? laenge + ' Tage (aus einem Zyklus).' : 'im Schnitt ' + laenge + ' Tage (' + min + ' bis ' + max + ', aus ' + laengen.length + ' Zyklen).')
        }));
        if (heuteIso) {
            const spiel = Math.max(2, Math.ceil((max - min) / 2));
            const von = letzter + laenge - spiel, bis = letzter + laenge + spiel;
            kinder.push(el('p', {
                text: alsNr(heuteIso) > bis
                    ? 'Der nächste Beginn war um den ' + datumText(alsIso(letzter + laenge)) + ' zu erwarten. Vielleicht fehlt ein Eintrag.'
                    : 'Nächster Beginn: ungefähr ' + datumText(alsIso(von)) + ' bis ' + datumText(alsIso(bis)) + '.'
            }), el('p', { class: 'leise klein', text: 'Das ist nur eine grobe Schätzung und taugt nicht zur Verhütung.' }));
        }
    }
    d.felder.forEach((f, i) => { if (/^phase\b/.test(f.rolle || '')) kinder.push(...jePhase(f, i, d.zeilen, starts, laenge)); });
    return el('div', { class: 'karte tracking-zyklus' }, kinder);
}
