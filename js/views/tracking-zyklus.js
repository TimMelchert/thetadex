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

// Dauer der letzten sechs Perioden: vom ersten bis zum letzten Haken. Ein einzelner Haken zählt nicht,
// eine vielleicht noch laufende Periode auch nicht.
function dauern(tage, starts, heute) {
    return starts.map((s, i) => tage.filter((t) => t >= s && (starts[i + 1] == null || t < starts[i + 1])).pop() - s + 1)
        .filter((n, i) => n > 1 && n <= PAUSE && !(heute != null && heute - starts[i] < PAUSE)).slice(-6);
}
const schnitt = (zahlen) => zahlen.reduce((s, n) => s + n, 0) / zahlen.length;

// Phase eines Tages. Die Zeit nach dem Eisprung dauert etwa 14 Tage, darum zählt der Abstand zum nächsten Beginn.
const PHASEN = ['Periode', 'Nach der Periode', 'Rund um den Eisprung', 'Nach dem Eisprung', 'Letzte 7 Tage vor der Periode'];
// Die Farben im Balken haben keine Wertung.
const PHASEN_FARBEN = ['rosa', 'gelb', 'hellgruen', 'blau', 'violett'];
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

function jePhase(f, i, zeilen, starts, laenge, dauer) {
    const gruppen = new Map(PHASEN.map((p) => [p, []]));
    for (const z of new Map(zeilen.map((x) => [x.datum, x])).values()) {
        const roh = z.werte[i];
        const p = roh == null || roh === '' ? null : phase(alsNr(z.datum), starts, laenge, dauer);
        if (p) gruppen.get(p).push(roh);
    }
    const belegt = [...gruppen].filter(([, w]) => w.length);
    if (!belegt.length) return [];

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
const punkt = (farbe) => el('span', { class: 'tracking-phase-punkt zelle-' + farbe, attrs: { 'aria-hidden': 'true' } });
const zeile = (links, rechts, zusatz, farbe) => el('li', {}, [
    el('div', { class: 'tracking-fazit-zeile' }, [el('span', {}, [farbe ? punkt(farbe) : null, links]), el('strong', { text: rechts })]),
    zusatz ? el('p', { class: 'leise klein', text: zusatz }) : null
]);
const liste = (kinder) => el('ul', { class: 'tracking-fazit-liste' }, kinder);

// Zeiträume der Phasen von einem Beginn bis zum nächsten, nach denselben Regeln wie phase()
function zeitraeume(start, ende, dauer) {
    return [[start, start + dauer - 1], [start + dauer, ende - 17], [ende - 16, ende - 12], [ende - 11, ende - 8], [ende - 7, ende - 1]]
        .map(([von, bis], i) => ({ name: PHASEN[i], farbe: PHASEN_FARBEN[i], von: i ? Math.max(von, start + dauer) : von, bis }))
        .filter((z) => z.bis >= z.von);
}

// Ein Balken für den ganzen Zyklus: jede Phase so breit wie ihre Tage, der Strich steht bei heute
function phasenBalken(phasen, start, ende, heute, name) {
    const tag = heute - start + 1;
    const strich = el('span', { class: 'tracking-phasen-heute' });
    strich.style.left = Math.min(100, (tag - 0.5) / (ende - start) * 100) + '%';
    return el('div', { class: 'tracking-phasen', attrs: { role: 'img', 'aria-label': 'Heute Tag ' + tag + ' von ' + (ende - start) + (name ? ': ' + name : '') } }, [
        el('div', { class: 'tracking-fazit-balken' }, phasen.map((z) => {
            const teil = el('span', { class: 'zelle-' + z.farbe });
            teil.style.flexGrow = String(z.bis - z.von + 1);
            return teil;
        })),
        strich
    ]);
}

// Heute, nächste Phase, nächste Periode und die Rechnung dazu
function vorhersage(start, laengen, laenge, dauerListe, dauer, heute) {
    const ende = start + (laenge || ANNAHME);
    if (heute - start > LANG) {
        return [el('p', { text: 'Seit dem letzten eingetragenen Beginn sind ' + (heute - start) + ' Tage vergangen. Für eine Vorhersage fehlt der letzte Beginn.' })];
    }
    const phasen = zeitraeume(start, ende, dauer);
    const jetzt = phasen.findIndex((z) => heute >= z.von && heute <= z.bis);
    const danach = jetzt === -1 ? null : phasen[jetzt + 1];
    const wann = [zeile('Heute', 'Tag ' + (heute - start + 1), jetzt === -1 ? null : phasen[jetzt].name)];
    if (danach) wann.push(zeile('Nächste Phase', datumLang(danach.von), danach.name + ', ' + inTagen(danach.von - heute)));
    wann.push(zeile('Nächste Periode', datumLang(ende), heute > ende
        ? 'seit ' + (heute - ende === 1 ? 'einem Tag' : (heute - ende) + ' Tagen') + ' erwartet, vielleicht fehlt ein Eintrag'
        : inTagen(ende - heute)));

    const komma = (n) => String(Math.round(n * 10) / 10).replace('.', ',') + (Number.isInteger(n) ? '' : ', gerundet ' + Math.round(n));
    const rechnung = [];
    if (!laenge) rechnung.push('Länge: ' + ANNAHME + ' Tage angenommen, bis zwei Beginne eingetragen sind');
    else if (laengen.length === 1) rechnung.push('Länge: ' + laenge + ' Tage (ein Zyklus)');
    else rechnung.push('Länge: (' + laengen.join(' + ') + ') : ' + laengen.length + ' = ' + komma(schnitt(laengen)) + ' Tage');
    rechnung.push(dauerListe.length
        ? 'Dauer der Periode: ' + (dauerListe.length > 1 ? '(' + dauerListe.join(' + ') + ') : ' + dauerListe.length + ' = ' : '') + komma(schnitt(dauerListe)) + ' Tage'
        : 'Dauer der Periode: ' + DAUER + ' Tage angenommen, bis bei einer Periode auch der letzte Tag angehakt ist');
    rechnung.push('Nächste Periode: ' + datum(start) + ' + ' + (ende - start) + ' Tage = ' + datum(ende));
    rechnung.push('Eisprung etwa: ' + datum(ende) + ' − 14 Tage = ' + datum(ende - 14));
    const min = Math.min(...laengen), max = Math.max(...laengen);
    if (laengen.length > 1 && min !== max) rechnung.push('Spanne: Die Zyklen dauerten ' + min + ' bis ' + max + ' Tage, also ' + datum(start + min) + ' bis ' + datum(start + max));

    return [
        phasenBalken(phasen, start, ende, heute, jetzt === -1 ? '' : phasen[jetzt].name),
        liste(wann),
        el('h4', { text: 'Rechnung' }),
        el('ul', { class: 'tracking-fazit-saetze' }, rechnung.map((text) => el('li', { text }))),
        el('h4', { text: 'Dieser Zyklus' }),
        liste([...phasen.map((z, i) => zeile(z.name + (i === jetzt ? ' (heute)' : ''), datum(z.von).slice(0, 6) + ' bis ' + datum(z.bis).slice(0, 6), null, z.farbe)),
            zeile('Nächste Periode', datum(ende).slice(0, 6) + ' bis ' + datum(ende + dauer - 1).slice(0, 6), null, PHASEN_FARBEN[0])])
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

    const laengen = starts.slice(1).map((s, i) => s - starts[i]).filter((l) => l >= KURZ && l <= LANG).slice(-6);
    const laenge = laengen.length ? Math.round(schnitt(laengen)) : null;
    const dauerListe = dauern(tage, starts, heuteIso ? alsNr(heuteIso) : null);
    const dauer = dauerListe.length ? Math.round(schnitt(dauerListe)) : DAUER;
    const letzter = starts[starts.length - 1];
    if (heuteIso) {
        kinder.push(...vorhersage(letzter, laengen, laenge, dauerListe, dauer, alsNr(heuteIso)));
    } else {
        kinder.push(el('p', { text: 'Letzter Beginn: ' + datum(letzter) + '.' }));
        if (laenge) kinder.push(el('p', { text: 'Länge: im Schnitt ' + laenge + ' Tage (aus ' + (laengen.length === 1 ? 'einem Zyklus' : laengen.length + ' Zyklen') + ').' }));
    }
    d.felder.forEach((f, i) => { if (/^phase\b/.test(f.rolle || '')) kinder.push(...jePhase(f, i, d.zeilen, starts, laenge, dauer)); });
    return box();
}
