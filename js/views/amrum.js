// Urlaube → Unterreiter „Amrum“ (Schritt 22.2, docs/STAND.md 4 „Urlaube“): Inselkarte mit gelaufenen Wegen.
// Spaziergänge kommen als GPX-Datei aus einer Wander-App, die auch bei gesperrtem Handy aufzeichnet.
// Die Karte liegt in icons/karten/amrum.json (OpenStreetMap), kein Kartendienst erfährt etwas.
// Die GPX-Datei kommt in den Drive-Ordner „Thetadex Amrum“, die verkleinerte Spur ins Sheet „Amrum“ (Skript „amrum“).
// Im Gerät (thetadex_amrum) liegt eine Kopie der Spuren. Was noch nicht in Drive ist, wartet dort samt GPX-Text (thetadex_amrum_gpx_…).
// Alle Punkte sind ganze Meter ab der linken oberen Ecke der Karte (x nach rechts, y nach unten).

import { el, leeren, MONATE } from '../ui/dom.js';
import { lesen, schreiben, entfernen as vergessen } from '../store.js';
import { api } from '../api.js';
import { zeigeGespeichert } from '../ui/overlay.js';

const ARTEN = [
    { id: 'strand', titel: 'Strand', wo: 'am Strand' },
    { id: 'watt', titel: 'Watt', wo: 'im Watt' },
    { id: 'duene', titel: 'Dünen', wo: 'in den Dünen' },
    { id: 'wald', titel: 'Wald', wo: 'im Wald' },
    { id: 'ort', titel: 'Ort', wo: 'im Ort' },
    { id: 'wiese', titel: 'Wiesen und Felder', wo: 'auf Wiesen und Feldern' }
];
// Reihenfolge beim Zeichnen, Farben in css/base.css (--amrum-…)
const FLAECHEN = ['watt', 'insel', 'feld', 'duene', 'strand', 'wald', 'ort', 'wasser'];
// Breite der Wege in Metern und ab welcher Vergrößerung (Pixel je Meter) sie erscheinen: Hauptstraße bis Treppe
const WEGE = [{ b: 9, ab: 0 }, { b: 7, ab: 0.05 }, { b: 5, ab: 0.09 }, { b: 3.5, ab: 0.09 }, { b: 3.5, ab: 0.3 }];
const STUFEN = [{ ab: 1, titel: '1-mal' }, { ab: 2, titel: '2-mal' }, { ab: 3, titel: '3- bis 5-mal' }, { ab: 6, titel: 'öfter' }];
const stufe = (n) => STUFEN.findLastIndex((s) => n >= s.ab);

const MAX_ZOOM = 3;          // Pixel je Meter
const MAX_DATEI = 10e6;
const MAX_SPUR = 49000;      // Zeichen, mehr passt nicht in eine Zelle
const NAH = 15;              // so viele Meter neben dem Weg zählen noch (Handys messen ungenau)
const MIN_ABSCHNITT = 50;    // so viele Meter muss man in einem Abschnitt laufen, damit er zählt
const URLAUB_PAUSE = 14 * 864e5; // liegen mehr als 14 Tage dazwischen, beginnt ein neuer Urlaub

let karte = null; // geladene Karte, nur einmal

const abstand = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const km = (m) => (m / 1000).toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' km';
const zahl = (n, eins, viele) => n + ' ' + (n === 1 ? eins : viele);
const tagText = (ms) => new Date(ms).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
const uhrText = (ms) => new Date(ms).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
const wann = (g) => (g.start ? tagText(g.start) : 'ohne Datum');

// Eine Spur als kurzer Text: „s1:“, dann je Teil die Abstände von Punkt zu Punkt, Teile mit „.“ getrennt.
// Jede Zahl wird zu ein bis drei Zeichen (5 Bit je Zeichen, das sechste sagt „es geht weiter“, wie bei Source Maps).
const ZEICHEN = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
function einpacken(teile) {
    const text = (zahl) => {
        let n = zahl < 0 ? -zahl * 2 + 1 : zahl * 2, t = '';
        do { t += ZEICHEN[(n & 31) | (n > 31 ? 32 : 0)]; n >>= 5; } while (n);
        return t;
    };
    return 's1:' + teile.map((punkte) => punkte.map((p, i) => text(p[0] - (i ? punkte[i - 1][0] : 0)) + text(p[1] - (i ? punkte[i - 1][1] : 0))).join('')).join('.');
}
function spurTeile(spur) {
    return spur.slice(3).split('.').map((teil) => {
        const zahlen = [];
        let n = 0, bit = 0;
        for (const z of teil) {
            const w = ZEICHEN.indexOf(z);
            n |= (w & 31) << bit;
            bit += 5;
            if (!(w & 32)) { zahlen.push(n & 1 ? -(n >> 1) : n >> 1); n = bit = 0; }
        }
        return auspacken(zahlen);
    });
}

// Kartendaten: [x, y, dx, dy, …] → [[x, y], …]
function auspacken(liste) {
    const punkte = [];
    let x = 0, y = 0;
    for (let i = 0; i + 1 < liste.length; i += 2) punkte.push([x += liste[i], y += liste[i + 1]]);
    return punkte;
}

function linie(punkte, pfad = new Path2D()) {
    punkte.forEach((p, i) => (i ? pfad.lineTo(p[0], p[1]) : pfad.moveTo(p[0], p[1])));
    return pfad;
}

async function ladeKarte() {
    if (karte) return karte;
    const antwort = await fetch('icons/karten/amrum.json');
    if (!antwort.ok) throw new Error('Status ' + antwort.status);
    const d = await antwort.json();
    const flaechen = {};
    Object.entries(d.flaechen).forEach(([n, pfad]) => { flaechen[n] = new Path2D(pfad); });
    const wege = d.wege.map(([klasse, name, zaehlt, liste]) => {
        const punkte = auspacken(liste);
        let laenge = 0;
        for (let i = 1; i < punkte.length; i++) laenge += abstand(punkte[i - 1], punkte[i]);
        return { klasse, name: d.namen[name], zaehlt: Boolean(zaehlt), punkte, laenge, pfad: linie(punkte) };
    });
    const klassen = WEGE.map((_, k) => {
        const pfad = new Path2D();
        wege.filter((w) => w.klasse === k).forEach((w) => linie(w.punkte, pfad));
        return pfad;
    });
    const stege = new Path2D();
    d.stege.forEach((s) => linie(auspacken(s), stege));
    karte = { ...d, flaechen, wege, klassen, stege, abschnitte: d.abschnitte.map((a) => ({ name: a.n, art: a.a, pfad: new Path2D(a.d) })) };
    return karte;
}

// Alle „schritt“ Meter ein Punkt, damit auch Dateien mit weit auseinander liegenden Punkten lückenlos zählen
function verdichten(punkte, schritt) {
    const dicht = punkte.length ? [punkte[0]] : [];
    for (let i = 1; i < punkte.length; i++) {
        const [a, b] = [punkte[i - 1], punkte[i]];
        const n = Math.max(1, Math.ceil(abstand(a, b) / schritt));
        for (let k = 1; k <= n; k++) dicht.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
    }
    return dicht;
}

// Douglas-Peucker: Punkte weglassen, die weniger als „grenze“ Meter von der Linie abweichen
function vereinfachen(punkte, grenze) {
    const behalten = new Set([0, punkte.length - 1]);
    const offen = [[0, punkte.length - 1]];
    while (offen.length) {
        const [von, bis] = offen.pop();
        const [a, b] = [punkte[von], punkte[bis]];
        const l = abstand(a, b);
        let weit = grenze, index = -1;
        for (let i = von + 1; i < bis; i++) {
            const p = punkte[i];
            const t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / (l * l))) : 0;
            const w = abstand(p, [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
            if (w > weit) { weit = w; index = i; }
        }
        if (index > 0) { behalten.add(index); offen.push([von, index], [index, bis]); }
    }
    return punkte.filter((_, i) => behalten.has(i));
}

// GPX-Text → { start, ende, spur } oder ein Fehler mit Text für die Person
function gpxLesen(text) {
    const xml = new DOMParser().parseFromString(text, 'application/xml');
    if (xml.getElementsByTagName('parsererror').length || !xml.getElementsByTagNameNS('*', 'gpx').length) throw new Error('keine GPX-Datei');
    let gruppen = [...xml.getElementsByTagNameNS('*', 'trkseg')].map((s) => [...s.getElementsByTagNameNS('*', 'trkpt')]);
    if (!gruppen.length) gruppen = [...xml.getElementsByTagNameNS('*', 'rte')].map((s) => [...s.getElementsByTagNameNS('*', 'rtept')]);
    if (!gruppen.some((g) => g.length)) throw new Error('keine Aufzeichnung in der Datei');
    const teile = [];
    let start = null, ende = null;
    gruppen.forEach((gruppe) => {
        let teil = [], letzte = null, verworfen = 0;
        const fertig = () => { if (teil.length > 1) teile.push(teil); teil = []; letzte = null; verworfen = 0; };
        gruppe.forEach((p) => {
            const lat = parseFloat(p.getAttribute('lat')), lon = parseFloat(p.getAttribute('lon'));
            const xy = [Math.round((lon - karte.lon0) * karte.mx), Math.round((karte.lat0 - lat) * karte.my)];
            // Alles außerhalb der Karte wird nicht gespeichert
            if (!(xy[0] >= 0 && xy[0] <= karte.breite && xy[1] >= 0 && xy[1] <= karte.hoehe)) return fertig();
            const z = p.getElementsByTagNameNS('*', 'time')[0];
            const zeit = z ? Date.parse(z.textContent.trim()) || null : null;
            if (letzte) {
                const weg = abstand(letzte.xy, xy);
                // Sprung im Standort (schneller als 36 km/h): einzelne Punkte weglassen, nach dreien neu ansetzen
                if (weg > 50 && zeit && letzte.zeit && weg / Math.max(1, (zeit - letzte.zeit) / 1000) > 10) {
                    if (++verworfen < 3) return undefined;
                    fertig();
                } else if (weg > 500) fertig(); // Lücke in der Aufzeichnung nicht als gelaufen verbinden
            }
            teil.push(xy);
            letzte = { xy, zeit };
            verworfen = 0;
            if (zeit) { start = Math.min(start ?? zeit, zeit); ende = Math.max(ende ?? zeit, zeit); }
            return undefined;
        });
        fertig();
    });
    if (!teile.length) throw new Error('liegt nicht auf Amrum');
    return { start, ende, spur: einpacken(teile.map((t) => vereinfachen(t, 3))) };
}

// Welche Wege, Abschnitte und Untergründe hat ein Spaziergang berührt? Wege und Abschnitte zählen je Spaziergang einmal.
function auswerten(spur) {
    const ctx = document.createElement('canvas').getContext('2d');
    const drin = (pfad, p) => ctx.isPointInPath(pfad, p[0], p[1], 'evenodd');
    const f = karte.flaechen;
    const arten = {}, abschnitte = new Map(), raster = new Map();
    spurTeile(spur).forEach((punkte) => {
        const dicht = verdichten(punkte, 10);
        dicht.forEach((p, i) => {
            const feld = Math.floor(p[0] / NAH) + ',' + Math.floor(p[1] / NAH);
            if (!raster.has(feld)) raster.set(feld, []);
            raster.get(feld).push(p);
            if (!i) return;
            const weg = abstand(dicht[i - 1], p);
            const teil = karte.abschnitte.find((a) => drin(a.pfad, p));
            if (teil) abschnitte.set(teil.name, (abschnitte.get(teil.name) || 0) + weg);
            const art = teil ? teil.art
                : drin(f.strand, p) ? 'strand' : drin(f.wald, p) ? 'wald' : drin(f.ort, p) ? 'ort' : drin(f.duene, p) ? 'duene'
                    : drin(f.insel, p) ? 'wiese' : drin(f.watt, p) ? 'watt' : null; // null = Wasser (Fähre), zählt nicht
            if (art) arten[art] = (arten[art] || 0) + weg;
        });
    });
    const nah = (p) => {
        const x = Math.floor(p[0] / NAH), y = Math.floor(p[1] / NAH);
        for (let i = x - 1; i <= x + 1; i++) {
            for (let j = y - 1; j <= y + 1; j++) {
                if ((raster.get(i + ',' + j) || []).some((q) => abstand(p, q) <= NAH)) return true;
            }
        }
        return false;
    };
    // Ein Weg zählt, wenn man drei Viertel davon gelaufen ist, ein kurzes Stück nur ganz
    const wege = karte.wege.flatMap((w, i) => {
        if (!w.zaehlt) return [];
        const probe = verdichten(w.punkte, 10);
        return probe.filter(nah).length >= probe.length * (w.laenge < 40 ? 1 : 0.75) ? [i] : [];
    });
    return {
        stand: karte.stand,
        arten: Object.fromEntries(Object.entries(arten).map(([a, m]) => [a, Math.round(m)])),
        abschnitte: [...abschnitte].filter(([, m]) => m >= MIN_ABSCHNITT).map(([n]) => n),
        wege
    };
}

const strecke = (g) => Object.values(g.ergebnis.arten).reduce((a, b) => a + b, 0);

// Spaziergänge, zwischen denen höchstens 14 Tage liegen, gehören zu einem Urlaub
function urlaubeAus(gaenge) {
    const liste = [];
    gaenge.filter((g) => g.start).sort((a, b) => a.start - b.start).forEach((g) => {
        const u = liste.at(-1);
        if (u && g.start - u.bis <= URLAUB_PAUSE) { u.bis = g.start; u.gaenge.push(g); } else liste.push({ id: 'u' + g.start, von: g.start, bis: g.start, gaenge: [g] });
    });
    liste.forEach((u) => {
        const d = new Date(u.von);
        u.titel = MONATE[d.getMonth()] + ' ' + d.getFullYear() + ' (' + tagText(u.von) + (tagText(u.von) === tagText(u.bis) ? '' : ' bis ' + tagText(u.bis)) + ')';
    });
    return liste.reverse();
}

// Die Ersten einer Rangliste [[Name, Anzahl], …] als Text: „A“ (3-mal), bei Gleichstand höchstens drei Namen
function spitze(rang) {
    const n = rang[0][1];
    const gleich = rang.filter((r) => r[1] === n).map((r) => '„' + r[0] + '“');
    if (gleich.length === 1) return gleich[0] + ' (' + n + '-mal)';
    const namen = gleich.length > 3 ? [...gleich.slice(0, 3), zahl(gleich.length - 3, 'weiterer', 'weitere')] : gleich;
    return namen.slice(0, -1).join(', ') + ' und ' + namen.at(-1) + ' (je ' + n + '-mal)';
}

// Fazit in Sätzen. summen = Untergründe mit Metern, wege und abschnitte = Ranglisten [[Name, Anzahl], …], ich = eigener Name
function fazit(liste, summen, wege, abschnitte, ich, familie) {
    const gesamt = summen.reduce((s, a) => s + a.m, 0);
    const teil = (a) => a.wo + ' (' + Math.round(a.m / gesamt * 100) + ' %)';
    const namen = namenIn(liste);
    const [war, ist] = namen.length > 1 ? ['Ihr wart', 'seid'] : namen[0] === ich || (!namen[0] && !familie) ? ['Du warst', 'bist'] : [(namen[0] || 'Jemand') + ' war', 'ist'];
    const saetze = [(liste.length === 1 ? war.split(' ').slice(0, -1).join(' ') + ' ' + ist + ' ' : war + ' ' + liste.length + '-mal spazieren und ' + ist + ' ') + km(gesamt) + ' gelaufen, am meisten '
        + teil(summen[0]) + (summen[1] ? ', danach ' + teil(summen[1]) : '') + '.'];
    if (liste.length > 1) {
        if (wege.length) saetze.push(wege[0][1] > 1 ? 'Am häufigsten gegangen: ' + spitze(wege) + '.' : 'Kein Weg mit Namen kommt zweimal vor.');
        const lang = liste.reduce((a, g) => (strecke(g) > strecke(a) ? g : a));
        saetze.push('Längster Spaziergang: ' + km(strecke(lang)) + (lang.start ? ' am ' + tagText(lang.start) : '') + (namen.length > 1 && lang.name ? ' (' + lang.name + ')' : '') + '.');
    }
    const strand = abschnitte.filter(([n]) => n.startsWith('Strand'));
    if (!strand.length) saetze.push(liste.length > 1 ? 'Der Strand fehlt noch.' : 'Der Strand war nicht dabei.');
    else if (strand[0][1] > 1) saetze.push('Am Strand am häufigsten: ' + spitze(strand) + '.');
    else saetze.push('Am Strand: ' + zahl(strand.length, 'Abschnitt', 'Abschnitte') + '.');
    return saetze;
}

// Alle Namen (ohne Namen = leer), jeder einmal
const namenIn = (gaenge) => [...new Set(gaenge.map((g) => g.name || ''))].sort((a, b) => a.localeCompare(b, 'de'));

// familie = Familien-Link (js/views/amrum-familie.js): ohne Löschen. ruf = Anfrage ans Skript „amrum“.
export function amrumTeil({ familie = false, ruf = (action, daten) => api('amrum', action, daten) } = {}) {
    let gaenge = lesen('amrum', []);
    let wer = 'alle';      // alle oder n… (ein Name)
    let filter = 'alle';   // alle, u… (ein Urlaub) oder g… (ein Spaziergang)
    let spuren = false;
    let zaehler = { wege: new Map(), abschnitte: new Map() }; // Nummer oder Name → Liste der Spaziergänge
    let gewaehlt = null;   // angetippter Weg oder Abschnitt
    let sendet = false;    // gegen doppeltes Senden
    let driveFehler = '';
    const sicht = { x: 0, y: 0, z: 0 }; // Mitte in Metern, Pixel je Meter

    const leinwand = el('canvas', { attrs: { tabindex: '0', role: 'img', 'aria-label': 'Karte von Amrum. Verschieben mit den Pfeiltasten, Zoomen mit Plus und Minus.' } });
    const status = el('p', { class: 'meldung', attrs: { role: 'status', 'aria-live': 'polite' } });
    const ladeText = el('p', { class: 'meldung', attrs: { role: 'status', 'aria-live': 'polite' }, text: 'Lädt Karte …' });
    const auskunft = el('p', { class: 'amrum-auskunft', attrs: { role: 'status', 'aria-live': 'polite' } });
    const zusammen = el('div');
    const driveText = el('p', { class: 'leise amrum-drive', attrs: { role: 'status', 'aria-live': 'polite' } });
    const driveKnopf = el('button', { class: 'knopf knopf-zweit', text: familie ? 'Neu laden' : 'Mit Drive abgleichen', attrs: { type: 'button' }, on: { click: () => abgleichen() } });
    const wahl = el('select', { class: 'amrum-wahl', attrs: { 'aria-label': 'Zeitraum' }, on: { change: () => { filter = wahl.value; rechnen(); } } });
    const werWahl = el('select', { class: 'amrum-wahl', attrs: { 'aria-label': 'Person' }, on: { change: () => { wer = werWahl.value; rechnen(); } } });
    const namensFeld = el('input', { attrs: { type: 'text', id: 'amrum-name', maxlength: '40', autocomplete: 'given-name' }, on: { change: () => { schreiben('amrum_name', namensFeld.value.trim()); if (karte) rechnen(); } } });
    namensFeld.value = lesen('amrum_name', '') || '';
    const spurenHaken = el('input', { attrs: { type: 'checkbox' }, on: { change: () => { spuren = spurenHaken.checked; zeichnen(); } } });
    const datei = el('input', { attrs: { type: 'file', multiple: true, hidden: true }, on: { change: () => dateienLaden() } });
    const ladeKnopf = el('button', { class: 'knopf knopf-zweit', text: 'GPX-Datei laden', attrs: { type: 'button', disabled: true }, on: { click: () => {
        if (namensFeld.value.trim()) { datei.click(); return; }
        status.textContent = 'Bitte erst eintragen, wer gelaufen ist.';
        namensFeld.focus();
    } } });

    // --- Zeichnen ---
    const kleinsterZoom = () => Math.min(leinwand.clientWidth / karte.breite, leinwand.clientHeight / karte.hoehe);
    let geplant = false;
    function zeichnen() {
        if (geplant || !karte) return;
        geplant = true;
        requestAnimationFrame(() => { geplant = false; malen(); });
    }

    function malen() {
        const b = leinwand.clientWidth, h = leinwand.clientHeight;
        if (!b || !h) return;
        const dichte = Math.min(window.devicePixelRatio || 1, 2);
        if (leinwand.width !== Math.round(b * dichte) || leinwand.height !== Math.round(h * dichte)) {
            leinwand.width = Math.round(b * dichte);
            leinwand.height = Math.round(h * dichte);
        }
        const stil = getComputedStyle(leinwand);
        const farbe = (n) => stil.getPropertyValue('--amrum-' + n).trim();
        const z = sicht.z = Math.min(MAX_ZOOM, Math.max(kleinsterZoom(), sicht.z));
        sicht.x = Math.min(karte.breite, Math.max(0, sicht.x));
        sicht.y = Math.min(karte.hoehe, Math.max(0, sicht.y));
        const c = leinwand.getContext('2d');
        const px = 1 / z; // ein Bildschirmpixel in Metern
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.fillStyle = farbe('meer');
        c.fillRect(0, 0, leinwand.width, leinwand.height);
        c.setTransform(dichte * z, 0, 0, dichte * z, dichte * (b / 2 - sicht.x * z), dichte * (h / 2 - sicht.y * z));
        c.lineJoin = c.lineCap = 'round';
        FLAECHEN.forEach((n) => { c.fillStyle = farbe(n); c.fill(karte.flaechen[n], 'evenodd'); });
        if (z > 0.15) { c.fillStyle = farbe('haeuser'); c.fill(karte.flaechen.haeuser, 'evenodd'); }

        // Besuchte Abschnitte von Strand und Watt
        c.globalAlpha = 0.6;
        karte.abschnitte.forEach((a) => {
            const n = (zaehler.abschnitte.get(a.name) || []).length;
            if (n) { c.fillStyle = farbe('mal-' + stufe(n)); c.fill(a.pfad, 'evenodd'); }
        });
        c.globalAlpha = 1;
        c.strokeStyle = farbe('rand');
        c.lineWidth = px * 0.6;
        if (z > 0.15) karte.abschnitte.forEach((a) => c.stroke(a.pfad));

        // Wege: erst ein dunkler Rand, dann die helle Straße; Pfade nur als braune Linie
        for (let k = WEGE.length - 1; k >= 0; k--) {
            if (z < WEGE[k].ab) continue;
            const breite = Math.max(WEGE[k].b, px * (k < 2 ? 2.4 : 1.1));
            if (k < 3 && z > 0.15) { c.strokeStyle = farbe('wegrand'); c.lineWidth = breite + px * 1.5; c.stroke(karte.klassen[k]); }
            c.strokeStyle = farbe(k < 3 ? 'strasse' : 'pfad');
            c.lineWidth = k < 3 ? breite : Math.min(breite, px * 2.5);
            c.stroke(karte.klassen[k]);
        }
        c.strokeStyle = farbe('pfad');
        c.lineWidth = Math.max(2, px * 1.5);
        c.stroke(karte.stege);
        STUFEN.forEach((_, s) => {
            c.strokeStyle = farbe('mal-' + s);
            c.lineWidth = Math.max(6, px * 3.5);
            zaehler.wege.forEach((liste, i) => { if (stufe(liste.length) === s) c.stroke(karte.wege[i].pfad); });
        });
        if (spuren) {
            c.strokeStyle = farbe('spur');
            c.lineWidth = px * 1.8;
            sichtbare().forEach((g) => spurTeile(g.spur).forEach((t) => c.stroke(linie(t))));
        }
        if (gewaehlt) {
            c.strokeStyle = farbe('schrift');
            c.lineWidth = px * 2.5;
            c.stroke(gewaehlt.pfad);
        }
        beschriften(c, z, dichte, b, h, farbe);
    }

    function beschriften(c, z, dichte, b, h, farbe) {
        const belegt = [];
        const schreibe = (text, x, y, groesse, fett, winkel = 0) => {
            c.font = (fett ? '700 ' : '') + groesse + 'px system-ui, sans-serif';
            const w = c.measureText(text).width;
            const bw = Math.abs(Math.cos(winkel)) * w + Math.abs(Math.sin(winkel)) * groesse, bh = Math.abs(Math.sin(winkel)) * w + groesse;
            const kasten = [x - bw / 2 - 4, y - bh / 2 - 2, x + bw / 2 + 4, y + bh / 2 + 2];
            if (kasten[2] < 0 || kasten[3] < 0 || kasten[0] > b || kasten[1] > h) return;
            if (belegt.some((k) => kasten[0] < k[2] && kasten[2] > k[0] && kasten[1] < k[3] && kasten[3] > k[1])) return;
            belegt.push(kasten);
            c.setTransform(dichte, 0, 0, dichte, dichte * x, dichte * y);
            c.rotate(winkel);
            c.strokeStyle = farbe('schein');
            c.lineWidth = 3;
            c.strokeText(text, 0, 0);
            c.fillStyle = farbe('schrift');
            c.fillText(text, 0, 0);
        };
        const ort = (x, y) => [(x - sicht.x) * z + b / 2, (y - sicht.y) * z + h / 2];
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        karte.beschriftung.forEach(([text, x, y, rang]) => {
            if (rang === 3 && z < 0.12) return;
            schreibe(text, ...ort(x, y), [0, 15, 13, 12][rang], rang === 1);
        });
        if (z > 0.22) {
            karte.abschnitte.forEach((a) => {
                if (!a.mitte) a.mitte = mitte(a.pfad);
                if (a.mitte) schreibe(a.name, ...ort(...a.mitte), 11, false);
            });
        }
        if (z < 0.5) return;
        const gezeigt = [];
        karte.wege.forEach((w) => {
            if (!w.name || w.punkte.length < 2) return;
            // Name auf das längste gerade Stück des Wegs
            let i = 1;
            for (let k = 2; k < w.punkte.length; k++) if (abstand(w.punkte[k - 1], w.punkte[k]) > abstand(w.punkte[i - 1], w.punkte[i])) i = k;
            const [p, q] = [w.punkte[i - 1], w.punkte[i]];
            const [x, y] = ort((p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
            if (x < 0 || y < 0 || x > b || y > h || gezeigt.some((g) => g[0] === w.name && Math.hypot(g[1] - x, g[2] - y) < 220)) return;
            let winkel = Math.atan2(q[1] - p[1], q[0] - p[0]);
            if (Math.abs(winkel) > Math.PI / 2) winkel -= Math.sign(winkel) * Math.PI;
            gezeigt.push([w.name, x, y]);
            schreibe(w.name, x, y, 11, false, winkel);
        });
    }

    // Ein Punkt mitten in der Fläche: die Mitte aller Rasterpunkte, die darin liegen
    function mitte(pfad) {
        const c = document.createElement('canvas').getContext('2d');
        const punkte = [];
        for (let x = 0; x < karte.breite; x += 60) for (let y = 0; y < karte.hoehe; y += 60) if (c.isPointInPath(pfad, x, y, 'evenodd')) punkte.push([x, y]);
        if (!punkte.length) return null;
        const m = [0, 1].map((k) => punkte.reduce((s, p) => s + p[k], 0) / punkte.length);
        return punkte.reduce((a, p) => (abstand(p, m) < abstand(a, m) ? p : a));
    }

    // --- Bewegen: ziehen, zwei Finger, Mausrad, Tasten, Knöpfe ---
    function zoomen(faktor, sx = leinwand.clientWidth / 2, sy = leinwand.clientHeight / 2) {
        if (!karte) return;
        const alt = sicht.z;
        sicht.z = Math.min(MAX_ZOOM, Math.max(kleinsterZoom(), alt * faktor));
        // Der Punkt unter dem Finger bleibt stehen
        sicht.x += (sx - leinwand.clientWidth / 2) * (1 / alt - 1 / sicht.z);
        sicht.y += (sy - leinwand.clientHeight / 2) * (1 / alt - 1 / sicht.z);
        zeichnen();
    }
    function ganzeInsel() {
        Object.assign(sicht, { x: karte.breite / 2, y: karte.hoehe / 2, z: 0 });
        zeichnen();
    }

    const finger = new Map();
    let gezogen = 0;
    leinwand.addEventListener('pointerdown', (ev) => {
        if (!finger.size) gezogen = 0; else gezogen = 99; // zwei Finger sind nie ein Tipp
        finger.set(ev.pointerId, [ev.offsetX, ev.offsetY]);
        leinwand.setPointerCapture(ev.pointerId);
    });
    leinwand.addEventListener('pointermove', (ev) => {
        const alt = finger.get(ev.pointerId);
        if (!alt || !karte) return;
        const neu = [ev.offsetX, ev.offsetY];
        const anderer = [...finger].find(([id]) => id !== ev.pointerId);
        finger.set(ev.pointerId, neu);
        gezogen += abstand(alt, neu);
        const teil = anderer ? 2 : 1; // bei zwei Fingern verschiebt sich die Mitte nur halb so weit
        sicht.x -= (neu[0] - alt[0]) / sicht.z / teil;
        sicht.y -= (neu[1] - alt[1]) / sicht.z / teil;
        if (anderer) {
            const a = anderer[1];
            zoomen(abstand(neu, a) / Math.max(1, abstand(alt, a)), (neu[0] + a[0]) / 2, (neu[1] + a[1]) / 2);
        }
        zeichnen();
    });
    leinwand.addEventListener('pointerup', (ev) => {
        if (finger.delete(ev.pointerId) && !finger.size && gezogen < 8) tippen(ev.offsetX, ev.offsetY);
    });
    leinwand.addEventListener('pointercancel', (ev) => finger.delete(ev.pointerId));
    leinwand.addEventListener('wheel', (ev) => { ev.preventDefault(); zoomen(Math.exp(-ev.deltaY * (ev.deltaMode ? 0.05 : 0.0015)), ev.offsetX, ev.offsetY); }, { passive: false });
    leinwand.addEventListener('keydown', (ev) => {
        const schritt = { ArrowLeft: [-60, 0], ArrowRight: [60, 0], ArrowUp: [0, -60], ArrowDown: [0, 60] }[ev.key];
        if (schritt && karte) { sicht.x += schritt[0] / sicht.z; sicht.y += schritt[1] / sicht.z; zeichnen(); }
        else if (ev.key === '+') zoomen(1.5);
        else if (ev.key === '-') zoomen(1 / 1.5);
        else return;
        ev.preventDefault();
    });

    // Tipp auf die Karte: Weg in der Nähe, sonst Abschnitt von Strand oder Watt
    function tippen(sx, sy) {
        if (!karte) return;
        const p = [sicht.x + (sx - leinwand.clientWidth / 2) / sicht.z, sicht.y + (sy - leinwand.clientHeight / 2) / sicht.z];
        const c = leinwand.getContext('2d');
        c.save();
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.lineWidth = 24 / sicht.z;
        const treffer = karte.wege.map((w, i) => ({ w, i })).filter(({ w }) => w.zaehlt && sicht.z >= WEGE[w.klasse].ab && c.isPointInStroke(w.pfad, ...p));
        // Von mehreren Wegen der nächste
        const naehe = (w) => Math.min(...verdichten(w.punkte, 5).map((q) => abstand(p, q)));
        treffer.sort((a, b) => naehe(a.w) - naehe(b.w));
        const abschnitt = karte.abschnitte.find((a) => c.isPointInPath(a.pfad, ...p, 'evenodd'));
        c.restore();
        // Am Strand zählt der Abschnitt, außer man tippt auf einen schon gelaufenen Weg
        const weg = abschnitt ? treffer.find((t) => zaehler.wege.has(t.i)) : treffer[0];
        if (weg) gewaehlt = { titel: weg.w.name || 'Weg ohne Namen', pfad: weg.w.pfad, liste: zaehler.wege.get(weg.i) || [] };
        else if (abschnitt) gewaehlt = { titel: abschnitt.name, pfad: abschnitt.pfad, liste: zaehler.abschnitte.get(abschnitt.name) || [] };
        else gewaehlt = null;
        zeigeAuskunft();
        zeichnen();
    }

    function zeigeAuskunft() {
        if (!gewaehlt) { auskunft.textContent = 'Tippe auf einen Weg oder Strandabschnitt, um zu sehen, wie oft und wann er gelaufen wurde.'; return; }
        const n = gewaehlt.liste.length;
        auskunft.replaceChildren(
            el('strong', { text: gewaehlt.titel }),
            ' · ' + (n ? n + '-mal gelaufen: ' + [...new Set(gewaehlt.liste.map((g) => wann(g) + (g.name ? ' (' + g.name + ')' : '')))].join(', ') : 'noch nicht gelaufen')
        );
    }

    // --- Zählen und Statistik ---
    const sichtbare = () => {
        const einer = gaenge.filter((g) => g.id === filter);
        if (einer.length) return einer;
        const u = urlaubeAus(gaenge).find((x) => x.id === filter);
        return (u ? u.gaenge : gaenge).filter((g) => wer === 'alle' || wer === 'n' + (g.name || ''));
    };

    function rechnen() {
        const urlaube = urlaubeAus(gaenge);
        const einzeln = gaenge.find((g) => g.id === filter);
        if (filter !== 'alle' && !einzeln && !urlaube.some((u) => u.id === filter)) filter = 'alle';
        wahl.replaceChildren(
            el('option', { text: 'Alle Spaziergänge', attrs: { value: 'alle' } }),
            ...urlaube.map((u) => el('option', { text: 'Urlaub ' + u.titel, attrs: { value: u.id } })),
            ...(einzeln ? [el('option', { text: 'Nur ' + wann(einzeln) + (einzeln.start ? ', ' + uhrText(einzeln.start) : ''), attrs: { value: einzeln.id } })] : [])
        );
        const namen = namenIn(gaenge);
        if (!namen.some((n) => wer === 'n' + n)) wer = 'alle';
        werWahl.replaceChildren(el('option', { text: 'Alle Personen', attrs: { value: 'alle' } }), ...namen.map((n) => el('option', { text: n || 'ohne Namen', attrs: { value: 'n' + n } })));
        werWahl.value = wer;
        werWahl.hidden = namen.length < 2 || Boolean(einzeln);
        wahl.value = filter;
        wahl.hidden = urlaube.length < 2 && !einzeln; // bei nur einem Urlaub gibt es nichts zu wählen
        zaehler = { wege: new Map(), abschnitte: new Map() };
        const dazu = (karteVon, schluessel, g) => { if (!karteVon.has(schluessel)) karteVon.set(schluessel, []); karteVon.get(schluessel).push(g); };
        [...sichtbare()].sort((a, b) => (b.start || 0) - (a.start || 0)).forEach((g) => {
            g.ergebnis.wege.forEach((i) => dazu(zaehler.wege, i, g));
            g.ergebnis.abschnitte.forEach((n) => dazu(zaehler.abschnitte, n, g));
        });
        gewaehlt = null;
        zeigeAuskunft();
        zeigeStatistik();
        zeichnen();
    }

    function zeigeStatistik() {
        leeren(zusammen);
        const liste = sichtbare();
        if (!liste.length) {
            zusammen.append(el('p', { class: 'leise', text: gaenge.length ? 'Für diese Auswahl gibt es keine Spaziergänge.' : 'Noch keine Spaziergänge. Zeichne mit der App „Amrum Spuren“ auf. Mit eingeschaltetem Hochladen erscheinen sie hier von selbst, sonst lade unten die GPX-Datei.' }));
            return;
        }
        const summen = ARTEN.map((a) => ({ ...a, m: liste.reduce((s, g) => s + (g.ergebnis.arten[a.id] || 0), 0) })).filter((a) => a.m).sort((a, b) => b.m - a.m);
        const gesamt = summen.reduce((s, a) => s + a.m, 0);
        const straende = karte.abschnitte.filter((a) => a.art === 'strand');
        const besucht = straende.filter((a) => zaehler.abschnitte.has(a.name)).length;
        const wegeKm = [...zaehler.wege.keys()].reduce((s, i) => s + karte.wege[i].laenge, 0);
        const alleKm = karte.wege.filter((w) => w.zaehlt).reduce((s, w) => s + w.laenge, 0);
        const oft = [...zaehler.abschnitte].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0], 'de', { numeric: true })).map(([n, g]) => [n, g.length]);
        // Straßen und Wege mit Namen: je Name zählt ein Spaziergang einmal, auch über mehrere Stücke
        const namen = new Map();
        zaehler.wege.forEach((g, i) => {
            const n = karte.wege[i].name;
            if (n) namen.set(n, new Set([...(namen.get(n) || []), ...g]));
        });
        const wegeOft = [...namen].sort((a, b) => b[1].size - a[1].size || a[0].localeCompare(b[0], 'de')).map(([n, g]) => [n, g.size]);
        const rang = (eintraege) => el('ol', { class: 'amrum-rang' }, eintraege.map(([n, k]) => el('li', {}, [el('span', { text: n }), el('strong', { text: k + '-mal' })])));

        zusammen.append(
            el('h2', { text: zahl(liste.length, 'Spaziergang', 'Spaziergänge') + ', ' + km(gesamt) }),
            el('p', { class: 'amrum-fazit', text: fazit(liste, summen, wegeOft, oft, namensFeld.value.trim(), familie).join(' ') }),
            el('p', { class: 'leise', text: besucht + ' von ' + straende.length + ' Strandabschnitten und ' + km(wegeKm) + ' von ' + km(alleKm) + ' Wegen gelaufen' }),
            el('ul', { class: 'amrum-arten' }, summen.map((a) => {
                const balken = el('span', { class: 'amrum-balken', attrs: { 'data-art': a.id } });
                balken.style.width = (a.m / summen[0].m * 100) + '%';
                return el('li', {}, [el('span', { text: a.titel }), el('strong', { text: km(a.m) + ' · ' + Math.round(a.m / gesamt * 100) + ' %' }), balken]);
            }))
        );
        if (oft.length) zusammen.append(el('h3', { text: 'Am häufigsten an Strand und Watt' }), rang(oft.slice(0, 8)));
        if (wegeOft.length) zusammen.append(el('h3', { text: 'Häufigste Straßen und Wege' }), rang(wegeOft.slice(0, 8)));
        zusammen.append(
            el('h3', { text: 'Spaziergänge' }),
            el('ul', { class: 'amrum-gaenge' }, [...liste].sort((a, b) => (b.start || 0) - (a.start || 0)).map((g) => {
                const name = wann(g) + (g.start ? ', ' + uhrText(g.start) + ' bis ' + uhrText(g.ende) + ' Uhr' : '');
                return el('li', {}, [
                    el('span', {}, [el('strong', { text: name }), el('span', { text: (g.name ? g.name + ' · ' : '') + km(strecke(g)) })]),
                    el('button', { class: 'knopf knopf-zweit', text: 'Zeigen', attrs: { type: 'button', 'aria-label': 'Zeigen: ' + name }, on: { click: () => zeigeGang(g) } }),
                    familie && !g.offen ? null : el('button', { class: 'knopf knopf-zweit', text: 'Löschen', attrs: { type: 'button', 'aria-label': 'Löschen: ' + name }, on: { click: () => entfernen(g, name) } })
                ]);
            }))
        );
    }

    function zeigeGang(g) {
        filter = g.id;
        spuren = spurenHaken.checked = true;
        rechnen();
        const punkte = spurTeile(g.spur).flat();
        const [x, y] = [0, 1].map((k) => punkte.map((p) => p[k]));
        const [x0, x1, y0, y1] = [Math.min(...x), Math.max(...x), Math.min(...y), Math.max(...y)];
        Object.assign(sicht, { x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: 0.85 * Math.min(leinwand.clientWidth / Math.max(200, x1 - x0), leinwand.clientHeight / Math.max(200, y1 - y0)) });
        zeichnen();
        leinwand.scrollIntoView({ block: 'center' });
    }

    // Noch nicht in Drive: nur hier löschen. Sonst zuerst im Skript, damit nichts wiederkommt.
    async function entfernen(g, name) {
        if (!confirm('Diesen Spaziergang löschen (' + name + ')?' + (g.offen ? '' : ' Die GPX-Datei kommt in den Papierkorb von Drive.'))) return;
        if (g.offen && sendet) { status.textContent = 'Wird gerade gesendet. Bitte gleich nochmal versuchen.'; return; }
        if (!g.offen) {
            status.textContent = 'Lösche …';
            try {
                await ruf('spaziergang_loeschen', { id: g.id });
            } catch (e) {
                if (e.code !== 'fehlt') { status.textContent = 'NICHT gelöscht: ' + e.message; return; }
            }
        }
        gaenge = gaenge.filter((x) => x.id !== g.id);
        status.textContent = schreiben('amrum', gaenge) ? '' : 'Der Speicher im Gerät ist gesperrt.';
        vergessen('amrum_gpx_' + g.id);
        rechnen();
    }

    // --- GPX-Dateien laden ---
    async function dateienLaden() {
        const dateien = [...datei.files];
        datei.value = '';
        const probleme = [], neu = [];
        ladeKnopf.disabled = true;
        status.textContent = 'Lese Datei …';
        for (const d of dateien) {
            try {
                if (d.size > MAX_DATEI) throw new Error('zu groß');
                const text = await d.text();
                const g = gpxLesen(text);
                if (g.spur.length > MAX_SPUR) throw new Error('zu lang, bitte in mehreren Dateien aufzeichnen');
                if (gaenge.some((x) => x.start === g.start && x.ende === g.ende && x.spur === g.spur)) throw new Error('schon geladen');
                const gang = { id: 'g' + crypto.randomUUID(), ...g, name: namensFeld.value.trim(), offen: true, ergebnis: auswerten(g.spur) };
                // Beides muss im Gerät liegen, bevor es als geladen gilt: So geht ohne Netz nichts verloren
                if (!schreiben('amrum_gpx_' + gang.id, text) || !schreiben('amrum', [...gaenge, gang])) {
                    vergessen('amrum_gpx_' + gang.id);
                    throw new Error('der Speicher im Gerät ist voll. Bitte mit Internet erst die wartenden Spaziergänge senden');
                }
                gaenge = [...gaenge, gang];
                neu.push(gang);
            } catch (e) {
                probleme.push('„' + d.name + '“: ' + e.message);
            }
        }
        ladeKnopf.disabled = false;
        status.textContent = probleme.length ? 'Nicht geladen: ' + probleme.join(', ') : '';
        if (!neu.length) return;
        zeigeGespeichert('Geladen', zahl(neu.length, 'Spaziergang', 'Spaziergänge'));
        if (neu.length === 1) zeigeGang(neu[0]); else { filter = 'alle'; rechnen(); }
        abgleichen();
    }

    // --- Drive: Wartendes senden, dann die Liste aus dem Sheet holen ---
    async function abgleichen() {
        const eingerichtet = familie || Boolean((lesen('skripte', {}) || {}).amrum);
        if (sendet || !eingerichtet) { zeigeDrive(eingerichtet ? driveFehler : 'einrichten'); return; }
        sendet = true;
        driveKnopf.disabled = true;
        driveFehler = '';
        const stand = () => gaenge.map((g) => g.id + (g.name || '') + Boolean(g.offen)).join();
        const vorher = stand();
        try {
            for (let g; (g = gaenge.find((x) => x.offen));) {
                driveText.textContent = 'Sende nach Drive … noch ' + gaenge.filter((x) => x.offen).length;
                await ruf('spaziergang_speichern', { id: g.id, start: g.start, ende: g.ende, spur: g.spur, name: g.name, gpx: lesen('amrum_gpx_' + g.id, '') });
                gaenge = gaenge.map((x) => (x.id === g.id ? { ...x, offen: undefined } : x));
                // Den GPX-Text erst vergessen, wenn auch „gesendet“ gespeichert ist
                if (schreiben('amrum', gaenge)) vergessen('amrum_gpx_' + g.id);
            }
            driveText.textContent = 'Lade aus Drive …';
            const antwort = await ruf('spaziergaenge');
            const alt = new Map(gaenge.map((g) => [g.id, g]));
            const vomSkript = antwort.spaziergaenge.filter((g) => /^s1:[A-Za-z0-9_.-]+$/.test(g.spur)).map((g) => {
                const da = alt.get(g.id);
                return da && da.spur === g.spur ? { ...da, name: g.name, offen: undefined } : { ...g, ergebnis: auswerten(g.spur) };
            });
            const ids = new Set(vomSkript.map((g) => g.id));
            // Während des Ladens neu dazugekommene warten weiter
            gaenge = [...vomSkript, ...gaenge.filter((g) => g.offen && !ids.has(g.id))];
            schreiben('amrum', gaenge);
            for (const n of antwort.neu || []) await auswertenHochgeladen(n.id || n, n.name); // bis 1.14.7 schickte das Skript nur die Kennung
            if (vorher !== stand()) rechnen();
        } catch (e) {
            driveFehler = e.message;
        } finally {
            sendet = false;
            driveKnopf.disabled = false;
        }
        zeigeDrive(driveFehler);
        if (!driveFehler && gaenge.some((g) => g.offen)) abgleichen();
    }

    // Von der App „Amrum Spuren“ hochgeladen: GPX holen, auswerten, Spur ins Sheet schreiben.
    // „-“ heißt: zählt nicht mit (nicht auf Amrum, von Hand schon geladen, zu lang). Die GPX-Datei bleibt in Drive.
    async function auswertenHochgeladen(id, name = '') {
        driveText.textContent = 'Werte neue Spaziergänge aus …';
        let g = null;
        try {
            const { gpx } = await ruf('gpx_lesen', { id });
            try { g = gpxLesen(gpx); } catch (e) { /* nichts auf Amrum */ }
        } catch (e) {
            if (e.code === 'fehlt') return;
            if (e.code !== 'datei') throw e;
        }
        if (g && (g.spur.length > MAX_SPUR || gaenge.some((x) => x.start === g.start && x.ende === g.ende && x.spur === g.spur))) g = null;
        await ruf('spur_ergaenzen', g ? { id, ...g } : { id, spur: '-' });
        if (!g) return;
        gaenge = [...gaenge, { id, ...g, name, ergebnis: auswerten(g.spur) }];
        schreiben('amrum', gaenge);
    }

    function zeigeDrive(fehler) {
        const warten = gaenge.filter((g) => g.offen).length;
        const rest = warten ? zahl(warten, 'Spaziergang wartet', 'Spaziergänge warten') + ' noch in diesem Gerät. ' : '';
        driveKnopf.hidden = fehler === 'einrichten';
        if (fehler === 'einrichten') driveText.textContent = rest + 'Für Drive bitte unter Einstellungen die Script-Adresse für „Amrum“ eintragen. Bis dahin die GPX-Dateien aufheben, Abmelden löscht sie hier.';
        else if (fehler) driveText.textContent = rest + 'Drive nicht erreicht: ' + fehler;
        else if (familie) driveText.textContent = 'Alle Spaziergänge sind gespeichert.';
        else driveText.textContent = 'Alle GPX-Dateien liegen in Drive im Ordner „Thetadex Amrum“.';
    }

    // Link für die Familie: enthält nur die Kennung des Skripts, nie das Passwort
    const linkKnopf = el('button', { class: 'knopf knopf-zweit', text: 'Link für die Familie', attrs: { type: 'button' }, on: { click: async () => {
        const kennung = (/\/macros\/s\/([A-Za-z0-9_-]+)\/exec$/.exec((lesen('skripte', {}) || {}).amrum || '') || [])[1];
        if (!kennung) { status.textContent = 'Bitte erst unter Einstellungen die Script-Adresse für „Amrum“ eintragen.'; return; }
        const link = location.origin + location.pathname + '#/amrum/' + kennung;
        try { await navigator.clipboard.writeText(link); status.textContent = 'Link kopiert. Das Familien-Passwort bitte getrennt weitergeben.'; } catch (e) { status.textContent = link; }
    } } });

    const knopf = (text, titel, fn) => el('button', { text, attrs: { type: 'button', 'aria-label': titel, title: titel }, on: { click: fn } });
    const box = el('div', { class: 'amrum' }, [
        el('div', { class: 'amrum-wahlen' }, [wahl, werWahl]),
        ladeText,
        el('div', { class: 'amrum-karte' }, [
            leinwand,
            el('div', { class: 'amrum-zoom' }, [knopf('+', 'Näher', () => zoomen(1.6)), knopf('−', 'Weiter weg', () => zoomen(1 / 1.6)), knopf('⤢', 'Ganze Insel', () => karte && ganzeInsel())]),
            el('a', { class: 'amrum-quelle', text: '© OpenStreetMap', attrs: { href: 'https://www.openstreetmap.org/copyright', target: '_blank', rel: 'noopener noreferrer' } })
        ]),
        auskunft,
        el('div', { class: 'amrum-legende' }, [
            ...STUFEN.map((s, i) => el('span', {}, [el('i', { attrs: { 'data-mal': i, 'aria-hidden': 'true' } }), s.titel])),
            el('label', {}, [spurenHaken, 'Genaue Spuren zeigen'])
        ]),
        zusammen,
        driveText,
        status,
        el('label', { text: 'Wer ist gelaufen? (für GPX-Dateien, die du hier lädst)', attrs: { for: 'amrum-name' } }),
        namensFeld,
        el('div', { class: 'amrum-knoepfe' }, [ladeKnopf, driveKnopf, familie ? null : linkKnopf, datei])
    ]);

    new ResizeObserver(() => zeichnen()).observe(leinwand);

    (async () => {
        try {
            await ladeKarte();
        } catch (e) {
            ladeText.textContent = 'Karte nicht geladen. Bitte Internet prüfen und nochmal öffnen.';
            return;
        }
        ladeText.remove();
        ladeKnopf.disabled = false;
        // Neue Kartendaten: alte Spaziergänge einmal neu auswerten
        const alt = gaenge.filter((g) => !g.ergebnis || g.ergebnis.stand !== karte.stand);
        if (alt.length) { alt.forEach((g) => { g.ergebnis = auswerten(g.spur); }); schreiben('amrum', gaenge); }
        ganzeInsel();
        rechnen();
        abgleichen();
    })();

    return box;
}
