// Reiter Tracking: ein Eintrag pro Tag, dazu eine Übersicht je Jahr als Tabelle mit farbigen Zellen.
// Eingabe: Die Felder kommen aus dem Blatt „Einstellungen“ des Tracking-Sheets
// und werden bei jedem Öffnen neu geladen, nie im Gerät gespeichert (sie verraten, was getrackt wird).

import { el, leeren, heute, kalenderBeiKlick, MONATE } from '../ui/dom.js';
import { api } from '../api.js';
import { lesen } from '../store.js';
import { zeigeGespeichert } from '../ui/overlay.js';
import { farbRegeln } from '../ui/farben.js';
import { zeichneFazit } from './tracking-fazit.js';
import { zeichneZyklus } from './tracking-zyklus.js';

function datumText(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    return m ? m[3] + '.' + m[2] + '.' + m[1] : iso;
}

// Breiten in der Übersicht in Pixeln (TAG_SPALTE wie .tracking-spalte-tag in css/components.css)
const TAG_SPALTE = 48, SPALTE = 26, SPALTE_MIT_NAME = 14;

const WOCHENTAGE = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];

// Die Felder bleiben nur im Arbeitsspeicher (nie im Gerät gespeichert) und gelten 10 Minuten.
// So öffnet sich das Formular sofort, wenn die App sie beim Start schon geholt hat.
let vorrat = null;
function felderHolen(neu = false) {
    if (!neu && vorrat && Date.now() - vorrat.zeit < 10 * 60 * 1000) return vorrat.anfrage;
    const anfrage = api('tracking', 'einstellungen');
    vorrat = { zeit: Date.now(), anfrage };
    anfrage.catch(() => { if (vorrat && vorrat.anfrage === anfrage) vorrat = null; });
    return anfrage;
}

// Beim Start der App aufgerufen: holt die Felder schon im Hintergrund, wenn Tracking eingerichtet ist.
export function vorladen() {
    if ((lesen('skripte', {}) || {}).tracking && lesen('passwort')) felderHolen().catch(() => {});
}

const istJa = (text) => /^(wahr|true|ja|x|1)$/i.test(String(text).trim());

// Wert einer Zelle in Worten: Haken als Ja/Nein, Auswahl mit ihrem Text, Zahlen mit Komma
function wertText(f, roh) {
    if (roh == null || roh === '') return 'nichts eingetragen';
    if (f.art === 'haken') return istJa(roh) ? 'Ja' : 'Nein';
    const option = f.optionen.find((o) => o.wert === String(roh).trim());
    if (option && option.text !== option.wert) return option.text + ' (' + option.wert + ')';
    return String(roh).replace('.', ',');
}
const alsZahl = (text) => String(text).trim().replace(',', '.');

// Baut ein Feld und gibt { box, lesen, zuruecksetzen } zurück.
function baueFeld(f, nr) {
    const id = 'tracking-feld-' + nr;

    if (f.art === 'haken') {
        const box = el('input', { attrs: { id, type: 'checkbox' } });
        const zurueck = () => { box.checked = istJa(f.vorgabe); };
        zurueck();
        return {
            box: el('label', { class: 'tracking-feld tracking-haken', attrs: { for: id } }, [box, el('span', { text: f.feld })]),
            lesen: () => (box.checked ? 1 : 0),
            zuruecksetzen: zurueck
        };
    }

    let eingabe;
    if (f.art === 'auswahl') {
        eingabe = el('select', { attrs: { id } }, f.optionen.map((o) => el('option', { text: o.text, attrs: { value: o.wert } })));
    } else {
        eingabe = el('input', {
            attrs: { id, type: 'number', inputmode: 'decimal', step: f.schritt ? String(f.schritt) : '1' }
        });
    }
    const zurueck = () => {
        const v = f.art === 'auswahl' ? String(f.vorgabe).trim() : alsZahl(f.vorgabe);
        if (f.art === 'auswahl') {
            eingabe.value = f.optionen.some((o) => o.wert === v) ? v : (f.optionen[0] ? f.optionen[0].wert : '');
        } else {
            eingabe.value = v;
        }
    };
    zurueck();
    return {
        box: el('div', { class: 'tracking-feld' }, [el('label', { text: f.feld, attrs: { for: id } }), eingabe]),
        lesen: () => eingabe.value,
        zuruecksetzen: zurueck
    };
}

export function render(container, ctx) {
    const status = el('p', { class: 'meldung', attrs: { role: 'status', 'aria-live': 'polite' } });
    const inhalt = el('div', { attrs: { id: 'tracking-eingabe' } }, [el('p', { class: 'leise', text: 'Lädt …' })]);
    const uebersicht = el('div', { attrs: { id: 'tracking-uebersicht', hidden: true } });
    let uebersichtGeladen = false;
    let zyklusOffen = false; // Bereich „Zyklus“ oben in der Übersicht
    let gewaehlt = null; // Auswahl in der Übersicht: Monat (0–11), '' = alle, 'fazit'; null = neuester Monat

    // Umschalter Eingabe / Übersicht (wie Rangliste / Vergleich bei Döner)
    const ansichtKnoepfe = [['Eingabe', inhalt], ['Übersicht', uebersicht]].map(([text, box], i) => {
        const b = el('button', {
            class: 'ansicht', text,
            attrs: { type: 'button', 'aria-pressed': i === 0 ? 'true' : 'false', 'aria-controls': box.id },
            on: {
                click: () => {
                    ansichtKnoepfe.forEach(([k, kb]) => {
                        const an = k === b;
                        k.setAttribute('aria-pressed', an ? 'true' : 'false');
                        kb.hidden = !an;
                    });
                    status.hidden = box !== inhalt;
                    if (box === uebersicht && !uebersichtGeladen) ladeTabelle();
                }
            }
        });
        return [b, box];
    });

    container.append(
        el('h1', { class: 'bereich-titel titel-mit-emoji' }, [
            el('span', { class: 'titel-emoji', text: '📊', attrs: { 'aria-hidden': 'true' } }),
            el('span', { text: 'Tracking Leben' })
        ]),
        el('div', { class: 'ansichten', attrs: { 'data-unterreiter': true } }, ansichtKnoepfe.map(([b]) => b)),
        inhalt, status, uebersicht
    );

    // --- Übersicht: ein Jahr als Tabelle, Zeile = Tag, Spalte = Feld, Farbe nach Regel aus „Einstellungen“ ---
    async function ladeTabelle(jahr) {
        uebersichtGeladen = true;
        leeren(uebersicht);
        uebersicht.append(el('p', { class: 'leise', text: 'Lädt …' }));
        try {
            const d = await api('tracking', 'tabelle', jahr ? { jahr } : {});
            zeigeTabelle(d);
        } catch (e) {
            uebersichtGeladen = false;
            leeren(uebersicht);
            uebersicht.append(
                el('p', { text: e.message }),
                el('button', { class: 'knopf knopf-zweit', text: 'Erneut versuchen', attrs: { type: 'button' }, on: { click: () => ladeTabelle(jahr) } })
            );
        }
    }

    function zeigeTabelle(d) {
        leeren(uebersicht);
        const felder = Array.isArray(d.felder) ? d.felder : [];
        const zeilen = Array.isArray(d.zeilen) ? d.zeilen : [];
        const jahre = Array.isArray(d.jahre) && d.jahre.length ? d.jahre : [d.jahr];

        const wahl = el('select', { attrs: { id: 'tracking-jahr' }, on: { change: () => ladeTabelle(Number(wahl.value)) } },
            jahre.map((j) => el('option', { text: String(j), attrs: { value: String(j) } })));
        wahl.value = String(d.jahr);
        const neu = el('button', { class: 'knopf knopf-zweit', text: 'Neu laden', attrs: { type: 'button' }, on: { click: () => ladeTabelle(Number(wahl.value)) } });
        const auswahlZeile = el('div', { class: 'formular tracking-jahr-zeile' }, [
            el('label', { text: 'Jahr', attrs: { for: 'tracking-jahr' } }), wahl
        ]);
        uebersicht.append(auswahlZeile);

        if (!felder.length) {
            uebersicht.append(el('p', { text: 'Im Blatt „Einstellungen“ stehen noch keine Felder.' }));
            return;
        }

        // Alle Tage des Jahres (im laufenden Jahr bis heute). Tage ohne Eintrag bleiben farblos.
        const jeTag = new Map();
        for (const z of zeilen) {
            if (!jeTag.has(z.datum)) jeTag.set(z.datum, []);
            jeTag.get(z.datum).push(z);
        }
        const bis = String(d.jahr) === heute().slice(0, 4) ? heute() : d.jahr + '-12-31';
        const monate = [];
        for (let t = new Date(d.jahr, 0, 1, 12); ; t.setDate(t.getDate() + 1)) {
            const iso = t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0');
            if (t.getFullYear() !== d.jahr || iso > bis) break;
            if (!monate[t.getMonth()]) monate[t.getMonth()] = [];
            for (const z of jeTag.get(iso) || [{ datum: iso, werte: [] }]) monate[t.getMonth()].push({ ...z, tag: t.getDay() });
        }

        const regeln = felder.map((f) => farbRegeln(f.farben, f.optionen));
        // Tipp auf eine Zelle: unten eine Karte mit dem Feld und darunter der ganzen Reihe, also allen Werten des Tages
        // (Wunsch der Person, 27.12.2026). Sie bleibt offen, damit man gleich den nächsten Tag antippen kann.
        // Mit der Tastatur: Pfeiltasten in der Tabelle.
        const angaben = new WeakMap();
        const offene = []; // Zellen, die noch nachzutragen sind
        let aktiv = null;
        const wertTag = el('p', { class: 'leise klein' });
        const wertZeile = el('p', { class: 'tracking-wert-text' });
        const wertFehler = el('p', { class: 'klein' });
        const wertReihe = el('ul', { class: 'tracking-wert-reihe' });
        // Felder mit der Rolle „nachtragen“ (1 = offen, 2 = erledigt) lassen sich hier auf erledigt setzen
        const wertKnopf = el('button', { class: 'knopf knopf-bereich', attrs: { type: 'button' }, on: { click: nachtragen } });
        const istOffen = (f, roh) => f.rolle === 'nachtragen' && Number(roh) === 1;
        const offenesFeld = (werte) => felder.find((f, i) => istOffen(f, werte[i]));
        async function nachtragen() {
            const a = angaben.get(aktiv);
            wertKnopf.disabled = true;
            wertFehler.textContent = 'Speichere …';
            try {
                await api('tracking', 'nachtragen', { datum: a.datum, feld: offenesFeld(a.werte).feld });
                zeigeGespeichert('Gespeichert', 'für ' + datumText(a.datum));
                ladeTabelle(d.jahr);
            } catch (e) {
                wertFehler.textContent = 'Nicht gespeichert: ' + e.message;
                wertKnopf.disabled = false;
            }
        }
        const wertKarte = el('div', { class: 'tracking-wert', attrs: { hidden: true } }, [
            el('div', { class: 'tracking-wert-kopf' }, [
                el('div', { attrs: { role: 'status', 'aria-live': 'polite' } }, [wertTag, wertZeile, wertFehler]),
                el('button', { class: 'tracking-wert-zu', text: '×', attrs: { type: 'button', 'aria-label': 'Schließen' }, on: { click: () => zeigeWert(null) } })
            ]),
            wertReihe,
            wertKnopf
        ]);
        function zeigeWert(zelle) {
            if (aktiv) {
                aktiv.classList.remove('ist-aktiv');
                aktiv.parentNode.classList.remove('ist-aktiv');
            }
            aktiv = zelle;
            wertKarte.hidden = !zelle;
            uebersicht.style.paddingBottom = '';
            if (!zelle) return;
            const a = angaben.get(zelle);
            zelle.classList.add('ist-aktiv');
            zelle.parentNode.classList.add('ist-aktiv');
            wertTag.textContent = WOCHENTAGE[a.tag] + ', ' + datumText(a.datum);
            wertZeile.textContent = a.f.feld + ': ' + wertText(a.f, a.roh);
            wertFehler.textContent = '';
            // Felder ohne Eintrag fehlen in der Reihe
            leeren(wertReihe);
            felder.forEach((f, i) => {
                const roh = a.werte[i];
                if (roh == null || roh === '') return;
                const farbe = regeln[i](roh);
                // Ohne Farbe steht ein Strich statt eines leeren Kreises
                const punkt = el('span', {
                    class: 'tracking-wert-punkt' + (!farbe ? ' ist-leer' : farbe.klasse ? ' zelle-' + farbe.klasse : ''),
                    text: farbe ? '' : '–', attrs: { 'aria-hidden': 'true' }
                });
                if (farbe && farbe.farbe) punkt.style.backgroundColor = farbe.farbe;
                wertReihe.append(el('li', { class: f === a.f ? 'ist-aktiv' : '' }, [
                    punkt, el('span', { text: f.feld }), el('strong', { text: wertText(f, roh).replace(/ \(-?\d+\)$/, '') })
                ]));
            });
            wertReihe.scrollTop = 0;
            const offen = offenesFeld(a.werte);
            wertKnopf.hidden = !offen;
            wertKnopf.disabled = false;
            if (offen) wertKnopf.textContent = offen.feld + ': ' + (offen.optionen.find((o) => o.wert === '2') || { text: 'Erledigt' }).text;
            // Platz unter der Tabelle, und die Reihe nicht hinter der Karte verstecken
            const karte = wertKarte.getBoundingClientRect();
            uebersicht.style.paddingBottom = Math.round(karte.height + 40) + 'px';
            const zuTief = zelle.getBoundingClientRect().bottom + 8 - karte.top;
            if (zuTief > 0) window.scrollBy(0, zuTief);
        }
        function tippen(ev) {
            const zelle = ev.target.closest('td');
            if (zelle && angaben.has(zelle)) zeigeWert(zelle === aktiv ? null : zelle);
        }
        function tasten(ev) {
            if (ev.key === 'Escape') { zeigeWert(null); return; }
            const schritt = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[ev.key];
            if (!schritt) return;
            const reihen = ev.currentTarget.querySelectorAll('tbody tr');
            const td = ev.target.closest('td');
            const ziel = td
                ? reihen[td.parentNode.sectionRowIndex + schritt[0]]?.cells[td.cellIndex + schritt[1]]
                : reihen[0]?.cells[1];
            ev.preventDefault();
            if (!ziel || !angaben.has(ziel)) return;
            ziel.focus();
            zeigeWert(ziel);
        }

        // Gruppen, die nebeneinander stehen: Sind die Spalten zu schmal für die Feldnamen, steht oben nur die Gruppe
        const gruppen = [];
        felder.forEach((f) => {
            const letzte = gruppen[gruppen.length - 1];
            if (letzte && letzte.name === f.gruppe) letzte.anzahl++;
            else gruppen.push({ name: f.gruppe, anzahl: 1 });
        });
        const gruppenEnde = felder.map((f, i) => i === felder.length - 1 || felder[i + 1].gruppe !== f.gruppe);
        const spaltenkopf = (name, klasse, breit) => el('th', { class: 'tracking-tab-feld' + klasse, attrs: { scope: breit ? 'colgroup' : 'col', colspan: String(breit || 1) } }, [el('span', { text: name })]);
        const tagKopf = () => el('th', { class: 'tracking-tab-datum', text: 'Tag', attrs: { scope: 'col' } });
        const kopf = () => [
            el('tr', { class: 'tracking-kopf-felder' }, [tagKopf(), ...felder.map((f, i) => spaltenkopf(f.feld, gruppenEnde[i] ? ' ist-ende' : ''))]),
            el('tr', { class: 'tracking-kopf-gruppen' }, [tagKopf(), ...gruppen.map((g) => spaltenkopf(g.name.replace(/ \(.*\)$/, ''), ' ist-ende', g.anzahl))])
        ];
        // Zahlen werden nicht gezeigt, nur Farben. Den Wert zeigt ein Tipp auf die Zelle, dazu der Titel beim Drüberfahren.
        const zeile = (z) => el('tr', {}, [
            el('th', { class: 'tracking-tab-datum', text: z.datum.slice(8) + '. ' + WOCHENTAGE[z.tag], attrs: { scope: 'row' } }),
            ...felder.map((f, i) => {
                const roh = Array.isArray(z.werte) && z.werte[i] != null ? z.werte[i] : null;
                const farbe = regeln[i](roh);
                const zelle = el('td', {
                    class: (farbe && farbe.klasse ? 'zelle-' + farbe.klasse : '') + (gruppenEnde[i] ? ' ist-ende' : ''),
                    attrs: { title: f.feld + ': ' + wertText(f, roh), tabindex: '-1' }
                }, [el('span', { class: 'unsichtbar', text: wertText(f, roh) })]);
                angaben.set(zelle, { datum: z.datum, tag: z.tag, f, roh, werte: z.werte || [] });
                if (istOffen(f, roh)) offene.push({ f, datum: z.datum, zelle });
                if (farbe && farbe.farbe) zelle.style.backgroundColor = farbe.farbe;
                return zelle;
            })
        ]);

        // Je Monat eine eigene Tabelle untereinander; der Filter zeigt nur einen Monat
        const abschnitte = [];
        monate.forEach((tage, m) => {
            if (!tage) return;
            abschnitte.push([m, el('section', { class: 'tracking-monat' }, [
                el('h2', { class: 'tracking-monat-titel', text: MONATE[m] + ' ' + d.jahr }),
                el('div', { class: 'tracking-tabelle-box', attrs: { tabindex: '0', role: 'region', 'aria-label': MONATE[m] + ' ' + d.jahr }, on: { click: tippen, keydown: tasten } }, [
                    el('table', { class: 'tracking-tabelle' }, [
                        el('colgroup', {}, [el('col', { class: 'tracking-spalte-tag' }), ...felder.map(() => el('col'))]),
                        el('thead', {}, kopf()), el('tbody', {}, tage.map(zeile))
                    ])
                ])
            ])]);
        });
        if (!abschnitte.length) {
            uebersicht.append(el('p', { text: 'Keine Tage in ' + d.jahr + '.' }));
            return;
        }

        // Auswahl: Fazit, alle Monate oder ein Monat. Beim Öffnen der neueste Monat (im laufenden Jahr der aktuelle).
        // Beim Wechsel des Jahres und bei „Neu laden“ bleibt die Auswahl, wenn es sie dort gibt.
        const neuester = abschnitte[abschnitte.length - 1][0];
        if (gewaehlt === null || (typeof gewaehlt === 'number' && !abschnitte.some(([m]) => m === gewaehlt))) gewaehlt = neuester;
        const laufend = String(d.jahr) === heute().slice(0, 4);
        const fazit = zeichneFazit({ jahr: d.jahr, felder, zeilen }, laufend);
        // Zyklus nur, wenn ein Feld diese Rolle hat. Er steht im laufenden Jahr oben zum Aufklappen und immer im Fazit.
        // Er braucht auch das Jahr davor und lädt darum erst, wenn er zu sehen ist.
        const mitZyklus = felder.some((f) => f.rolle === 'zyklus');
        const zyklusInhalt = el('div');
        const zyklusOben = el('details', { class: 'karte finanz-aufklapp', attrs: { id: 'tracking-zyklus' } }, [el('summary', { text: 'Zyklus' })]);
        const zyklusFazit = el('div', { class: 'karte' }, [el('h3', { text: 'Zyklus' })]);
        zyklusOben.open = zyklusOffen;
        zyklusOben.addEventListener('toggle', () => {
            zyklusOffen = zyklusOben.open;
            if (zyklusOffen) ladeZyklus();
        });
        if (mitZyklus) fazit.append(zyklusFazit);
        let zyklusGeladen = false;
        async function ladeZyklus() {
            if (zyklusGeladen || !mitZyklus) return;
            zyklusGeladen = true;
            const zeige = (kind) => { leeren(zyklusInhalt); zyklusInhalt.append(kind); };
            zeige(el('p', { class: 'leise', text: 'Lädt Zyklus …' }));
            try {
                const vorjahr = jahre.includes(d.jahr - 1) ? await api('tracking', 'tabelle', { jahr: d.jahr - 1 }) : null;
                zeige(zeichneZyklus({ felder, zeilen }, vorjahr, laufend ? heute() : null));
            } catch (e) {
                zyklusGeladen = false;
                zeige(el('p', { class: 'leise', text: 'Zyklus nicht geladen: ' + e.message }));
            }
        }
        const hinweis = el('p', { class: 'leise klein', text: zeilen.length + ' Einträge im Jahr. Tippe auf einen Tag, um alle Werte zu sehen.' });
        const anwenden = () => {
            zeigeWert(null);
            fazit.hidden = gewaehlt !== 'fazit';
            zyklusOben.hidden = !mitZyklus || !laufend || !fazit.hidden;
            (fazit.hidden ? zyklusOben : zyklusFazit).append(zyklusInhalt);
            if (!fazit.hidden || (zyklusOffen && !zyklusOben.hidden)) ladeZyklus();
            hinweis.hidden = gewaehlt === 'fazit';
            abschnitte.forEach(([m, a]) => { a.hidden = gewaehlt !== '' && gewaehlt !== m; });
        };
        const filter = el('select', {
            attrs: { id: 'tracking-monat' },
            on: {
                change: () => {
                    gewaehlt = /^\d+$/.test(filter.value) ? Number(filter.value) : filter.value;
                    anwenden();
                }
            }
        }, [
            el('option', { text: 'Fazit ' + d.jahr, attrs: { value: 'fazit' } }),
            el('option', { text: 'Alle Monate', attrs: { value: '' } }),
            ...abschnitte.map(([m]) => el('option', { text: MONATE[m], attrs: { value: String(m) } }))
        ]);
        filter.value = String(gewaehlt);
        auswahlZeile.append(el('label', { text: 'Monat', attrs: { for: 'tracking-monat' } }), filter, neu);
        // Offene Tage aus dem ganzen Jahr, damit keiner in einem früheren Monat vergessen wird
        const offenZeile = offene.length ? el('div', { class: 'tracking-offen' }, [
            el('span', { text: 'Noch offen:' }),
            ...offene.map((o) => el('button', {
                class: 'knopf knopf-zweit', text: o.datum.slice(8) + '.' + o.datum.slice(5, 7) + '.', attrs: { type: 'button', 'aria-label': o.f.feld + ' vom ' + datumText(o.datum) },
                on: {
                    click: () => {
                        gewaehlt = Number(o.datum.slice(5, 7)) - 1;
                        filter.value = String(gewaehlt);
                        anwenden();
                        zeigeWert(o.zelle);
                        o.zelle.scrollIntoView({ block: 'center', inline: 'center' });
                    }
                }
            }))
        ]) : null;
        uebersicht.append(zyklusOben, ...(offenZeile ? [offenZeile] : []), hinweis, fazit, ...abschnitte.map(([, a]) => a), wertKarte);
        anwenden();

        // Alle Spalten passen auf den Bildschirm: höchstens SPALTE breit, sonst so schmal wie nötig
        const tabellen = abschnitte.map(([, a]) => a.querySelector('table'));
        tabellen.forEach((t) => { t.parentNode.style.maxWidth = TAG_SPALTE + felder.length * SPALTE + 2 + 'px'; });
        const passeAn = () => {
            if (!tabellen[0].isConnected) { window.removeEventListener('resize', passeAn); return; }
            const schmal = (uebersicht.clientWidth - TAG_SPALTE) / felder.length < SPALTE_MIT_NAME;
            tabellen.forEach((t) => t.classList.toggle('ist-schmal', schmal));
        };
        window.addEventListener('resize', passeAn);
        passeAn();
    }

    async function laden() {
        try {
            const d = await felderHolen();
            zeigeFormular(Array.isArray(d.felder) ? d.felder : [], Array.isArray(d.fehlend) ? d.fehlend : []);
        } catch (e) {
            leeren(inhalt);
            inhalt.append(
                el('p', { text: e.message }),
                el('button', { class: 'knopf knopf-zweit', text: 'Erneut versuchen', attrs: { type: 'button' }, on: { click: laden } })
            );
        }
    }

    function zeigeFormular(felder, fehlend) {
        leeren(inhalt);
        if (!felder.length) {
            inhalt.append(el('div', { class: 'karte' }, [
                el('p', { text: 'Im Blatt „Einstellungen“ des Tracking-Sheets stehen noch keine Felder.' })
            ]));
            return;
        }

        // Datum: heute, nach Mitternacht wieder heute, solange es nicht von Hand geändert wurde
        let datumManuell = false;
        const datum = kalenderBeiKlick(el('input', {
            attrs: { id: 'tracking-datum', type: 'date', value: heute(), required: true, autocomplete: 'off' },
            on: { change: () => { datumManuell = true; felderZeigen(); } }
        }));
        const wiederDa = () => {
            if (!datum.isConnected) { document.removeEventListener('visibilitychange', wiederDa); return; }
            if (!document.hidden && !datumManuell) { datum.value = heute(); felderZeigen(); }
        };
        document.addEventListener('visibilitychange', wiederDa);

        // Felder nach Gruppe, in der Reihenfolge des Blatts. Es erscheinen nur die Felder, die am gewählten Tag gelten
        // (Spalten „ab“ und „bis“). Beim Wechsel des Datums bleiben schon eingetragene Werte stehen.
        const alle = felder.map((f, i) => ({ f, ...baueFeld(f, i) }));
        const felderBox = el('div');
        let gebaut = [];
        function felderZeigen() {
            const tag = datum.value;
            const neu = alle.filter(({ f }) => !tag || ((!f.ab || tag >= f.ab) && (!f.bis || tag <= f.bis)));
            if (neu.length && neu.length === gebaut.length && neu.every((g, i) => g === gebaut[i])) return;
            gebaut = neu;
            const gruppen = new Map();
            for (const g of gebaut) {
                const name = g.f.gruppe || 'Weiteres';
                if (!gruppen.has(name)) gruppen.set(name, []);
                gruppen.get(name).push(g.box);
            }
            leeren(felderBox);
            if (!gebaut.length) felderBox.append(el('p', { text: 'Für diesen Tag gelten keine Felder (Blatt „Einstellungen“, Spalten „ab“ und „bis“).' }));
            felderBox.append(...[...gruppen].map(([name, boxen]) => el('fieldset', { class: 'karte tracking-gruppe' }, [
                el('legend', { text: name }),
                el('div', { class: 'tracking-raster' }, boxen)
            ])));
        }
        felderZeigen();

        const knopf = el('button', { class: 'knopf knopf-bereich', text: 'Speichern', attrs: { type: 'submit' } });
        let sendet = false;

        async function speichern(ev) {
            ev.preventDefault();
            if (sendet) return;
            if (!/^\d{4}-\d{2}-\d{2}$/.test(datum.value)) {
                status.textContent = 'Bitte ein Datum wählen.';
                datum.focus();
                return;
            }
            const values = {};
            for (const g of gebaut) values[g.f.feld] = g.lesen();

            sendet = true;
            knopf.disabled = true;
            status.textContent = 'Speichere …';
            try {
                const d = await api('tracking', 'eintragen', { datum: datum.value, values });
                status.textContent = '';
                zeigeGespeichert(d.ersetzt ? 'Ersetzt' : 'Gespeichert', 'für ' + datumText(d.datum || datum.value));
                uebersichtGeladen = false; // Übersicht beim nächsten Öffnen neu laden
                alle.forEach((g) => g.zuruecksetzen());
                datumManuell = false;
                datum.value = heute();
                felderZeigen();
            } catch (e) {
                status.textContent = 'Nicht gespeichert: ' + e.message;
            } finally {
                sendet = false;
                knopf.disabled = false;
            }
        }

        const formular = el('form', { class: 'formular tracking-formular', attrs: { novalidate: true }, on: { submit: speichern } }, [
            el('label', { text: 'Datum', attrs: { for: 'tracking-datum' } }),
            datum,
            felderBox,
            knopf
        ]);
        inhalt.append(formular);

        if (fehlend.length) {
            inhalt.append(el('p', { class: 'leise', text: 'Hinweis: Diese Felder aus „Einstellungen“ fehlen in der Kopfzeile des Sheets und werden nicht gezeigt: ' + fehlend.join(', ') }));
        }
    }

    laden();
}
