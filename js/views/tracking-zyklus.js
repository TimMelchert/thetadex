// Zyklus im Jahres-Fazit (ab 1.13.58) und oben in der Übersicht zum Aufklappen (ab 1.13.63), Wunsch der Person.
// Welche Felder das sind, steht nur im Blatt „Einstellungen“, Spalte „rolle“: „zyklus“ = Haken an jedem Tag der Periode,
// „phase“ = Felder, die je Phase verglichen werden. Dahinter stehen die schwierigen Werte, zum Beispiel „phase: a, b“,
// denn die Farben sind dort ohne Wertung (ab 1.13.62). Gerechnet wird nur im Gerät, gespeichert wird nichts.

import { el, datumText } from '../ui/dom.js';
import { balken, inWorten, prozent, zahlOderNull } from './tracking-fazit.js';

const TAG = 24 * 60 * 60 * 1000;
const PAUSE = 10;              // so viele Tage ohne Haken, dann ist der nächste Haken ein neuer Beginn
const KURZ = 18, LANG = 45;    // Abstände außerhalb zählen nicht: Da fehlt wahrscheinlich ein Eintrag
const ANNAHME = 28;            // Länge, solange es noch keinen vollständigen Zyklus gibt
const DAUER = 5;               // Tage der Periode, solange nur der erste Tag angehakt ist
const MIN_TAGE = 5;
const MIN_ABSTAND = 0.2;       // Anteil der Tage, ab dem ein Unterschied genannt wird

const alsNr = (iso) => Math.round(Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8))) / TAG);
const alsIso = (nr) => new Date(nr * TAG).toISOString().slice(0, 10);

// Alle Tage mit Haken (als Tageszahl, aufsteigend)
function hakenTage(antworten) {
    const tage = new Set();
    for (const d of antworten) {
        const i = d.felder.findIndex((f) => f.rolle === 'zyklus');
        if (i !== -1) for (const z of d.zeilen) if (zahlOderNull(z.werte[i]) > 0) tage.add(alsNr(z.datum));
    }
    return [...tage].sort((a, b) => a - b);
}
const beginne = (tage) => tage.filter((t, i) => !i || t - tage[i - 1] > PAUSE);

// Dauer aller Perioden aus diesem Jahr und dem Vorjahr: vom ersten bis zum letzten Haken. Ein einzelner Haken zählt nicht,
// eine vielleicht noch laufende Periode auch nicht.
function dauern(tage, starts, heute) {
    return starts.map((s, i) => tage.filter((t) => t >= s && (starts[i + 1] == null || t < starts[i + 1])).pop() - s + 1)
        .filter((n, i) => n > 1 && n <= PAUSE && !(heute != null && heute - starts[i] < PAUSE));
}
const schnitt = (zahlen) => zahlen.reduce((s, n) => s + n, 0) / zahlen.length;

// Phase eines Tages. Die Zeit nach dem Eisprung dauert etwa 14 Tage, darum zählt der Abstand zum nächsten Beginn.
const PHASEN = ['Blutung', 'Nach der Blutung', 'Rund um den Eisprung', 'Nach dem Eisprung', 'Letzte 7 Tage vor der Blutung'];
const PHASEN_KURZ = ['Blutung', 'Nach der Blutung', 'Eisprung', 'Nach dem Eisprung', 'Vor der Blutung']; // unter dem Balken
// Die Farben im Balken haben keine Wertung. Die Blutung ist blutrot (Wunsch der Person).
const PHASEN_FARBEN = ['tracking-blutung', 'zelle-gelb', 'zelle-hellgruen', 'zelle-blau', 'zelle-violett'];
function phase(tag, starts, laenge, dauer) {
    let i = starts.length - 1;
    while (i >= 0 && starts[i] > tag) i--;
    if (i < 0) return null;
    let ende = starts[i + 1];
    if (ende == null || ende - starts[i] > LANG) ende = laenge ? starts[i] + laenge : null;
    if (tag - starts[i] < dauer) return PHASEN[0];
    if (ende == null || tag >= ende || ende - starts[i] < KURZ) return null;
    const rest = ende - tag;
    return rest <= 7 ? PHASEN[4] : rest <= 11 ? PHASEN[3] : rest <= 16 ? PHASEN[2] : PHASEN[1];
}

const istPhasenFeld = (f) => /^phase\b/.test(f.rolle || '');

// Werte eines Felds nach Phase sortiert: Map Phase → Werte. Doppelte Tage zählen einmal.
function nachPhase(f, antworten, starts, laenge, dauer) {
    const gruppen = new Map(PHASEN.map((p) => [p, []]));
    for (const d of antworten) {
        const i = d.felder.findIndex((x) => x.feld === f.feld && istPhasenFeld(x));
        if (i === -1) continue;
        for (const z of new Map(d.zeilen.map((x) => [x.datum, x])).values()) {
            const roh = z.werte[i];
            const p = roh == null || roh === '' ? null : phase(alsNr(z.datum), starts, laenge, dauer);
            if (p) gruppen.get(p).push(roh);
        }
    }
    return gruppen;
}

// Die zwei häufigsten Werte einer Phase in Worten, erst ab MIN_TAGE Tagen
function meist(f, werte) {
    if (werte.length < MIN_TAGE) return null;
    const oben = f.optionen.map((o) => [o.text, werte.filter((r) => String(r).trim() === o.wert).length])
        .filter(([, n]) => n).sort((a, b) => b[1] - a[1]).slice(0, 2);
    return oben.length ? f.feld + ': meist ' + oben.map(([text]) => '„' + text + '“').join(', dann ') : null;
}

function jePhase(f, gruppen) {
    const belegt = [...gruppen].filter(([, w]) => w.length);
    if (!belegt.length) return [el('h4', { text: f.feld + ' je Phase' }), el('p', { class: 'leise', text: 'Noch keine Tage eingetragen.' })];

    const schwere = f.rolle.slice(f.rolle.indexOf(':') + 1).split(',').map((t) => t.trim()).filter(Boolean);
    const namen = f.optionen.filter((o) => schwere.includes(o.wert.toLowerCase())).map((o) => o.text);
    const schwierig = (w) => w.filter((roh) => schwere.includes(String(roh).trim().toLowerCase())).length;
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
        el('p', { class: 'leise klein', text: 'Schwierig heißt hier: ' + namen.join(', ') + '.' })] : [])
    ];
}

const WOCHENTAGE = ['Do', 'Fr', 'Sa', 'So', 'Mo', 'Di', 'Mi']; // Tag 0 (1.1.1970) war ein Donnerstag
const datum = (nr) => datumText(alsIso(nr));
const datumLang = (nr) => WOCHENTAGE[nr % 7] + ', ' + datum(nr);
const inTagen = (n) => (n === 0 ? 'heute' : n === 1 ? 'morgen' : 'in ' + n + ' Tagen');
const zeile = (links, rechts, zusatz) => el('li', {}, [
    el('div', { class: 'tracking-fazit-zeile' }, [el('span', { text: links }), el('strong', { text: rechts })]),
    ...[].concat(zusatz || []).map((text) => el('p', { class: 'leise klein', text }))
]);
const liste = (kinder) => el('ul', { class: 'tracking-fazit-liste' }, kinder);

// Zeiträume der Phasen von einem Beginn bis zum nächsten, nach denselben Regeln wie phase()
function zeitraeume(start, ende, dauer) {
    return [[start, start + dauer - 1], [start + dauer, ende - 17], [ende - 16, ende - 12], [ende - 11, ende - 8], [ende - 7, ende - 1]]
        .map(([von, bis], i) => ({ name: PHASEN[i], kurz: PHASEN_KURZ[i], farbe: PHASEN_FARBEN[i], von: i ? Math.max(von, start + dauer) : von, bis }))
        .filter((z) => z.bis >= z.von);
}

// Ein Balken für den ganzen Zyklus: jede Phase so breit wie ihre Tage, darunter erster Tag und Name, der Strich steht bei heute
function phasenBalken(phasen, start, ende, heute) {
    const stelle = Math.min(100, (heute - start + 0.5) / (ende - start) * 100);
    const strich = el('span', { class: 'tracking-phasen-heute', attrs: { 'aria-hidden': 'true' } });
    strich.style.left = stelle + '%';
    const wort = el('span', { class: 'tracking-phasen-wort', text: 'Heute' });
    wort.style.left = Math.min(94, Math.max(6, stelle)) + '%';
    const breit = (knoten, z) => { knoten.style.flexGrow = String(z.bis - z.von + 1); return knoten; };
    return el('div', { class: 'tracking-phasen' }, [
        wort,
        el('div', { class: 'tracking-phasen-streifen' }, [
            el('div', { class: 'tracking-fazit-balken', attrs: { 'aria-hidden': 'true' } }, phasen.map((z) => breit(el('span', { class: z.farbe }), z))),
            strich
        ]),
        // Für sehr kurze Phasen ist kein Platz, dort bleibt die Beschriftung weg
        el('div', { class: 'tracking-phasen-namen' }, phasen.map((z) => breit(el('span', {}, z.bis - z.von < 2 ? [] : [
            el('strong', { text: datum(z.von).slice(0, 6) }), el('span', { text: z.kurz })
        ]), z)))
    ]);
}

// Oben groß, wann die nächste Blutung kommt, dann der Balken, dann heute, nächste Phase und die Durchschnittswerte
function vorhersage(start, laengen, laenge, dauerListe, dauer, heute, stimmung) {
    const ende = start + (laenge || ANNAHME);
    if (heute - start > LANG) {
        return [el('p', { text: 'Seit dem letzten eingetragenen Beginn sind ' + (heute - start) + ' Tage vergangen. Für eine Vorhersage fehlt der letzte Beginn.' })];
    }
    const phasen = zeitraeume(start, ende, dauer);
    const jetzt = phasen.findIndex((z) => heute >= z.von && heute <= z.bis);
    const danach = jetzt === -1 ? null : phasen[jetzt + 1];
    const rest = ende - heute;
    const tage = (n) => (n === 1 ? '1 Tag' : n + ' Tage');

    const werte = [zeile('Heute', 'Tag ' + (heute - start + 1), jetzt === -1 ? null : [phasen[jetzt].name, ...stimmung(phasen[jetzt].name)])];
    if (danach) werte.push(zeile('Nächste Phase', datumLang(danach.von), [danach.name + ', ' + inTagen(danach.von - heute), ...stimmung(danach.name)]));
    const min = Math.min(...laengen), max = Math.max(...laengen);
    werte.push(
        zeile('Zyklus im Durchschnitt', tage(ende - start), !laenge ? 'angenommen, bis zwei Beginne eingetragen sind' : min === max ? null : 'bisher ' + min + ' bis ' + max + ' Tage'),
        zeile('Blutung im Durchschnitt', tage(dauer), dauerListe.length ? null : 'angenommen, bis bei einer Blutung auch der letzte Tag angehakt ist'),
        zeile('Nächste Blutung wahrscheinlich', datumLang(ende), laenge && min !== max ? 'möglich vom ' + datum(start + min).slice(0, 6) + ' bis ' + datum(start + max).slice(0, 6) : null)
    );
    return [
        el('p', { class: 'tracking-naechste' }, [
            el('span', { text: 'Nächste Blutung' }),
            el('strong', { text: rest < 0 ? 'seit ' + (rest === -1 ? '1 Tag' : -rest + ' Tagen') + ' erwartet' : inTagen(rest) }),
            el('span', { text: datumLang(ende) + (rest < 0 ? ', vielleicht fehlt ein Eintrag' : '') })
        ]),
        phasenBalken(phasen, start, ende, heute),
        liste(werte)
    ];
}

// d = gewähltes Jahr, vorjahr = Antwort für das Jahr davor oder null, heuteIso nur im laufenden Jahr
export function zeichneZyklus(d, vorjahr, heuteIso) {
    const tage = hakenTage(vorjahr ? [vorjahr, d] : [d]);
    const starts = beginne(tage);
    const kinder = [];
    const box = () => el('div', { class: 'tracking-zyklus' }, kinder);
    if (!starts.length) {
        const haken = d.felder.filter((f) => f.rolle === 'zyklus').pop();
        kinder.push(el('p', { text: 'Noch kein Beginn eingetragen. Sobald ein Tag den Haken „' + haken.feld + '“ hat, steht hier die Vorhersage.' }));
        return box();
    }

    const laengen = starts.slice(1).map((s, i) => s - starts[i]).filter((l) => l >= KURZ && l <= LANG);
    const laenge = laengen.length ? Math.round(schnitt(laengen)) : null;
    const dauerListe = dauern(tage, starts, heuteIso ? alsNr(heuteIso) : null);
    const dauer = dauerListe.length ? Math.round(schnitt(dauerListe)) : DAUER;
    const letzter = starts[starts.length - 1];
    // Im laufenden Jahr zählen auch die Tage aus dem Vorjahr, sonst wäre im Januar alles leer
    const quellen = heuteIso && vorjahr ? [vorjahr, d] : [d];
    const phasenFelder = d.felder.filter(istPhasenFeld).map((f) => [f, nachPhase(f, quellen, starts, laenge, dauer)]);
    if (heuteIso) {
        const stimmung = (name) => phasenFelder.map(([f, g]) => meist(f, g.get(name))).filter(Boolean);
        kinder.push(...vorhersage(letzter, laengen, laenge, dauerListe, dauer, alsNr(heuteIso), stimmung));
    } else {
        kinder.push(el('p', { text: 'Letzter Beginn: ' + datum(letzter) + '.' }));
        if (laenge) kinder.push(el('p', { text: 'Länge: im Schnitt ' + laenge + ' Tage (aus ' + (laengen.length === 1 ? 'einem Zyklus' : laengen.length + ' Zyklen') + ').' }));
    }
    phasenFelder.forEach(([f, g]) => kinder.push(...jePhase(f, g)));
    return box();
}
