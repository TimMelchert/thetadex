// Reiter Pen & Paper (DSA und DnD). 6.1: Bogen wählen und anlegen, Kopf, Eigenschaften und Zähler ansehen und ändern.
// 6.2: Listen (Vor- und Nachteile, Sonderfertigkeiten und Gaben, Talente nach Gruppe, Besitz nach Ort) anlegen, ändern, löschen.
// 6.3: Zauber (aufklappbar mit allen Feldern und Modifikationen) und Waffen (Tabelle, am Handy Karten).
// 6.4: Verlauf. Tipp auf einen Zähler oben: „+“ oder „−“, Betrag, Notiz. Liste der letzten Änderungen.
// 6.5: Knopf „🎲 Würfeln“ (js/ui/wuerfel.js) und Bild des Helden im Kopf (hochladen oder Drive-Link, Ordner „Thetadex DSA“).
// 6.6: Teilen. Knopf „🔗 Teilen“ je Bogen. Die Adresse #/bogen/<skript>/<schluessel> zeigt denselben Reiter ohne Passwort,
// nur lesen: ein Bogen mit den aktuellen Werten und Würfel, ohne Verlauf und ohne Knöpfe zum Ändern (Aktion „geteilt“).
// 1.13.8: Gruppen-Link #/pnp/<skript> ohne Passwort (Entscheidung der Person, 5.12.2026): alle Bögen nur lesen, die gespielten
// Abenteuer darf jede Person mit dem Link anlegen, ändern, löschen (weich) und Bilder anhängen. Nie DM. Aktionen „offen…“ im Skript.
// 1.13.9: Jede Änderung am Verlauf gehört zu einer Session (Datum und Abenteuer), Entscheidung der Person, 5.12.2026. Gibt es heute noch keine,
// legt das Skript sie beim ersten „+“ oder „−“ im gewählten Abenteuer an. Gespeichert werden abenteuer_id und tag.
// Daten aus dem Skript „dsa“ (eigenes Sheet „DSA“). Sonst nur mit Passwort.
// Die Bögen liegen nur im Arbeitsspeicher, solange die Seite offen ist. Im Gerät steht nur, welcher Bogen gewählt war
// (thetadex_dsa_bogen). Siehe docs/STAND.md 4 „Pen & Paper, Sheet ‚DSA‘“.

import { el, leeren, vergleiche, heute } from '../ui/dom.js';
import { auswahlFeld } from '../ui/auswahl.js';
import { api, apiOeffentlich } from '../api.js';
import { lesen, schreiben } from '../store.js';
import { zeigeGespeichert } from '../ui/overlay.js';
import { bildAdresse, bildSpeicher, bildFeld } from '../ui/bild.js';
import { wuerfelKnopf } from '../ui/wuerfel.js';
import { zeigeModell } from '../ui/modell3d.js';
import { abenteuerAnsicht, dmAnsicht } from './dsa-abenteuer.js';

// Zuletzt geladene Daten, nur im Arbeitsspeicher
let daten = null;
// Aufgeklappte Abschnitte. Bleibt, solange die Seite offen ist.
const offen = new Set(['kopf']);
// Für wen „daten“ gilt: 'eigen' (mit Passwort) oder der Schlüssel eines geteilten Bogens
let datenFuer = '';
// Ansicht (ab 0.6.8): 'bogen', 'abenteuer' oder 'dm'. Bleibt beim Wechsel erhalten; im geteilten Link nur bogen und abenteuer, ohne Speichern.
const MODI = [['bogen', 'Charakterbogen', 'Bogen'], ['abenteuer', 'Abenteuer', 'Abenteuer'], ['dm', 'DM', 'DM']];
let modusGeteilt = 'bogen';
// Gewählter Bogen im Gruppen-Link: nur im Arbeitsspeicher (Besucher bekommen nichts ins Gerät geschrieben)
let wahlOffen = '';
// Kennung des Skripts und Schlüssel im geteilten Link
const KENNUNG = /^[A-Za-z0-9_-]{20,120}$/;
const SCHLUESSEL = /^[a-f0-9]{64}$/;
const ADRESSE = /^https:\/\/script\.google\.com\/macros\/s\/([A-Za-z0-9_-]+)\/exec$/;

// Schon geladene Bilder (Drive-Kennung → data:-Bild), nur im Arbeitsspeicher
const bilder = bildSpeicher('dsa');
const holeBild = bilder.hole;
// 3D-Modelle (ab 1.13.33): Bogen-Kennung und Modell → GLB-Datei, nur im Arbeitsspeicher
const modelle = new Map();
const MAX_MODELL = 8000000;
// Verlauf: gewählter Zähler und ob alle Änderungen zu sehen sind
let verlaufFilter = '';
let verlaufAlle = false;

// Listen-Abschnitte (6.2, Zauber und Waffen 6.3). arten: [Schlüssel im Sheet, Überschrift, Name eines Eintrags].
// art: 'chips' = kurze Namen nebeneinander, 'gruppen' = Zeilen je Gruppe, 'orte' = Zeilen je Ort (Feld „ort“).
const LISTEN = [
    { key: 'vorteile', titel: 'Vor- und Nachteile', art: 'chips', wert: 'Stufe oder Wert (freiwillig)',
        arten: [['vorteil', 'Vorteile', 'Vorteil'], ['nachteil', 'Nachteile', 'Nachteil']] },
    { key: 'sf', titel: 'Sonderfertigkeiten und Gaben', art: 'chips', wert: 'Wert (freiwillig)',
        arten: [['sonderfertigkeit', 'Sonderfertigkeiten', 'Sonderfertigkeit'], ['gabe', 'Gaben', 'Gabe']] },
    { key: 'talente', titel: 'Talente', art: 'gruppen', wert: 'TaW', probe: 'zum Beispiel MU · GE · KK',
        arten: [['talent', 'Talente', 'Talent']], felder: [['be', 'BE (zum Beispiel BEx2)'], ['spez', 'Spezialisierung']] },
    { key: 'zauber', titel: 'Zauber', art: 'zauber', wert: 'ZfW', probe: 'zum Beispiel KL / IN / CH', text: 'Wirkung',
        arten: [['zauber', 'Zauber', 'Zauber']],
        felder: [['kosten', 'Kosten'], ['zauberdauer', 'Zauberdauer'], ['wirkungsdauer', 'Wirkungsdauer'], ['reichweite', 'Reichweite'],
            ['technik', 'Technik'], ['merkmale', 'Merkmale'], ['mods', 'Modifikationen (je Zeile eine)', 'liste'], ['haus', 'Hauszauber', 'haken']] },
    { key: 'waffen', titel: 'Waffen', art: 'waffen', wert: null,
        arten: [['waffe', 'Waffen', 'Waffe']],
        felder: [['art', 'Art (zum Beispiel Säbel, Bogen)'], ['talent', 'Kampftechnik (Talent für AT und PA)'], ['tp', 'TP'], ['at', 'AT'], ['pa', 'PA'], ['ini', 'INI'], ['be', 'BE'], ['reichweite', 'Reichweite (Fernkampf)']] },
    { key: 'besitz', titel: 'Besitz', art: 'orte', wert: 'Anzahl (freiwillig)',
        arten: [['besitz', 'Besitz', 'Gegenstand']], felder: [['ort', 'Ort (zum Beispiel am Körper, Rucksack)'], ['gewicht', 'Gewicht']] }
];
// Spalten der Waffen-Tabelle: [Feld, Überschrift]
const WAFFEN_SPALTEN = [['tp', 'TP'], ['at', 'AT'], ['pa', 'PA'], ['ini', 'INI'], ['be', 'BE'], ['reichweite', 'RW']];
// Basiswert und Talentwert einer Waffe (1.13.18): Zahl am Anfang eines Werts („+1“, „−2“, „7“), sonst null
const zahl = (v) => {
    const m = String(v == null ? '' : v).replace(/−/g, '-').match(/^\s*([+-]?\d+)/);
    return m ? Number(m[1]) : null;
};
// Weitere Felder eines Zaubers in der Ansicht
const ZAUBER_FELDER = [['kosten', 'Kosten'], ['zauberdauer', 'Zauberdauer'], ['wirkungsdauer', 'Wirkungsdauer'], ['reichweite', 'Reichweite'], ['technik', 'Technik'], ['merkmale', 'Merkmale']];
// Feste Reihenfolge der Talent-Gruppen (aus dem Plan), eigene Gruppen danach nach dem Alphabet
const TALENT_GRUPPEN = ['Kampftechniken', 'Körperliche Talente', 'Gesellschaftliche Talente', 'Natur-Talente',
    'Wissenstalente', 'Handwerkliche Talente', 'Sprachen und Schriften'];

// Erst nach „Reihenfolge“ (falls gesetzt), dann nach Name
const rang = (e) => (e.reihenfolge > 0 ? e.reihenfolge : 10000);
const sortiere = (liste) => [...liste].sort((a, b) => rang(a) - rang(b) || vergleiche(a.name, b.name));
// Gruppen in fester Reihenfolge, dann eigene nach dem Alphabet, leere Gruppe zuletzt
function gruppenFolge(namen, fest = []) {
    const da = [...new Set(namen)];
    return [...fest.filter((g) => da.includes(g)), ...da.filter((g) => g && !fest.includes(g)).sort(vergleiche), ...(da.includes('') ? [''] : [])];
}

// Felder des Kopfs: [Schlüssel, Anzeige]
const KOPF = [
    ['rasse', 'Rasse'], ['kultur', 'Kultur'], ['profession', 'Profession'], ['geschlecht', 'Geschlecht'],
    ['alter', 'Alter'], ['groesse', 'Größe'], ['gewicht', 'Gewicht'], ['haare', 'Haarfarbe'], ['augen', 'Augenfarbe'],
    ['stand', 'Stand'], ['titel', 'Titel'], ['sozialstatus', 'Sozialstatus'], ['herkunft', 'Herkunft'], ['gp_basis', 'GP-Basis']
];

// Vorlage für einen neuen Bogen (DnD ist wie DSA aufgebaut, Entscheidung der Person, 31.10.2026)
const VORLAGE_EIGENSCHAFTEN = [
    ['MU', 'Mut'], ['KL', 'Klugheit'], ['IN', 'Intuition'], ['CH', 'Charisma'],
    ['FF', 'Fingerfertigkeit'], ['GE', 'Gewandtheit'], ['KO', 'Konstitution'], ['KK', 'Körperkraft']
].map(([k, n]) => ({ k, n, w: '', g: 'e' })).concat([
    ['LeP', 'Lebensenergie'], ['AuP', 'Ausdauer'], ['AsP', 'Astralenergie'], ['MR', 'Magieresistenz'],
    ['INI', 'Initiative-Basis'], ['AT', 'Attacke-Basis'], ['PA', 'Parade-Basis'], ['FK', 'Fernkampf-Basis'], ['GS', 'Geschwindigkeit']
].map(([k, n]) => ({ k, n, w: '', g: 'b' })));
const VORLAGE_ZAEHLER = [
    { k: 'Geld', n: 'Geld', art: 'geld', start: 0, max: null },
    { k: 'LeP', n: 'Lebenspunkte', art: 'leben', start: 0, max: null },
    { k: 'AsP', n: 'Astralpunkte', art: 'leben', start: 0, max: null },
    { k: 'AP', n: 'Abenteuerpunkte', art: 'ap', start: 0, max: null }
];
const ARTEN = [['geld', 'Geld (in Kreuzern)'], ['leben', 'Punkte mit Höchstwert'], ['ap', 'AP (nur gesammelte zählen)'], ['zahl', 'Zahl']];

// Symbol je Zähler, sonst ein Punkt
function symbol(z) {
    if (z.art === 'geld') return '💰';
    if (z.art === 'ap') return '⭐';
    if (/^(lep|hp|le)$/i.test(z.k)) return '❤️';
    if (/^(asp|ae)$/i.test(z.k)) return '✨';
    return '•';
}

// Geld steht in Kreuzern: 1 Dukaten = 10 Silbertaler = 100 Heller = 1000 Kreuzer
function geldText(kreuzer) {
    const minus = kreuzer < 0;
    let rest = Math.abs(kreuzer);
    const teile = [];
    [[1000, 'D'], [100, 'S'], [10, 'H'], [1, 'K']].forEach(([wert, zeichen]) => {
        const n = Math.floor(rest / wert);
        rest -= n * wert;
        if (n) teile.push(n + ' ' + zeichen);
    });
    return (minus ? '− ' : '') + (teile.join(' ') || '0');
}

// Wie viele Änderungen der Verlauf zuerst zeigt
const VERLAUF_ANFANG = 30;
// Münzen: [Wert in Kreuzern, Kürzel, Name]
const MUENZEN = [[1000, 'D', 'Dukaten'], [100, 'S', 'Silbertaler'], [10, 'H', 'Heller'], [1, 'K', 'Kreuzer']];
const wertText = (z, n) => (z.art === 'geld' ? geldText(n) : String(n));
// „2026-10-31 14:05“ → „31.10.2026 14:05“
// (im laufenden Jahr ohne Jahreszahl: „31.10. 14:05“)
// mitJahr: immer mit Jahreszahl (Sessions)
function datumText(d, mitJahr = false) {
    const m = /^(\d{4})-(\d{2})-(\d{2})(.*)$/.exec(String(d || ''));
    if (!m) return String(d || '');
    const jahr = !mitJahr && Number(m[1]) === new Date().getFullYear() ? '' : m[1];
    return m[3] + '.' + m[2] + '.' + jahr + m[4].replace('T', ' ').slice(0, 6);
}
// Text einer Änderung: AP mit „−“ heißt ausgegeben
const istAusgegeben = (z, a) => !!(z && z.art === 'ap' && a < 0);
function aenderungText(z, a) {
    const betrag = z && z.art === 'geld' ? geldText(Math.abs(a)) : String(Math.abs(a));
    return (a < 0 ? '− ' : '+ ') + betrag + (istAusgegeben(z, a) ? ' ausgegeben' : '');
}
// Verlauf: neuester Tag oben, am selben Tag die zuletzt eingetragene oben (ab 1.13.9 nach „tag“, ältere Zeilen nach „datum“)
function vergleicheVerlauf(a, b) {
    const ta = a.tag || String(a.datum).slice(0, 10), tb = b.tag || String(b.datum).slice(0, 10);
    if (ta !== tb) return ta < tb ? 1 : -1;
    return a.datum < b.datum ? 1 : a.datum > b.datum ? -1 : 0;
}
// Summe aller Änderungen (für AP: was noch frei ist)
function summe(bogen, z) {
    return daten.verlauf.reduce((s, v) => (v.bogen_id === bogen.id && v.zaehler === z.k ? s + v.aenderung : s), Number(z.start) || 0);
}

// Geld als Münzen untereinander (Gold, Silber, Bronze, Eisen), nur Münzen mit Anzahl (Wunsch der Person, 31.10.2026)
function muenzen(kreuzer) {
    let rest = Math.abs(kreuzer);
    const zeilen = [];
    MUENZEN.forEach(([wert, kurz, name], i) => {
        const n = Math.floor(rest / wert);
        rest -= n * wert;
        if (n) zeilen.push(el('span', { class: 'dsa-muenze-zeile', attrs: { title: n + ' ' + name } }, [
            el('span', { class: 'dsa-muenze dsa-muenze-' + ['gold', 'silber', 'bronze', 'eisen'][i], text: kurz, attrs: { 'aria-hidden': 'true' } }),
            el('span', { text: (kreuzer < 0 ? '− ' : '') + n }),
            el('span', { class: 'dsa-muenze-name', text: ' ' + name })
        ]));
    });
    return el('span', { class: 'dsa-muenzen-stapel' }, zeilen.length ? zeilen : [el('span', { text: '0' })]);
}

// Aktueller Stand eines Zählers: Startwert plus Verlauf (AP: nur gesammelte), höchstens der Höchstwert
function stand(bogen, z) {
    let s = Number(z.start) || 0;
    daten.verlauf.forEach((v) => {
        if (v.bogen_id !== bogen.id || v.zaehler !== z.k) return;
        if (z.art === 'ap' && v.aenderung < 0) return;
        s += v.aenderung;
    });
    if (z.max != null && z.max !== '' && s > Number(z.max)) s = Number(z.max);
    return s;
}

export function render(container, ctx = {}) {
    // Geteilter Bogen (6.6): nur lesen, ohne Passwort
    const teile = ctx.teile || [];
    const geteilt = ctx.route === 'bogen' ? { kennung: String(teile[0] || ''), schluessel: String(teile[1] || '') } : null;
    // Gruppen-Link (1.13.8): Bögen nur lesen, Abenteuer schreiben
    const offenKennung = ctx.route === 'pnp' ? String(teile[0] || '') : '';
    const oeffentlich = ctx.route === 'pnp';
    const offenAdresse = 'https://script.google.com/macros/s/' + offenKennung + '/exec';
    const nurLesen = Boolean(geteilt) || oeffentlich;
    if (nurLesen) container.setAttribute('data-bereich', 'dsa');
    const fuer = oeffentlich ? 'offen:' + offenKennung : geteilt ? 'geteilt:' + geteilt.schluessel : 'eigen';
    if (datenFuer !== fuer) { daten = null; datenFuer = fuer; }
    const leerText = nurLesen ? 'Leer.' : null;
    const ladeStatus = el('p', { class: 'meldung besitz-lade', attrs: { role: 'status', 'aria-live': 'polite' } });
    const auswahl = el('select', { attrs: { id: 'dsa-bogen', 'aria-label': 'Bogen' }, on: { change: () => { if (oeffentlich) wahlOffen = auswahl.value; else schreiben('dsa_bogen', auswahl.value); zeigeAlles(); } } });
    const marke = el('span', { class: 'dsa-marke', attrs: { hidden: true } });
    // Name des Bogens als große Überschrift. Darüber liegt die (unsichtbare) Auswahl, Tipp öffnet sie (Wunsch der Person, 31.10.2026).
    const bogenName = el('h2', { class: 'dsa-bogen-name' });
    const namePfeil = el('span', { class: 'dsa-name-pfeil', attrs: { 'aria-hidden': 'true' } });
    const teilenText = el('span', { class: 'dsa-teilen-text', text: 'Teilen' });
    const teilenKnopf = el('button', { class: 'knopf knopf-zweit dsa-teilen', attrs: { type: 'button', hidden: true, 'aria-label': 'Teilen' }, on: { click: () => { const b = gewaehlt(); if (b) zeigeTeilen(b); } } }, [el('span', { text: '🔗', attrs: { 'aria-hidden': 'true' } }), teilenText]);
    // Schalter Charakterbogen | Abenteuer | DM (Wunsch der Person, 31.10.2026). DM nur mit Passwort.
    const modus = () => {
        const m = nurLesen ? modusGeteilt : lesen('dsa_modus', 'bogen');
        return MODI.some(([k]) => k === m) && !(nurLesen && m === 'dm') ? m : 'bogen';
    };
    const schalterKnoepfe = MODI.filter(([k]) => !(nurLesen && k === 'dm')).map(([k, lang, kurz]) => el('button', {
        class: 'dsa-schalter-knopf', attrs: { type: 'button', 'data-modus': k },
        on: { click: () => { if (nurLesen) modusGeteilt = k; else schreiben('dsa_modus', k); zeigeAlles(); } }
    }, [el('span', { class: 'dsa-schalter-lang', text: lang }), el('span', { class: 'dsa-schalter-kurz', text: kurz })]));
    const schalter = el('div', { class: 'dsa-schalter', attrs: { role: 'group', 'aria-label': 'Ansicht', 'data-unterreiter': true } }, schalterKnoepfe);
    const leiste = el('div', { class: 'dsa-leiste' }, [schalter, marke, teilenKnopf]);
    const nameZeile = el('div', { class: 'dsa-name-zeile', attrs: { hidden: true } }, [bogenName, namePfeil, auswahl]);
    const oben = el('div', { class: 'dsa-oben', attrs: { hidden: true } });
    const abschnitte = el('div', { class: 'dsa-abschnitte' });
    const neuKnopf = el('button', { class: 'knopf knopf-bereich', text: '+ Bogen', attrs: { type: 'button', disabled: true }, on: { click: () => zeigeBogenForm(null) } });
    const neuLaden = el('button', { class: 'knopf knopf-zweit dsa-neu-laden', text: 'Neu laden', attrs: { type: 'button' }, on: { click: () => laden() } });
    const dialog = el('dialog', { class: 'besitz-dialog', attrs: { 'aria-labelledby': 'dsa-dialog-titel' } });
    // Nur × und Abbrechen schließen (kein Tipp daneben, keine Escape-Taste), damit nichts Eingetipptes verloren geht
    dialog.addEventListener('cancel', (ev) => ev.preventDefault());
    // Ein offenes 3D-Modell gibt beim Schließen die Grafik wieder frei
    let stoppeModell = null;
    const modellAus = () => { if (stoppeModell) { stoppeModell(); stoppeModell = null; } };
    dialog.addEventListener('close', modellAus);
    let sendet = false;
    let laedt = false;

    const gewaehlt = () => (daten ? daten.boegen.find((b) => b.id === auswahl.value) || null : null);

    // --- Anzeige ---

    function zeigeAlles() {
        const boegen = daten ? [...daten.boegen].sort((a, b) => a.name.localeCompare(b.name, 'de')) : [];
        const gemerkt = oeffentlich ? wahlOffen : lesen('dsa_bogen', '');
        const wahl = boegen.some((b) => b.id === auswahl.value) ? auswahl.value
            : (boegen.some((b) => b.id === gemerkt) ? gemerkt : (boegen[0] ? boegen[0].id : ''));
        leeren(auswahl);
        boegen.forEach((b) => auswahl.append(el('option', { text: b.name, attrs: { value: b.id } })));
        auswahl.value = wahl;
        const mitWahl = !nurLesen || (oeffentlich && boegen.length > 1);
        auswahl.hidden = !boegen.length || !mitWahl;
        neuKnopf.disabled = !daten;

        const bogen = gewaehlt();
        const m = modus();
        schalterKnoepfe.forEach((k) => k.setAttribute('aria-pressed', String(k.dataset.modus === m)));
        // Ab 1.13.12 zeigt „Abenteuer“ alle Abenteuer, ohne Name und Auswahl des Bogens (Wunsch der Person, 5.12.2026)
        const mitBogen = bogen && m === 'bogen';
        nameZeile.hidden = !mitBogen;
        nameZeile.classList.toggle('ist-wahl', mitWahl);
        namePfeil.hidden = !mitWahl;
        bogenName.textContent = bogen ? bogen.name : '';
        // Die Leiste mit dem Schalter steht immer da (DM geht auch ohne Bogen), im geteilten Link nur mit Bogen
        leiste.hidden = nurLesen ? !bogen : !daten;
        teilenKnopf.hidden = nurLesen || !bogen || m === 'dm';
        teilenText.textContent = 'Teilen';
        teilenKnopf.setAttribute('aria-label', teilenText.textContent);
        marke.hidden = !mitBogen;
        marke.textContent = bogen ? (bogen.regelwerk === 'dnd' ? 'DnD' : 'DSA') : '';
        leeren(oben);
        leeren(abschnitte);
        // Bei Abenteuer ohne die klebende Leiste mit Zählern und Eigenschaften (Wunsch der Person, 1.11.2026)
        oben.hidden = !mitBogen || m === 'abenteuer';
        if (daten && m === 'dm') {
            abschnitte.append(...dmAnsicht(helfer()));
            return;
        }
        if (!bogen) {
            if (daten && !nurLesen) abschnitte.append(el('p', { class: 'leise', text: 'Noch kein Bogen. Lege mit „+ Bogen“ den ersten an.' }));
            return;
        }
        if (m === 'abenteuer') {
            abschnitte.append(...abenteuerAnsicht(helfer()));
            return;
        }
        zeigeOben(bogen);
        // 1.13.18 (Wunsch der Person, 7.12.2026): Vor- und Nachteile neben Sonderfertigkeiten und Gaben (je halbe Breite),
        // dann die übrigen Listen und ganz unten der Verlauf. Ab 1.13.20 steht die Hintergrundgeschichte direkt unter dem Kopf mit Bild (Wunsch der Person).
        const [vorteile, sf, ...listen] = LISTEN.map((def) => listenKarte(bogen, def));
        abschnitte.append(...[kopfKarte(bogen), nurLesen && !bogen.geschichte ? null : geschichteKarte(bogen), eigenschaftenKarte(bogen),
            el('div', { class: 'dsa-paar' }, [vorteile, sf]), ...listen, nurLesen ? null : verlaufKarte(bogen)].filter(Boolean));
    }

    // Helfer für js/views/dsa-abenteuer.js
    // abSchreiben: Abenteuer dürfen geändert werden (mit Passwort oder im Gruppen-Link)
    const helfer = () => ({ daten, nurLesen, abSchreiben: !nurLesen || oeffentlich, verlaufZeile, karte, oeffneDialog, senden, formKnoepfe, textFeld, feld, dialog, zeigeAlles, datumText, offen, holeBild: holeAbBild, jetzt: () => daten });
    // Bild eines gespielten Abenteuers (ab 0.6.9): mit Passwort wie das Bogenbild, im geteilten Link über „geteilt“ mit dem Schlüssel
    async function holeAbBild(id) {
        if (oeffentlich) return holeOffenBild(id);
        if (!nurLesen) return holeBild(id);
        const key = 'geteilt-ab-' + id;
        if (bilder.has(key)) return bilder.get(key);
        const adresse = bildAdresse(await apiOeffentlich('https://script.google.com/macros/s/' + geteilt.kennung + '/exec', 'geteilt', { schluessel: geteilt.schluessel, bild: id }));
        if (!adresse) throw new Error('Unbekannte Bildart.');
        bilder.set(key, adresse);
        return adresse;
    }

    // Gruppen-Link: Bilder über „offen“. Bogenbild mit „bogen:<id>“, Abenteuerbild mit seiner Kennung.
    async function holeOffenBild(wunsch) {
        const key = 'offen-' + wunsch;
        if (bilder.has(key)) return bilder.get(key);
        const adresse = bildAdresse(await apiOeffentlich(offenAdresse, 'offen', { bild: wunsch }));
        if (!adresse) throw new Error('Unbekannte Bildart.');
        bilder.set(key, adresse);
        return adresse;
    }
    const holeBogenBild = (bogen) => (oeffentlich ? holeOffenBild('bogen:' + bogen.id) : holeBild(bogen.bild));

    // Zähler (Geld, LeP, AsP, AP) und Eigenschaften-Leiste, kleben beim Scrollen oben
    function zeigeOben(bogen) {
        const zaehler = bogen.zaehler.filter((z) => {
            // AsP ohne Höchstwert und ohne Stand (Held ohne Zauber) blendet die App aus
            return !(/^(asp|ae)$/i.test(z.k) && !Number(z.max) && stand(bogen, z) === 0);
        });
        if (zaehler.length) {
            oben.append(el('div', { class: 'dsa-zaehler' }, zaehler.map((z) => {
                const s = stand(bogen, z);
                const wert = z.art === 'geld' ? [muenzen(s)]
                    : [el('span', { text: String(s) }), Number(z.max) ? el('small', { text: ' / ' + z.max }) : null];
                const kachel = nurLesen ? el('div', { class: 'dsa-zaehler-kachel' })
                    : el('button', { class: 'dsa-zaehler-kachel', attrs: { type: 'button', 'aria-label': (z.n || z.k) + ' ändern' }, on: { click: () => zeigeZaehlerForm(bogen, z) } });
                kachel.append(
                    el('span', { class: 'dsa-zaehler-name', text: symbol(z) + ' ' + z.k }),
                    el('span', { class: 'dsa-zaehler-wert' }, wert)
                );
                return kachel;
            })));
        }
        const eig = bogen.eigenschaften.filter((e) => e.g !== 'b');
        if (eig.length) {
            oben.append(el('div', { class: 'dsa-eig' }, eig.map((e) => el('div', { attrs: { title: e.n } }, [
                el('b', { text: e.w || '–' }), el('span', { text: e.k })
            ]))));
        }
    }

    // Farbige Abschnitte (1.13.7, Wunsch der Person): Streifen links und Hauch hinter der Überschrift in DSA-Rosa (CSS .dsa-abschnitt[data-farbe]).
    // Das bekommen die Abschnitte des Bogens und die DM-Karten (dm-…), nicht die gespielten Abenteuer (Wunsch der Person, 5.12.2026).
    function farbeVon(key) {
        return ['eigenschaften', 'verlauf', 'geschichte', 'vorteile', 'sf', 'talente', 'zauber', 'waffen', 'besitz'].includes(key) || /^dm-/.test(key) ? 'ja' : null;
    }

    // Eine aufklappbare Karte mit Titel, Zahl, Knopf (✎ oder +) und Inhalt. Auf- und Zuklappen bleibt beim Neuzeichnen.
    // Ab 1.13.14: bild = kleines Bild vorn in der Kopfleiste (Titelbild eines Abenteuers), freiwillig
    function karte(key, titel, knopf, inhalt, anzahl = '', bild = null) {
        // Im Gruppen-Link haben nur die Abenteuer (ab-…) einen Knopf
        const k = !knopf || (nurLesen && !(oeffentlich && /^ab-/.test(key))) ? null : el('button', {
            class: 'dsa-stift', text: knopf.zeichen,
            attrs: { type: 'button', 'aria-label': knopf.label }, on: { click: (ev) => { ev.preventDefault(); knopf.tun(); } }
        });
        const box = el('details', { class: 'dsa-abschnitt' + (/^ab-/.test(key) ? ' dsa-ab-karte' : ''), attrs: { open: offen.has(key), 'data-farbe': farbeVon(key) } }, [
            el('summary', {}, [bild, el('span', { class: 'dsa-abschnitt-titel', text: titel }), anzahl !== '' ? el('span', { class: 'leise dsa-anzahl', text: String(anzahl) }) : null, k]),
            el('div', { class: 'dsa-abschnitt-inhalt' }, inhalt)
        ]);
        box.addEventListener('toggle', () => { if (box.open) offen.add(key); else offen.delete(key); });
        return box;
    }

    // --- Listen (6.2): Vor- und Nachteile, Sonderfertigkeiten und Gaben, Talente, Besitz ---
    function listenKarte(bogen, def) {
        const alle = daten.eintraege.filter((e) => e.bogen_id === bogen.id && def.arten.some(([a]) => a === e.abschnitt));
        const inhalt = [];
        if (def.art === 'chips') {
            def.arten.forEach(([a, ueber]) => {
                const teil = sortiere(alle.filter((e) => e.abschnitt === a));
                if (!teil.length) return;
                inhalt.push(el('h3', { class: 'dsa-gruppe', text: ueber }), el('div', { class: 'dsa-chips' }, teil.map((e) => el('button', {
                    class: 'dsa-chip', text: e.name + (e.wert ? ' ' + e.wert : '') + (e.text ? ' …' : ''),
                    attrs: { type: 'button', 'aria-label': e.name + (nurLesen ? ' ansehen' : ' bearbeiten') }, on: { click: () => oeffneEintrag(bogen, def, e) }
                }))));
            });
        } else if (def.art === 'zauber') {
            sortiere(alle).forEach((e) => inhalt.push(zauberBlock(bogen, def, e)));
        } else if (def.art === 'waffen') {
            if (alle.length) inhalt.push(waffenTabelle(bogen, def, sortiere(alle)));
        } else {
            const gruppeVon = (e) => (def.art === 'orte' ? String((e.felder && e.felder.ort) || '') : e.gruppe);
            const leer = def.art === 'orte' ? 'Ohne Ort' : 'Ohne Gruppe';
            gruppenFolge(alle.map(gruppeVon), def.art === 'gruppen' ? TALENT_GRUPPEN : []).forEach((g) => {
                inhalt.push(el('h3', { class: 'dsa-gruppe', text: g || leer }));
                sortiere(alle.filter((e) => gruppeVon(e) === g)).forEach((e) => inhalt.push(eintragZeile(bogen, def, e)));
            });
        }
        if (!alle.length) inhalt.push(el('p', { class: 'leise', text: leerText || 'Noch leer. Tippe auf +.' }));
        return karte(def.key, def.titel, { zeichen: '+', label: 'Neu bei ' + def.titel, tun: () => zeigeEintragForm(bogen, def, null) }, inhalt, alle.length || '');
    }

    // Ein Zauber: Kopfzeile mit Name, Probe und ZfW; aufgeklappt alle Felder, Wirkung und Modifikationen
    function zauberBlock(bogen, def, e) {
        const f = e.felder || {};
        const felder = ZAUBER_FELDER.filter(([k]) => f[k]);
        const mods = Array.isArray(f.mods) ? f.mods : [];
        const key = 'zauber-' + e.id;
        const box = el('details', { class: 'dsa-zauber', attrs: { open: offen.has(key) } }, [
            el('summary', {}, [
                el('span', { class: 'dsa-zeile-name' }, [el('b', { text: e.name }), f.haus ? el('span', { class: 'dsa-marke dsa-marke-klein', text: 'Haus' }) : null]),
                e.probe ? el('span', { class: 'leise', text: e.probe }) : null,
                el('span', { class: 'dsa-zeile-wert', text: e.wert ? 'ZfW ' + e.wert : '' })
            ]),
            el('div', { class: 'dsa-zauber-inhalt' }, [
                felder.length ? el('dl', { class: 'dsa-felder' }, felder.flatMap(([k, t]) => [el('dt', { text: t }), el('dd', { text: f[k] })])) : null,
                e.text ? el('p', { class: 'dsa-notiz', text: e.text }) : null,
                mods.length ? el('h4', { class: 'dsa-gruppe', text: 'Modifikationen' }) : null,
                mods.length ? el('ul', { class: 'dsa-mods' }, mods.map((m) => el('li', { text: m }))) : null,
                nurLesen ? null : el('button', { class: 'knopf knopf-zweit dsa-klein', text: '✎ Bearbeiten', attrs: { type: 'button' }, on: { click: () => oeffneEintrag(bogen, def, e) } })
            ])
        ]);
        box.addEventListener('toggle', () => { if (box.open) offen.add(key); else offen.delete(key); });
        return box;
    }

    // Waffen: am PC eine Tabelle, am Handy je Waffe eine Karte (CSS). Tipp auf ✎ öffnet das Formular.
    function waffenTabelle(bogen, def, liste) {
        return el('table', { class: 'dsa-waffen' }, [
            el('thead', {}, [el('tr', {}, [el('th', { text: 'Waffe', attrs: { scope: 'col' } }), ...WAFFEN_SPALTEN.map(([, t]) => el('th', { text: t, attrs: { scope: 'col' } })), el('th', { attrs: { scope: 'col' } }, [el('span', { class: 'reiter-name', text: nurLesen ? 'Mehr' : 'Bearbeiten' })])])]),
            el('tbody', {}, liste.map((e) => {
                const f = e.felder || {};
                return el('tr', {}, [
                    el('th', { attrs: { scope: 'row' } }, [el('span', { text: e.name }), f.art ? el('span', { class: 'leise dsa-waffe-art', text: f.art }) : null]),
                    ...WAFFEN_SPALTEN.map(([k, t]) => waffenZelle(bogen, e, k, t)),
                    el('td', { class: 'dsa-waffe-knopf' }, [el('button', { class: 'dsa-stift', text: nurLesen ? 'ⓘ' : '✎', attrs: { type: 'button', 'aria-label': e.name + (nurLesen ? ' ansehen' : ' bearbeiten') }, on: { click: () => oeffneEintrag(bogen, def, e) } })])
                ]);
            }))
        ]);
    }

    // AT und PA einer Waffe (1.13.18, Wunsch der Person): Gesamtwert und darunter Basiswert + Talentwert, damit man nicht
    // durch drei Abschnitte blättern muss. Fernkampf (Art „Fernkampf“ oder eine Reichweite): FK-Basis + TaW, keine PA.
    // Das Talent ist das Feld „Kampftechnik“, sonst ein Talent mit dem Namen der Art. Den Anteil an AT und PA liest die App
    // aus der Probe des Talents („AT 3 · PA 3“). Ist ein AT- oder PA-Wert eingetragen und weicht ab, steht der Rest (zum Beispiel WM) dahinter.
    function kampfWert(bogen, e, k) {
        const f = e.felder || {};
        const fern = Boolean(f.reichweite) || /fernkampf/i.test(f.art || '');
        if (fern && k === 'pa') return null;
        const basisK = fern ? 'FK' : k.toUpperCase();
        const b = bogen.eigenschaften.find((x) => x.g === 'b' && String(x.k || '').toUpperCase() === basisK);
        const basis = b ? zahl(b.w) : null;
        const name = String(f.talent || f.art || '').trim().toLowerCase();
        const t = name ? daten.eintraege.find((x) => x.bogen_id === bogen.id && x.abschnitt === 'talent' && String(x.name).trim().toLowerCase() === name) : null;
        let teil = null;
        if (t && fern) teil = zahl(t.wert);
        else if (t) {
            const m = String(t.probe || '').replace(/−/g, '-').match(new RegExp('\\b' + k + '\\s*([+-]?\\d+)', 'i'));
            teil = m ? Number(m[1]) : null;
        }
        if (basis == null || teil == null) return null;
        const summe = basis + teil;
        const eingetragen = zahl(f[k]);
        const gesamt = eingetragen == null ? summe : eingetragen;
        return { basisK, basis, teil, rest: gesamt - summe, gesamt, talent: t.name };
    }

    function waffenZelle(bogen, e, k, t) {
        const f = e.felder || {};
        const w = k === 'at' || k === 'pa' ? kampfWert(bogen, e, k) : null;
        if (!w) return el('td', { text: f[k] || '–', attrs: { 'data-titel': t, class: f[k] ? null : 'dsa-leer' } });
        const vz = (n) => (n < 0 ? ' − ' : ' + ') + Math.abs(n);
        const rechnung = w.basis + vz(w.teil) + (w.rest ? vz(w.rest) : '');
        const erklaerung = w.basisK + '-Basis ' + w.basis + ', ' + w.talent + ' ' + w.teil + (w.rest ? ', Rest ' + w.rest + ' (zum Beispiel WM)' : '');
        return el('td', { attrs: { 'data-titel': t, title: erklaerung, 'aria-label': t + ' ' + w.gesamt + ': ' + erklaerung } }, [
            el('b', { text: String(w.gesamt) }),
            el('span', { class: 'leise dsa-waffe-rechnung', text: rechnung })
        ]);
    }

    // Eine Zeile (Talent oder Gegenstand). Tipp öffnet das Formular.
    function eintragZeile(bogen, def, e) {
        const f = e.felder || {};
        const zusatz = def.key === 'talente' ? [e.probe, f.be].filter(Boolean).join(' · ') : (f.gewicht || '');
        return el('button', { class: 'dsa-zeile dsa-zeile-knopf', attrs: { type: 'button', 'aria-label': e.name + (nurLesen ? ' ansehen' : ' bearbeiten') }, on: { click: () => oeffneEintrag(bogen, def, e) } }, [
            el('span', { class: 'dsa-zeile-name' }, [
                el('span', { text: e.name }),
                f.spez ? el('span', { class: 'leise', text: ' (' + f.spez + ')' }) : null
            ]),
            zusatz ? el('span', { class: 'leise', text: zusatz }) : null,
            el('span', { class: 'dsa-zeile-wert', text: e.wert || '' }),
            el('span', { class: 'dsa-zeile-stift', text: nurLesen ? 'ⓘ' : '✎', attrs: { 'aria-hidden': 'true' } })
        ]);
    }

    function kopfKarte(bogen) {
        const felder = KOPF.filter(([k]) => bogen.kopf[k]);
        const inhalt = [];
        const liste = felder.length
            ? el('dl', { class: 'dsa-felder' }, felder.flatMap(([k, t]) => [el('dt', { text: t }), el('dd', { text: bogen.kopf[k] })]))
            : el('p', { class: 'leise', text: leerText || 'Noch leer. Tippe auf ✎.' });
        if (bogen.bild) {
            // Bild des Helden links neben dem Kopf, lädt nach (Wunsch der Person, 31.10.2026: links, ganz zu sehen, nichts unscharf)
            // Der Kasten hat genau das Seitenverhältnis des Bildes: so hoch wie der Text, die Breite folgt daraus.
            // Ist das zu breit (am Handy), wird der Kasten schmaler und damit niedriger. Das Bild wird nie beschnitten.
            const bild = el('img', { class: 'dsa-bild', attrs: { alt: 'Bild: ' + bogen.name, hidden: true } });
            const bildText = el('p', { class: 'leise dsa-bild-text', text: 'Bild lädt …' });
            // Tipp auf das Bild zeigt es groß (Wunsch der Person, 31.10.2026)
            const gross = () => {
                if (bogen.modell) { zeigeModellFenster(bogen, bild.hidden ? '' : bild.src); return; }
                if (bild.hidden) return;
                oeffneDialog(bogen.name, [
                    el('img', { class: 'besitz-dialog-bild', attrs: { src: bild.src, alt: 'Bild: ' + bogen.name } }),
                    el('div', { class: 'besitz-form-knoepfe' }, [el('button', { class: 'knopf knopf-zweit', text: 'Schließen', attrs: { type: 'button' }, on: { click: () => dialog.close() } })])
                ]);
            };
            const box = el('button', { class: 'dsa-bild-box', attrs: { type: 'button', 'aria-label': bogen.modell ? '3D-Modell zeigen' : 'Bild groß zeigen' }, on: { click: gross } }, [bild, bildText]);
            const reihe = el('div', { class: 'dsa-kopf-mit-bild' }, [box, liste]);
            let breite = 0;
            const passe = () => {
                const r = bild.naturalWidth / bild.naturalHeight;
                if (bild.hidden || !r || !reihe.clientWidth) return;
                const hoch = Math.max(liste.offsetHeight, 120);
                const w = Math.round(Math.min(hoch * r, reihe.clientWidth * (reihe.clientWidth < 500 ? 0.36 : 0.45)));
                if (Math.abs(w - breite) < 2) return;
                breite = w;
                box.style.width = w + 'px';
                box.style.height = Math.round(w / r) + 'px';
            };
            if ('ResizeObserver' in window) new ResizeObserver(() => requestAnimationFrame(passe)).observe(liste);
            holeBogenBild(bogen)
                .then((adresse) => { bild.addEventListener('load', passe, { once: true }); bild.src = adresse; bild.hidden = false; bildText.remove(); })
                .catch((e) => { bildText.textContent = 'Bild nicht geladen: ' + e.message; });
            inhalt.push(reihe);
        } else {
            inhalt.push(liste);
            // Modell ohne Bild: ein Knopf statt des Bildes
            if (bogen.modell) inhalt.push(el('button', { class: 'knopf knopf-zweit dsa-modell-knopf', text: '3D-Modell ansehen', attrs: { type: 'button' }, on: { click: () => zeigeModellFenster(bogen, '') } }));
        }
        // Ohne Überschrift „Kopf“ (Wunsch der Person, 31.10.2026): immer offen, ✎ unten rechts
        const stift = nurLesen ? null : el('button', { class: 'dsa-stift', text: '✎', attrs: { type: 'button', 'aria-label': 'Kopf bearbeiten' }, on: { click: () => zeigeBogenForm(bogen) } });
        if (bogen.notiz || stift) {
            inhalt.push(el('div', { class: 'dsa-kopf-fuss' }, [
                bogen.notiz ? el('p', { class: 'dsa-notiz', text: bogen.notiz }) : el('span'), stift
            ].filter(Boolean)));
        }
        return el('section', { class: 'dsa-abschnitt dsa-kopf-karte', attrs: { 'aria-label': 'Kopf' } }, inhalt);
    }

    // --- 3D-Modell (1.13.33, Wunsch der Person, 10.12.2026): Tipp auf das Bild zeigt das Modell drehbar ---
    async function holeModell(bogen) {
        const key = bogen.id + ':' + bogen.modell;
        if (modelle.has(key)) return modelle.get(key);
        const d = oeffentlich ? await apiOeffentlich(offenAdresse, 'offen', { modell: bogen.id }) : await api('dsa', 'modell', { bogen_id: bogen.id });
        if (!d || typeof d.daten !== 'string') throw new Error('Das Modell kam nicht an.');
        const text = atob(d.daten);
        const bytes = new Uint8Array(text.length);
        for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i);
        modelle.set(key, bytes.buffer);
        return bytes.buffer;
    }

    function zeigeModellFenster(bogen, bildAdresse) {
        const leinwand = el('canvas', { class: 'dsa-modell', attrs: { tabindex: '0', role: 'img', 'aria-label': '3D-Modell: ' + bogen.name + '. Mit den Pfeiltasten drehen, mit Umschalt und Pfeiltasten verschieben, mit Plus und Minus zoomen.' } });
        const status = el('p', { class: 'meldung', text: 'Modell lädt …', attrs: { role: 'status', 'aria-live': 'polite' } });
        const knoepfe = [
            bildAdresse ? el('button', {
                class: 'knopf knopf-zweit', text: 'Bild zeigen', attrs: { type: 'button' },
                on: { click: () => oeffneDialog(bogen.name, [
                    el('img', { class: 'besitz-dialog-bild', attrs: { src: bildAdresse, alt: 'Bild: ' + bogen.name } }),
                    el('div', { class: 'besitz-form-knoepfe' }, [el('button', { class: 'knopf knopf-zweit', text: 'Schließen', attrs: { type: 'button' }, on: { click: () => dialog.close() } })])
                ]) }
            }) : null,
            el('button', { class: 'knopf knopf-zweit', text: 'Schließen', attrs: { type: 'button' }, on: { click: () => dialog.close() } })
        ].filter(Boolean);
        oeffneDialog(bogen.name, [
            leinwand,
            status,
            el('p', { class: 'leise besitz-hinweis', text: 'Ziehen: drehen. Zwei Finger: zoomen und verschieben. Am PC: Mausrad zoomt zur Maus, rechte Maustaste verschiebt. Doppeltipp: zurück.' }),
            el('div', { class: 'besitz-form-knoepfe' }, knoepfe)
        ]);
        holeModell(bogen)
            .then(async (puffer) => {
                if (!leinwand.isConnected) return;
                const stopp = await zeigeModell(leinwand, puffer);
                if (!leinwand.isConnected) { stopp(); return; }
                stoppeModell = stopp;
                status.textContent = '';
            })
            .catch((e) => { if (leinwand.isConnected) { leinwand.hidden = true; status.textContent = 'Modell nicht geladen: ' + e.message; } });
    }

    function eigenschaftenKarte(bogen) {
        const zeile = (e) => el('div', { class: 'dsa-zeile' }, [
            el('span', { class: 'dsa-zeile-name', text: e.n || e.k }),
            el('span', { class: 'leise', text: e.n ? e.k : '' }),
            el('span', { class: 'dsa-zeile-wert', text: e.w || '–' })
        ]);
        const eig = bogen.eigenschaften.filter((e) => e.g !== 'b');
        const basis = bogen.eigenschaften.filter((e) => e.g === 'b');
        const inhalt = [];
        if (eig.length) inhalt.push(el('h3', { class: 'dsa-gruppe', text: 'Eigenschaften' }), ...eig.map(zeile));
        if (basis.length) inhalt.push(el('h3', { class: 'dsa-gruppe', text: 'Basiswerte' }), ...basis.map(zeile));
        if (bogen.zaehler.length) {
            inhalt.push(el('h3', { class: 'dsa-gruppe', text: 'Zähler oben' }), ...bogen.zaehler.map((z) => el('div', { class: 'dsa-zeile' }, [
                el('span', { class: 'dsa-zeile-name', text: symbol(z) + ' ' + (z.n || z.k) }),
                el('span', { class: 'leise', text: nurLesen ? (z.max != null && z.max !== '' ? 'höchstens ' + z.max : '') : 'Start ' + (z.art === 'geld' ? geldText(z.start) : z.start) + (z.max != null ? ', höchstens ' + z.max : '') }),
                el('span', { class: 'dsa-zeile-wert', text: z.art === 'geld' ? geldText(stand(bogen, z)) : String(stand(bogen, z)) })
            ])));
        }
        if (!inhalt.length) inhalt.push(el('p', { class: 'leise', text: leerText || 'Noch leer. Tippe auf ✎.' }));
        return karte('eigenschaften', 'Eigenschaften und Basiswerte', { zeichen: '✎', label: 'Eigenschaften bearbeiten', tun: () => zeigeEigenschaftenForm(bogen) }, inhalt);
    }

    // --- Hintergrundgeschichte (1.13.18, Wunsch der Person, 7.12.2026): ein langer Text je Charakter.
    // Ab 1.13.19 auch im Gruppen-Link und im alten Link je Bogen zu lesen (Entscheidung der Person, 7.12.2026), dort ohne ✎ und nur, wenn sie nicht leer ist ---
    function geschichteKarte(bogen) {
        const text = bogen.geschichte || '';
        return karte('geschichte', 'Hintergrundgeschichte', { zeichen: '✎', label: 'Hintergrundgeschichte bearbeiten', tun: () => zeigeGeschichteForm(bogen) },
            [text ? el('p', { class: 'dsa-notiz dsa-geschichte', text }) : el('p', { class: 'leise', text: 'Noch leer. Tippe auf ✎.' })]);
    }

    function zeigeGeschichteForm(bogen) {
        const status = el('p', { class: 'meldung', attrs: { role: 'status', 'aria-live': 'polite' } });
        const text = el('textarea', { attrs: { id: 'dsa-geschichte', maxlength: 10000, rows: 14, placeholder: 'Herkunft, Familie, wichtige Ereignisse …' } });
        text.value = bogen.geschichte || '';
        const knoepfe = formKnoepfe(null);
        async function absenden(ev) {
            ev.preventDefault();
            if (!await senden(status, knoepfe, 'bogen_speichern', { bogen: { ...bogenWerte(bogen), geschichte: text.value.trim() } })) return;
            dialog.close();
            zeigeAlles();
            zeigeGespeichert();
        }
        oeffneDialog('Hintergrundgeschichte', [
            el('form', { class: 'formular', on: { submit: absenden } }, [
                ...feld('dsa-geschichte', 'Geschichte von ' + bogen.name, text),
                el('p', { class: 'leise besitz-hinweis', text: 'Höchstens 10000 Zeichen. Alle mit dem Gruppen-Link können sie lesen.' }),
                status,
                el('div', { class: 'besitz-form-knoepfe' }, knoepfe)
            ])
        ]);
        text.focus();
    }

    // --- Verlauf (6.4): neueste Änderung oben, Filter je Zähler ---
    function verlaufKarte(bogen) {
        const liste = daten.verlauf.map((v, i) => ({ v, i })).filter(({ v }) => v.bogen_id === bogen.id)
            .sort((a, b) => vergleicheVerlauf(a.v, b.v) || b.i - a.i).map(({ v }) => v);
        const filter = el('select', { attrs: { id: 'dsa-verlauf-filter', 'aria-label': 'Zähler wählen' } }, [
            el('option', { text: 'Alle Zähler', attrs: { value: '' } }),
            ...bogen.zaehler.map((z) => el('option', { text: symbol(z) + ' ' + (z.n || z.k), attrs: { value: z.k } }))
        ]);
        filter.value = verlaufFilter && bogen.zaehler.some((z) => z.k === verlaufFilter) ? verlaufFilter : '';
        const box = el('div', { class: 'dsa-verlauf' });
        function zeige() {
            leeren(box);
            const passend = liste.filter((v) => !filter.value || v.zaehler === filter.value);
            if (!passend.length) {
                box.append(el('p', { class: 'leise', text: liste.length ? 'Keine Änderung bei diesem Zähler.' : 'Noch keine Änderung. Tippe oben auf einen Zähler.' }));
                return;
            }
            const sichtbar = verlaufAlle ? passend : passend.slice(0, VERLAUF_ANFANG);
            box.append(el('ul', { class: 'dsa-verlauf-liste' }, sichtbar.map((v) => verlaufZeile(bogen, v, true))));
            if (sichtbar.length < passend.length) {
                box.append(el('button', { class: 'knopf knopf-zweit', text: 'Alle ' + passend.length + ' zeigen', attrs: { type: 'button' }, on: { click: () => { verlaufAlle = true; zeige(); } } }));
            }
        }
        filter.addEventListener('change', () => { verlaufFilter = filter.value; zeige(); });
        zeige();
        const ersterZaehler = bogen.zaehler[0];
        const knopf = ersterZaehler ? { zeichen: '+', label: 'Zähler ändern', tun: () => zeigeZaehlerForm(bogen, bogen.zaehler.find((z) => z.k === filter.value) || ersterZaehler) }
            : { zeichen: '✎', label: 'Zähler einrichten', tun: () => zeigeEigenschaftenForm(bogen) };
        return karte('verlauf', 'Verlauf', knopf, [bogen.zaehler.length > 1 ? filter : null, box], liste.length);
    }

    // Eine Zeile im Verlauf: Zähler, Änderung, Tag (ab 1.13.9 mit Titel des Abenteuers), Notiz. mitAbenteuer = Titel zeigen (nicht im Abenteuer selbst)
    function verlaufZeile(bogen, v, mitAbenteuer, mitName) {
        const z = bogen.zaehler.find((x) => x.k === v.zaehler);
        const ab = mitAbenteuer && v.abenteuer_id ? daten.abenteuer.find((a) => a.id === v.abenteuer_id) : null;
        return el('li', { class: 'dsa-verlauf-zeile' + (v.aenderung < 0 ? ' ist-minus' : '') }, [
            el('span', { class: 'dsa-verlauf-wer', text: (mitName && bogen.name ? bogen.name + ': ' : '') + (z ? symbol(z) + ' ' : '') + v.zaehler }),
            el('span', { class: 'dsa-verlauf-wert' }, istAusgegeben(z, v.aenderung)
                ? [el('span', { text: '− ' + Math.abs(v.aenderung) }), el('small', { text: ' ausgegeben' })]
                : [el('span', { text: aenderungText(z, v.aenderung) })]),
            el('span', { class: 'leise dsa-verlauf-datum', text: datumText(v.tag || v.datum, true) + (ab ? ' · ' + ab.titel : '') }),
            v.notiz ? el('span', { class: 'dsa-verlauf-notiz', text: v.notiz }) : null
        ]);
    }

    // Gespielte Abenteuer eines Bogens, das zuletzt gespielte zuerst (nach der letzten Session, ohne Session nach dem Anlegen)
    function abenteuerVon(bogen) {
        const letzte = (a) => daten.sessions.filter((x) => x.abenteuer_id === a.id).reduce((m, x) => (x.datum > m ? x.datum : m), '');
        return daten.abenteuer.filter((a) => a.art === 'spieler' && (a.bogen_id === bogen.id || (a.dabei || []).includes(bogen.id)))
            .map((a) => ({ a, l: letzte(a) }))
            .sort((x, y) => (x.l < y.l ? 1 : x.l > y.l ? -1 : String(y.a.geaendert_am).localeCompare(String(x.a.geaendert_am))))
            .map(({ a }) => a);
    }

    // --- Zähler ändern (6.4): „+“ oder „−“, Betrag, Notiz; ab 1.13.9 Abenteuer und Tag ---
    function zeigeZaehlerForm(bogen, z) {
        const status = el('p', { class: 'meldung', attrs: { role: 'status', 'aria-live': 'polite' } });
        const jetzt = stand(bogen, z);
        const max = z.max != null && z.max !== '' ? Number(z.max) : null;
        let richtung = 1;
        const ap = z.art === 'ap';
        const plus = el('button', { class: 'dsa-richtung', text: ap ? '+ gesammelt' : '+ dazu', attrs: { type: 'button', 'aria-pressed': 'true' }, on: { click: () => setzeRichtung(1) } });
        const minus = el('button', { class: 'dsa-richtung', text: ap ? '− ausgegeben' : '− weg', attrs: { type: 'button', 'aria-pressed': 'false' }, on: { click: () => setzeRichtung(-1) } });
        function setzeRichtung(r) {
            richtung = r;
            plus.setAttribute('aria-pressed', String(r === 1));
            minus.setAttribute('aria-pressed', String(r === -1));
        }
        const zahl = (id, label) => el('input', { attrs: { id, type: 'number', inputmode: 'numeric', min: '0', max: '1000000', step: '1', placeholder: '0', 'aria-label': label } });
        // Geld: ein Feld je Münze, die App rechnet in Kreuzer um
        const muenzen = z.art === 'geld' ? MUENZEN.map(([wert, kurz, name]) => [wert, zahl('dsa-z-' + kurz, name), kurz, name]) : null;
        const betrag = muenzen ? null : zahl('dsa-z-betrag', 'Betrag');
        const notiz = textFeld('dsa-z-notiz', '', 100, { placeholder: 'freiwillig, zum Beispiel Kampf mit Orks' });
        // Session wählen (Entscheidung der Person, 5.12.2026): „Datum · Titel des Abenteuers“, neueste oben.
        // Vorgewählt die Session von heute; gibt es keine, „heute, neu“ im zuletzt gespielten Abenteuer.
        const abListe = abenteuerVon(bogen);
        const tagHeute = heute();
        const wahlen = [];
        abListe.forEach((a) => {
            if (a.datum !== tagHeute && !daten.sessions.some((x) => x.abenteuer_id === a.id && x.datum === tagHeute)) {
                wahlen.push({ a, tag: tagHeute, neu: true, text: datumText(tagHeute, true) + ' (neue Session) · ' + a.titel });
            }
        });
        // Sessions und (ab 1.13.12) das eigene Datum eines Abenteuers, wenn es an diesem Tag keine Session hat
        const tage = daten.sessions.filter((x) => abListe.some((a) => a.id === x.abenteuer_id)).map((x) => ({ a: abListe.find((y) => y.id === x.abenteuer_id), tag: x.datum }));
        abListe.forEach((a) => { if (a.datum && !tage.some((t) => t.a.id === a.id && t.tag === a.datum)) tage.push({ a, tag: a.datum }); });
        tage.sort((x, y) => (x.tag < y.tag ? 1 : x.tag > y.tag ? -1 : 0))
            .forEach(({ a, tag }) => wahlen.push({ a, tag, neu: false, text: datumText(tag, true) + ' · ' + a.titel }));
        // 1.13.10 (Wunsch der Person): „Neues Abenteuer …“ legt ein Abenteuer mit einer Session von heute an. Vorgewählt, wenn es noch keins gibt.
        const sessionWahl = el('select', { attrs: { id: 'dsa-z-session' } }, [
            ...wahlen.map((w, i) => el('option', { text: w.text, attrs: { value: String(i) } })),
            el('option', { text: datumText(tagHeute, true) + ' · Neues Abenteuer …', attrs: { value: 'neu' } }),
            el('option', { text: 'ohne Session', attrs: { value: '' } })
        ]);
        const heuteDa = wahlen.findIndex((w) => !w.neu && w.tag === tagHeute);
        sessionWahl.value = heuteDa >= 0 ? String(heuteDa) : (wahlen.length ? '0' : 'neu');
        const neuTitel = textFeld('dsa-z-neu-titel', '', 80, { placeholder: 'Titel des neuen Abenteuers' });
        const neuBox = el('div', { class: 'formular' }, feld('dsa-z-neu-titel', 'Titel des neuen Abenteuers', neuTitel));
        const zeigeNeu = () => { neuBox.hidden = sessionWahl.value !== 'neu'; };
        sessionWahl.addEventListener('change', () => { zeigeNeu(); if (sessionWahl.value === 'neu') neuTitel.focus(); });
        zeigeNeu();
        let neuAngelegt = null;
        const voll = z.art === 'leben' && max != null ? el('button', {
            class: 'knopf knopf-zweit', text: 'Voll (' + max + ')', attrs: { type: 'button', disabled: jetzt >= max },
            on: { click: () => { setzeRichtung(1); betrag.value = String(max - jetzt); notiz.focus(); } }
        }) : null;
        const knoepfe = formKnoepfe(null);

        const leseBetrag = () => (muenzen
            ? muenzen.reduce((s, [wert, f]) => s + wert * (Number(f.value) || 0), 0)
            : Number(betrag.value));
        async function absenden(ev) {
            ev.preventDefault();
            const felder = muenzen ? muenzen.map(([, f]) => f) : [betrag];
            if (felder.some((f) => f.value !== '' && (!Number.isInteger(Number(f.value)) || Number(f.value) < 0))) { status.textContent = 'Bitte nur ganze Zahlen ab 0.'; return; }
            let b = leseBetrag();
            if (!(b > 0)) { status.textContent = 'Bitte einen Betrag angeben.'; return; }
            if (b > 1000000) { status.textContent = 'Der Betrag ist zu groß.'; return; }
            let hinweis = '';
            if (richtung === 1 && max != null && jetzt + b > max) {
                // Nicht über den Höchstwert: nur bis voll speichern
                b = max - jetzt;
                if (b <= 0) { status.textContent = 'Ist schon voll (' + max + ').'; return; }
                hinweis = 'bis zum Höchstwert';
            }
            if (richtung === -1 && z.art === 'geld' && b > jetzt) { status.textContent = 'So viel Geld ist nicht da (nur ' + geldText(jetzt) + ').'; return; }
            let w = sessionWahl.value === '' || sessionWahl.value === 'neu' ? null : wahlen[Number(sessionWahl.value)];
            if (sessionWahl.value === 'neu') {
                const titel = neuTitel.value.trim();
                if (!titel) { status.textContent = 'Bitte einen Titel für das neue Abenteuer angeben.'; neuTitel.focus(); return; }
                // Schon angelegt (die Änderung kam beim ersten Mal nicht an): nicht noch ein Abenteuer anlegen
                if (!neuAngelegt) {
                    const ab = await senden(status, knoepfe, 'abenteuer_speichern', { abenteuer: { art: 'spieler', bogen_id: bogen.id, titel, text: '' } });
                    if (!ab || !ab.id) return;
                    neuAngelegt = ab.id;
                }
                w = { a: { id: neuAngelegt }, tag: tagHeute, neu: true };
            }
            const antwort = await senden(status, knoepfe, 'verlauf_neu', {
                bogen_id: bogen.id, zaehler: z.k, aenderung: richtung * b, notiz: notiz.value.trim(),
                abenteuer_id: w ? w.a.id : '', tag: w ? w.tag : tagHeute, neue_session: Boolean(w && w.neu)
            });
            if (!antwort) return;
            dialog.close();
            zeigeAlles();
            zeigeGespeichert(aenderungText(z, richtung * b), hinweis);
        }

        const standText = ap
            ? 'Gesammelt ' + jetzt + ' · frei ' + summe(bogen, z)
            : 'Jetzt ' + wertText(z, jetzt) + (max != null ? ' von ' + max : '');
        oeffneDialog(symbol(z) + ' ' + (z.n || z.k), [
            el('form', { class: 'formular', on: { submit: absenden } }, [
                el('p', { class: 'dsa-z-stand', text: standText }),
                el('div', { class: 'dsa-richtungen', attrs: { role: 'group', 'aria-label': 'Richtung' } }, [plus, minus]),
                ...(muenzen
                    ? [el('span', { class: 'dsa-z-label', text: 'Betrag' }), el('div', { class: 'dsa-muenzen' }, muenzen.map(([, f, kurz, name]) => el('label', { attrs: { for: f.id, title: name } }, [f, el('span', { text: kurz })])))]
                    : feld('dsa-z-betrag', 'Betrag', betrag)),
                voll,
                ...feld('dsa-z-session', 'Session', sessionWahl),
                neuBox,
                ...feld('dsa-z-notiz', 'Notiz', notiz),
                status,
                el('div', { class: 'besitz-form-knoepfe' }, knoepfe)
            ].filter(Boolean))
        ]);
        (muenzen ? muenzen[0][1] : betrag).focus();
    }

    // Tipp auf einen Eintrag: Formular, im geteilten Bogen nur ansehen
    function oeffneEintrag(bogen, def, e) {
        if (nurLesen) zeigeEintrag(def, e); else zeigeEintragForm(bogen, def, e);
    }

    // Ein Eintrag nur zum Lesen (geteilter Bogen, 6.6)
    function zeigeEintrag(def, e) {
        const f = e.felder || {};
        const zeilen = [];
        if (e.gruppe) zeilen.push(['Gruppe', e.gruppe]);
        if (e.probe) zeilen.push(['Probe', e.probe]);
        if (e.wert && def.wert) zeilen.push([def.wert.replace(/ \(freiwillig\)$/, ''), e.wert]);
        (def.felder || []).forEach(([k, t, typ]) => {
            if (typ === 'liste' || typ === 'haken' || !f[k]) return;
            zeilen.push([t.replace(/ \(.*\)$/, ''), String(f[k])]);
        });
        const mods = Array.isArray(f.mods) ? f.mods : [];
        oeffneDialog(e.name, [
            zeilen.length ? el('dl', { class: 'dsa-felder' }, zeilen.flatMap(([t, w]) => [el('dt', { text: t }), el('dd', { text: w })])) : null,
            e.text ? el('p', { class: 'dsa-notiz', text: e.text }) : null,
            mods.length ? el('ul', { class: 'dsa-mods' }, mods.map((m) => el('li', { text: m }))) : null,
            !zeilen.length && !e.text && !mods.length ? el('p', { class: 'leise', text: 'Keine weiteren Angaben.' }) : null,
            el('div', { class: 'besitz-form-knoepfe' }, [el('button', { class: 'knopf knopf-zweit', text: 'Schließen', attrs: { type: 'button' }, on: { click: () => dialog.close() } })])
        ].filter(Boolean));
    }

    // --- Teilen: ab 1.13.8 ein Gruppen-Link für alle Bögen und Abenteuer (Entscheidung der Person, 5.12.2026) ---
    // Die alten Links je Bogen (6.6, #/bogen/…) gehen weiter, solange sie nicht beendet sind. Neue gibt es nicht mehr.
    function zeigeTeilen(b) {
        const status = el('p', { class: 'meldung', attrs: { role: 'status', 'aria-live': 'polite' } });
        const kennung = (ADRESSE.exec((lesen('skripte', {}) || {}).dsa || '') || [])[1] || '';
        const inhalt = [];
        const knoepfe = [];
        if (!kennung) {
            inhalt.push(el('p', { text: 'Die Script-Adresse von „dsa“ hat nicht die erwartete Form (https://script.google.com/macros/s/…/exec). Bitte in den Einstellungen prüfen.' }));
        } else {
            const link = location.origin + location.pathname + '#/pnp/' + kennung;
            const feldLink = el('input', { attrs: { id: 'dsa-link', type: 'text', readonly: true, value: link } });
            feldLink.addEventListener('focus', () => feldLink.select());
            inhalt.push(
                el('p', { text: 'Mit diesem Link sehen alle deine Charakterbögen, ohne Passwort und nur zum Ansehen (mit Hintergrundgeschichte, ohne Notiz und Verlauf). Abenteuer, Sessions und Bilder darf jede*r anlegen, ändern und löschen. Die DM-Ansicht sieht niemand.' }),
                el('label', { class: 'reiter-name', text: 'Link', attrs: { for: 'dsa-link' } }), feldLink,
                el('p', { class: 'leise', text: 'Der Link geht nur, wenn im Skript „dsa“ die Skripteigenschaft OEFFENTLICH = ja steht. Mit „nein“ ist er sofort zu.' })
            );
            knoepfe.push(el('button', {
                class: 'knopf knopf-bereich', text: 'Link kopieren', attrs: { type: 'button' },
                on: { click: async () => { try { await navigator.clipboard.writeText(link); status.textContent = 'Link kopiert.'; } catch (e) { feldLink.focus(); status.textContent = 'Bitte den Link oben markieren und kopieren.'; } } }
            }));
            if (navigator.share) {
                knoepfe.push(el('button', { class: 'knopf knopf-zweit', text: 'Senden …', attrs: { type: 'button' }, on: { click: () => navigator.share({ title: 'Pen & Paper', url: link }).catch(() => {}) } }));
            }
        }
        if (b.geteilt) {
            inhalt.push(el('p', { class: 'leise', text: 'Für „' + b.name + '“ gibt es noch einen alten Link nur für diesen Bogen. Du kannst ihn beenden.' }));
            knoepfe.push(el('button', {
                class: 'knopf knopf-zweit', text: 'Alten Link beenden', attrs: { type: 'button' },
                on: {
                    click: async () => {
                        if (!confirm('Alten Link für diesen Bogen beenden? Er gilt dann sofort nicht mehr.')) return;
                        if (!await senden(status, knoepfe, 'freigabe', { id: b.id, geaendert_am: b.geaendert_am, was: 'aus' })) return;
                        const links = lesen('dsa_links', {}) || {};
                        delete links[b.id];
                        schreiben('dsa_links', links);
                        zeigeAlles();
                        const jetzt = daten.boegen.find((x) => x.id === b.id);
                        if (jetzt) zeigeTeilen(jetzt); else dialog.close();
                        zeigeGespeichert('Beendet');
                    }
                }
            }));
        }
        oeffneDialog('🔗 Pen & Paper teilen', [...inhalt, status, el('div', { class: 'besitz-form-knoepfe' }, knoepfe)]);
    }

    // --- Fenster und Senden ---

    function oeffneDialog(titel, inhalt) {
        modellAus();
        leeren(dialog);
        dialog.append(el('div', { class: 'besitz-dialog-inhalt' }, [
            el('div', { class: 'form-kopf' }, [
                el('h2', { text: titel, attrs: { id: 'dsa-dialog-titel' } }),
                el('button', { class: 'form-zu', text: '×', attrs: { type: 'button', 'aria-label': 'Schließen' }, on: { click: () => dialog.close() } })
            ]),
            ...inhalt
        ]));
        if (!dialog.open) dialog.showModal();
    }

    // Sendet eine Aktion. Bei Erfolg kommen alle Daten frisch zurück.
    async function senden(status, knoepfe, action, werte) {
        if (sendet) return null;
        sendet = true;
        knoepfe.forEach((k) => { k.disabled = true; });
        status.textContent = 'Sende …';
        try {
            const antwort = oeffentlich ? await apiOeffentlich(offenAdresse, 'offen_' + action, werte) : await api('dsa', action, werte);
            setzeDaten(oeffentlich ? alsOffen(antwort) : antwort);
            status.textContent = '';
            return antwort;
        } catch (e) {
            status.textContent = 'NICHT gespeichert: ' + e.message;
            return null;
        } finally {
            sendet = false;
            knoepfe.forEach((k) => { k.disabled = false; });
        }
    }

    function formKnoepfe(loeschen, loeschenText = 'Bogen löschen') {
        const ok = el('button', { class: 'knopf knopf-bereich', text: 'Speichern', attrs: { type: 'submit' } });
        const abbrechen = el('button', { class: 'knopf knopf-zweit', text: 'Abbrechen', attrs: { type: 'button' }, on: { click: () => dialog.close() } });
        const weg = loeschen ? el('button', { class: 'knopf knopf-zweit', text: loeschenText, attrs: { type: 'button' }, on: { click: loeschen } }) : null;
        return [ok, abbrechen, weg].filter(Boolean);
    }

    const textFeld = (id, wert, max, extra = {}) => el('input', { attrs: { id, type: 'text', maxlength: max, autocomplete: 'off', value: wert || '', ...extra } });
    const feld = (id, titel, eingabe) => [el('label', { text: titel, attrs: { for: id } }), eingabe];

    // Alle Werte eines Bogens zum Senden (die Teile, die das Formular nicht ändert, bleiben wie sie sind)
    const bogenWerte = (b) => ({ id: b.id, geaendert_am: b.geaendert_am, name: b.name, regelwerk: b.regelwerk, kopf: b.kopf, eigenschaften: b.eigenschaften, zaehler: b.zaehler, notiz: b.notiz });

    // --- Bogen anlegen (b = null) oder Kopf ändern ---
    function zeigeBogenForm(b) {
        const status = el('p', { class: 'meldung', attrs: { role: 'status', 'aria-live': 'polite' } });
        const name = textFeld('dsa-name', b && b.name, 80);
        const regelwerk = el('select', { attrs: { id: 'dsa-regelwerk' } }, [
            el('option', { text: 'DSA', attrs: { value: 'dsa' } }), el('option', { text: 'DnD', attrs: { value: 'dnd' } })
        ]);
        regelwerk.value = b ? b.regelwerk : 'dsa';
        const kopfFelder = KOPF.map(([k, t]) => [k, t, textFeld('dsa-kopf-' + k, b && b.kopf[k], 80)]);
        const notiz = el('textarea', { attrs: { id: 'dsa-notiz', maxlength: 1000, rows: 3, placeholder: 'freiwillig' } });
        notiz.value = b ? b.notiz : '';
        const knoepfe = formKnoepfe(b ? () => loeschen(b, status, knoepfe) : null);

        // Bild (6.5): hochladen oder Drive-Link (js/ui/bild.js). Mitgeschickt wird es nur, wenn sich etwas geändert hat.
        const bild = bildFeld({ id: 'dsa-bild', alt: 'Bild des Helden', bilder });
        bild.setze(b ? b.bild || '' : '');
        const modell = modellFeld(b ? b.modell || '' : '');

        async function absenden(ev) {
            ev.preventDefault();
            if (!name.value.trim()) { status.textContent = 'Bitte einen Namen angeben.'; return; }
            const kopf = {};
            kopfFelder.forEach(([k, , f]) => { if (f.value.trim()) kopf[k] = f.value.trim(); });
            const werte = b ? bogenWerte(b) : { eigenschaften: VORLAGE_EIGENSCHAFTEN, zaehler: VORLAGE_ZAEHLER };
            Object.assign(werte, { name: name.value.trim(), regelwerk: regelwerk.value, kopf, notiz: notiz.value.trim() });
            if (bild.geaendert) Object.assign(werte, bild.werte());
            if (modell.geaendert) Object.assign(werte, modell.werte());
            const antwort = await senden(status, knoepfe, 'bogen_speichern', { bogen: werte });
            if (!antwort) return;
            // Neu hochgeladenes Bild gleich merken, dann muss es nicht neu geladen werden
            const neu = antwort.boegen && antwort.boegen.find((x) => x.id === (b ? b.id : antwort.id));
            if (neu) bild.merke(neu.bild);
            dialog.close();
            if (antwort.id) { schreiben('dsa_bogen', antwort.id); auswahl.value = antwort.id; }
            zeigeAlles();
            zeigeGespeichert(b ? 'Gespeichert' : 'Bogen angelegt');
        }

        oeffneDialog(b ? 'Kopf bearbeiten' : 'Neuer Bogen', [
            el('form', { class: 'formular', on: { submit: absenden } }, [
                ...feld('dsa-name', 'Name', name),
                ...feld('dsa-regelwerk', 'Für', regelwerk),
                b ? null : el('p', { class: 'leise besitz-hinweis', text: 'Der Bogen startet mit den Eigenschaften und Zählern von DSA. Alles lässt sich danach ändern.' }),
                ...kopfFelder.flatMap(([k, t, f]) => feld('dsa-kopf-' + k, t, f)),
                ...feld('dsa-notiz', 'Notiz', notiz),
                ...bild.elemente,
                el('p', { class: 'leise besitz-hinweis', text: 'Das Bild liegt in deinem Google Drive im Ordner „Thetadex DSA“.' }),
                ...modell.elemente,
                status,
                el('div', { class: 'besitz-form-knoepfe' }, knoepfe)
            ])
        ]);
    }

    // 3D-Modell im Formular (1.13.33): GLB-Datei wählen (höchstens 8 MB) oder Drive-Link, „Modell entfernen“.
    // Mitgeschickt wird es nur, wenn sich etwas geändert hat: { modell_daten } (neu) oder { modell } (Link, bisher oder leer).
    function modellFeld(kennung) {
        let daten = null;
        let geaendert = false;
        const text = el('p', { class: 'leise besitz-hinweis', text: kennung ? 'Ein 3D-Modell ist gespeichert. Tipp auf das Bild zeigt es.' : '' });
        const datei = el('input', { attrs: { id: 'dsa-modell', type: 'file', accept: '.glb,model/gltf-binary' }, on: { change: () => gewaehlt() } });
        const link = el('input', {
            attrs: { id: 'dsa-modell-link', type: 'url', inputmode: 'url', autocomplete: 'off', spellcheck: 'false', placeholder: 'https://drive.google.com/…' },
            on: { input: () => { geaendert = true; daten = null; datei.value = ''; text.textContent = link.value.trim() ? 'Das Modell aus dem Link gilt nach dem Speichern.' : ''; } }
        });
        const entfernen = el('button', {
            class: 'knopf knopf-zweit', text: 'Modell entfernen', attrs: { type: 'button', hidden: !kennung },
            on: { click: () => { geaendert = true; daten = null; kennung = ''; datei.value = ''; link.value = ''; entfernen.hidden = true; text.textContent = 'Das Modell wird beim Speichern entfernt (die Datei bleibt im Drive).'; } }
        });
        async function gewaehlt() {
            const d = datei.files && datei.files[0];
            if (!d) return;
            daten = null;
            if (d.size > MAX_MODELL) { datei.value = ''; text.textContent = 'Das Modell ist zu groß (höchstens 8 MB).'; return; }
            const bytes = new Uint8Array(await d.arrayBuffer());
            if (!(bytes[0] === 0x67 && bytes[1] === 0x6C && bytes[2] === 0x54 && bytes[3] === 0x46)) { datei.value = ''; text.textContent = 'Bitte eine GLB-Datei wählen.'; return; }
            let roh = '';
            for (let i = 0; i < bytes.length; i += 0x8000) roh += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
            daten = btoa(roh);
            link.value = '';
            geaendert = true;
            entfernen.hidden = false;
            text.textContent = 'Modell gewählt (' + (d.size / 1000000).toFixed(1).replace('.', ',') + ' MB). Es wird beim Speichern hochgeladen.';
        }
        return {
            elemente: [
                el('label', { text: '3D-Modell (freiwillig): GLB-Datei wählen', attrs: { for: 'dsa-modell' } }), datei,
                el('label', { text: 'oder Google-Drive-Link zur GLB-Datei', attrs: { for: 'dsa-modell-link' } }), link,
                text, entfernen
            ],
            get geaendert() { return geaendert; },
            werte() {
                return daten ? { modell_daten: daten } : { modell: link.value.trim() || kennung };
            }
        };
    }

    async function loeschen(b, status, knoepfe) {
        if (!confirm('Bogen „' + b.name + '“ mit allen Einträgen löschen? (Im Sheet zurückholbar)')) return;
        const antwort = await senden(status, knoepfe, 'bogen_loeschen', { id: b.id, geaendert_am: b.geaendert_am });
        if (!antwort) return;
        dialog.close();
        zeigeAlles();
        zeigeGespeichert('Gelöscht');
    }

    // --- Eigenschaften, Basiswerte und Zähler ändern ---
    function zeigeEigenschaftenForm(b) {
        const status = el('p', { class: 'meldung', attrs: { role: 'status', 'aria-live': 'polite' } });
        let nr = 0;
        const eigBox = el('div', { class: 'dsa-zeilen-form' });
        const basisBox = el('div', { class: 'dsa-zeilen-form' });
        const zaehlerBox = el('div', { class: 'dsa-zeilen-form' });

        // Eine Zeile mit Kürzel, Name und Wert; g = 'e' (Eigenschaft, oben in der Leiste) oder 'b' (Basiswert)
        function eigZeile(e, g) {
            const i = nr++;
            const k = textFeld('dsa-e-k-' + i, e.k, 8, { 'aria-label': 'Kürzel', placeholder: 'Kürzel' });
            const n = textFeld('dsa-e-n-' + i, e.n, 40, { 'aria-label': 'Name', placeholder: 'Name' });
            const w = textFeld('dsa-e-w-' + i, e.w, 20, { 'aria-label': 'Wert', placeholder: 'Wert', inputmode: 'text' });
            const zeile = el('div', { class: 'dsa-eig-zeile' }, [k, n, w,
                el('button', { class: 'dsa-stift', text: '×', attrs: { type: 'button', 'aria-label': 'Zeile entfernen' }, on: { click: () => zeile.remove() } })]);
            zeile.wert = () => ({ k: k.value.trim(), n: n.value.trim(), w: w.value.trim(), g });
            return zeile;
        }

        function zaehlerZeile(z) {
            const i = nr++;
            const k = textFeld('dsa-z-k-' + i, z.k, 8, { 'aria-label': 'Kürzel', placeholder: 'Kürzel' });
            const n = textFeld('dsa-z-n-' + i, z.n, 40, { 'aria-label': 'Name', placeholder: 'Name' });
            const art = el('select', { attrs: { 'aria-label': 'Art' } }, ARTEN.map(([w, t]) => el('option', { text: t, attrs: { value: w } })));
            art.value = z.art || 'zahl';
            const start = el('input', { attrs: { type: 'number', step: '1', 'aria-label': 'Startwert', placeholder: 'Start', value: z.start ?? 0 } });
            const max = el('input', { attrs: { type: 'number', step: '1', min: '0', 'aria-label': 'Höchstwert', placeholder: 'max', value: z.max ?? '' } });
            const zeile = el('div', { class: 'dsa-zaehler-zeile' }, [k, n, art, start, max,
                el('button', { class: 'dsa-stift', text: '×', attrs: { type: 'button', 'aria-label': 'Zähler entfernen' }, on: { click: () => zeile.remove() } })]);
            zeile.wert = () => ({ k: k.value.trim(), n: n.value.trim(), art: art.value, start: start.value.trim() === '' ? 0 : Number(start.value), max: max.value.trim() === '' ? null : Number(max.value) });
            return zeile;
        }

        b.eigenschaften.forEach((e) => (e.g === 'b' ? basisBox : eigBox).append(eigZeile(e, e.g === 'b' ? 'b' : 'e')));
        b.zaehler.forEach((z) => zaehlerBox.append(zaehlerZeile(z)));
        const knoepfe = formKnoepfe(null);

        async function absenden(ev) {
            ev.preventDefault();
            const eigenschaften = [...eigBox.children, ...basisBox.children].map((z) => z.wert()).filter((e) => e.k || e.n || e.w);
            const zaehler = [...zaehlerBox.children].map((z) => z.wert()).filter((z) => z.k || z.n);
            if (eigenschaften.some((e) => !e.k) || zaehler.some((z) => !z.k)) { status.textContent = 'Jede Zeile braucht ein Kürzel.'; return; }
            const werte = { ...bogenWerte(b), eigenschaften, zaehler };
            if (!await senden(status, knoepfe, 'bogen_speichern', { bogen: werte })) return;
            dialog.close();
            zeigeAlles();
            zeigeGespeichert();
        }

        oeffneDialog('Eigenschaften und Basiswerte', [
            el('form', { class: 'formular', on: { submit: absenden } }, [
                el('h3', { class: 'dsa-gruppe', text: 'Eigenschaften (oben in der Leiste)' }),
                el('p', { class: 'leise besitz-hinweis', text: 'Je Zeile Kürzel, Name und Wert.' }),
                eigBox,
                el('button', { class: 'knopf knopf-zweit', text: '+ Eigenschaft', attrs: { type: 'button' }, on: { click: () => eigBox.append(eigZeile({}, 'e')) } }),
                el('h3', { class: 'dsa-gruppe', text: 'Basiswerte' }),
                basisBox,
                el('button', { class: 'knopf knopf-zweit', text: '+ Basiswert', attrs: { type: 'button' }, on: { click: () => basisBox.append(eigZeile({}, 'b')) } }),
                el('h3', { class: 'dsa-gruppe', text: 'Zähler oben' }),
                el('p', { class: 'leise besitz-hinweis', text: 'Startwert ist der Stand vor dem Verlauf (Geld in Kreuzern: 1 D = 10 S = 100 H = 1000 K). Höchstwert zum Beispiel für LeP und AsP.' }),
                zaehlerBox,
                el('button', { class: 'knopf knopf-zweit', text: '+ Zähler', attrs: { type: 'button' }, on: { click: () => zaehlerBox.append(zaehlerZeile({ k: '', n: '', art: 'zahl', start: 0, max: null })) } }),
                status,
                el('div', { class: 'besitz-form-knoepfe' }, knoepfe)
            ])
        ]);
    }

    // --- Eintrag einer Liste anlegen (e = null) oder ändern ---
    function zeigeEintragForm(bogen, def, e, vorgabe = {}) {
        const status = el('p', { class: 'meldung', attrs: { role: 'status', 'aria-live': 'polite' } });
        const eigene = daten.eintraege.filter((x) => x.bogen_id === bogen.id);
        const art = el('select', { attrs: { id: 'dsa-ein-art' } }, def.arten.map(([a, , einzel]) => el('option', { text: einzel, attrs: { value: a } })));
        art.value = e ? e.abschnitt : (vorgabe.abschnitt || def.arten[0][0]);
        const name = textFeld('dsa-ein-name', e && e.name, 80);
        const wert = textFeld('dsa-ein-wert', e && e.wert, 20);
        const probe = textFeld('dsa-ein-probe', e && e.probe, 30, { placeholder: def.probe || '' });
        let gruppe = null;
        if (def.art === 'gruppen') {
            gruppe = auswahlFeld({ id: 'dsa-ein-gruppe', maxlength: 40, placeholder: 'wählen oder eintippen' });
            gruppe.setzeEintraege(gruppenFolge([...TALENT_GRUPPEN, ...eigene.filter((x) => x.abschnitt === 'talent').map((x) => x.gruppe)], TALENT_GRUPPEN).filter(Boolean));
            gruppe.feld.value = e ? e.gruppe : (vorgabe.gruppe || '');
        }
        const zusatz = (def.felder || []).map(([k, t, typ]) => {
            const alt = e && e.felder ? e.felder[k] : null;
            if (typ === 'liste') {
                // Je Zeile ein Eintrag (zum Beispiel Modifikationen eines Zaubers)
                const f = el('textarea', { attrs: { id: 'dsa-ein-' + k, rows: 3, placeholder: 'freiwillig' } });
                f.value = Array.isArray(alt) ? alt.join('\n') : '';
                return { k, t, box: f, feld: f, wert: () => f.value.split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 20) };
            }
            if (typ === 'haken') {
                const f = el('input', { attrs: { id: 'dsa-ein-' + k, type: 'checkbox', checked: alt === true } });
                return { k, t, haken: true, box: el('div', { class: 'uni-schalter' }, [f, el('label', { text: t, attrs: { for: f.id } })]), feld: f, wert: () => f.checked };
            }
            if (k === 'talent') {
                // Kampftechniken des Bogens zum Antippen (1.13.18)
                const a = auswahlFeld({ id: 'dsa-ein-talent', maxlength: 80, placeholder: 'leer = Talent mit dem Namen der Art' });
                a.setzeEintraege(sortiere(eigene.filter((x) => x.abschnitt === 'talent' && x.gruppe === 'Kampftechniken')).map((x) => x.name));
                a.feld.value = (alt && String(alt)) || '';
                return { k, t, box: a.box, feld: a.feld };
            }
            if (k === 'ort') {
                const a = auswahlFeld({ id: 'dsa-ein-ort', maxlength: 200, placeholder: 'wählen oder eintippen' });
                a.setzeEintraege(gruppenFolge(eigene.filter((x) => x.abschnitt === 'besitz').map((x) => String((x.felder && x.felder.ort) || ''))).filter(Boolean));
                a.feld.value = e ? ((e.felder && e.felder.ort) || '') : (vorgabe.ort || '');
                return { k, t, box: a.box, feld: a.feld, bleibt: true };
            }
            const f = textFeld('dsa-ein-' + k, e && e.felder && e.felder[k], 200);
            return { k, t, box: f, feld: f };
        });
        const text = el('textarea', { attrs: { id: 'dsa-ein-text', maxlength: 3000, rows: 3, placeholder: 'freiwillig' } });
        text.value = e ? e.text : '';
        const reihe = el('input', { attrs: { id: 'dsa-ein-reihe', type: 'number', inputmode: 'numeric', min: '1', max: '9999', step: '1', placeholder: 'leer = nach Name', value: e && e.reihenfolge ? e.reihenfolge : '' } });
        const knoepfe = formKnoepfe(e ? () => eintragLoeschen(e, status, knoepfe) : null, 'Löschen');
        // Beim Anlegen: speichern und gleich den nächsten eintragen (Gruppe, Ort und Art bleiben)
        let weiter = false;
        if (!e) knoepfe.splice(1, 0, el('button', { class: 'knopf knopf-zweit', text: 'Speichern und weiter', attrs: { type: 'submit' }, on: { click: () => { weiter = true; } } }));

        async function absenden(ev) {
            ev.preventDefault();
            const mitWeiter = weiter;
            weiter = false;
            if (!name.value.trim()) { status.textContent = 'Bitte einen Namen angeben.'; name.focus(); return; }
            const felder = {};
            zusatz.forEach((z) => {
                const v = z.wert ? z.wert() : z.feld.value.trim();
                if (Array.isArray(v) ? v.length : v) felder[z.k] = v;
            });
            if (e && e.felder) Object.keys(e.felder).forEach((k) => { if (!(def.felder || []).some(([x]) => x === k)) felder[k] = e.felder[k]; });
            const eintrag = {
                bogen_id: bogen.id, abschnitt: art.value, name: name.value.trim(), wert: def.wert ? wert.value.trim() : (e ? e.wert : ''),
                probe: def.probe ? probe.value.trim() : (e ? e.probe : ''), gruppe: gruppe ? gruppe.feld.value.trim() : (e ? e.gruppe : ''),
                felder, text: text.value.trim(), reihenfolge: reihe.value.trim() === '' ? 0 : Number(reihe.value)
            };
            if (e) Object.assign(eintrag, { id: e.id, geaendert_am: e.geaendert_am });
            if (!await senden(status, knoepfe, 'eintrag_speichern', { eintrag })) return;
            zeigeAlles();
            if (mitWeiter) {
                [name, wert, probe, text, reihe].forEach((f) => { f.value = ''; });
                zusatz.forEach((z) => { if (z.haken) z.feld.checked = false; else if (!z.bleibt) z.feld.value = ''; });
                status.textContent = 'Gespeichert: ' + eintrag.name + '. Jetzt den nächsten eintragen.';
                name.focus();
                return;
            }
            dialog.close();
            zeigeGespeichert();
        }

        const einzel = (def.arten.find(([a]) => a === art.value) || def.arten[0])[2];
        oeffneDialog(e ? einzel + ' bearbeiten' : 'Neu: ' + einzel, [
            el('form', { class: 'formular', on: { submit: absenden } }, [
                def.arten.length > 1 ? feld('dsa-ein-art', 'Art', art) : null,
                ...feld('dsa-ein-name', 'Name', name),
                ...(gruppe ? feld('dsa-ein-gruppe', 'Gruppe', gruppe.box) : []),
                ...(def.probe ? feld('dsa-ein-probe', 'Probe', probe) : []),
                ...(def.wert ? feld('dsa-ein-wert', def.wert, wert) : []),
                ...zusatz.flatMap((z) => (z.haken ? [z.box] : feld(z.feld.id, z.t, z.box))),
                ...feld('dsa-ein-text', def.text || 'Beschreibung', text),
                ...feld('dsa-ein-reihe', 'Reihenfolge (freiwillig)', reihe),
                status,
                el('div', { class: 'besitz-form-knoepfe' }, knoepfe)
            ].flat().filter(Boolean))
        ]);
        name.focus();
    }

    async function eintragLoeschen(e, status, knoepfe) {
        if (!confirm('„' + e.name + '“ löschen? (Im Sheet zurückholbar)')) return;
        if (!await senden(status, knoepfe, 'eintrag_loeschen', { id: e.id, geaendert_am: e.geaendert_am })) return;
        dialog.close();
        zeigeAlles();
        zeigeGespeichert('Gelöscht');
    }

    // --- Laden ---

    function setzeDaten(d) {
        daten = {
            boegen: Array.isArray(d.boegen) ? d.boegen : [],
            eintraege: Array.isArray(d.eintraege) ? d.eintraege : [],
            verlauf: Array.isArray(d.verlauf) ? d.verlauf : [],
            abenteuer: Array.isArray(d.abenteuer) ? d.abenteuer : [],
            sessions: Array.isArray(d.sessions) ? d.sessions : []
        };
        daten.boegen.forEach((b) => {
            b.kopf = b.kopf && typeof b.kopf === 'object' ? b.kopf : {};
            b.eigenschaften = Array.isArray(b.eigenschaften) ? b.eigenschaften : [];
            b.zaehler = Array.isArray(b.zaehler) ? b.zaehler : [];
            b.geschichte = typeof b.geschichte === 'string' ? b.geschichte : '';
            b.modell = typeof b.modell === 'string' ? b.modell : '';
        });
    }

    // Geteilter Bogen: das Skript schickt die aktuellen Werte. Sie werden zum Startwert, ein Verlauf fehlt.
    async function ladeGeteilt() {
        if (!KENNUNG.test(geteilt.kennung) || !SCHLUESSEL.test(geteilt.schluessel)) throw new Error('Dieser Link ist unvollständig. Bitte den ganzen Link öffnen.');
        const d = await apiOeffentlich('https://script.google.com/macros/s/' + geteilt.kennung + '/exec', 'geteilt', { schluessel: geteilt.schluessel });
        const b = d && d.bogen;
        if (!b || !b.id) throw new Error('Der Bogen kam nicht an.');
        b.zaehler = (Array.isArray(b.zaehler) ? b.zaehler : []).map((z) => ({ k: z.k, n: z.n, art: z.art, start: Number(z.stand) || 0, max: z.max }));
        const adresse = d.bild ? bildAdresse(d.bild) : null;
        b.bild = adresse ? 'geteilt-' + b.id : '';
        if (adresse) bilder.set(b.bild, adresse);
        return {
            boegen: [b], eintraege: (Array.isArray(d.eintraege) ? d.eintraege : []).map((e) => ({ ...e, bogen_id: b.id })), verlauf: [],
            abenteuer: (Array.isArray(d.abenteuer) ? d.abenteuer : []).map((a) => ({ ...a, art: 'spieler', bogen_id: b.id })),
            sessions: Array.isArray(d.sessions) ? d.sessions : []
        };
    }

    // Gruppen-Link: die aktuellen Werte der Zähler werden zum Startwert, ein Verlauf fehlt
    function alsOffen(d) {
        const liste = (x) => (Array.isArray(x) ? x : []);
        return {
            boegen: liste(d && d.boegen).map((b) => ({ ...b, bild: b.bild ? 'ja' : '', notiz: '', zaehler: liste(b.zaehler).map((z) => ({ k: z.k, n: z.n, art: z.art, start: Number(z.stand) || 0, max: z.max })) })),
            eintraege: liste(d && d.eintraege), verlauf: [],
            abenteuer: liste(d && d.abenteuer).filter((a) => a.art === 'spieler'),
            sessions: liste(d && d.sessions)
        };
    }

    async function laden() {
        if (laedt) return;
        laedt = true;
        neuLaden.disabled = true;
        ladeStatus.textContent = daten ? 'Aktualisiere …' : 'Lade …';
        try {
            if (oeffentlich && !KENNUNG.test(offenKennung)) throw new Error('Dieser Link ist unvollständig. Bitte den ganzen Link öffnen.');
            setzeDaten(oeffentlich ? alsOffen(await apiOeffentlich(offenAdresse, 'offen')) : nurLesen ? await ladeGeteilt() : await api('dsa', 'liste'));
            ladeStatus.textContent = '';
        } catch (e) {
            if (nurLesen) daten = null;
            ladeStatus.textContent = nurLesen ? e.message : e.code === 'aktion'
                ? 'Das Skript „dsa“ kennt diese Aktion nicht. Bitte die neue Fassung von Code.gs einfügen und eine neue Version bereitstellen.'
                : 'Laden fehlgeschlagen: ' + e.message;
        } finally {
            laedt = false;
            neuLaden.disabled = false;
            zeigeAlles();
        }
    }

    container.append(...[
        el('div', { class: 'dsa-titelzeile' }, [
            el('h1', { class: 'bereich-titel titel-mit-emoji' }, [
                el('img', { class: 'dsa-w20', attrs: { src: 'icons/w20.svg', alt: '', width: '44', height: '44' } }),
                el('span', { text: 'Pen & Paper' })
            ]),
            nurLesen ? null : neuKnopf
        ]),
        nurLesen ? el('p', { class: 'leise dsa-geteilt-hinweis', text: oeffentlich ? 'Charakterbögen nur zum Ansehen. Abenteuer, Sessions und Bilder darf jede*r ergänzen.' : 'Geteilter Bogen, nur zum Ansehen.' }) : null,
        leiste,
        nameZeile,
        ladeStatus,
        oben,
        abschnitte,
        neuLaden,
        dialog,
        ...wuerfelKnopf()
    ].filter(Boolean));
    zeigeAlles();
    laden();
}
