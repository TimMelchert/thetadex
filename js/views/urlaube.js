// Reiter Urlaube (Etappe 22, docs/STAND.md 4 „Urlaube“). Unterreiter „Länder“: alle Kontinente und Flaggen der Länder,
// in denen die Person schon war. Ein Tipp auf eine Flagge zeigt, wann und wo das war,
// ein Tipp auf einen Kontinent seine Karte mit den besuchten Ländern in Grün.
// Daten aus dem Skript „leben“ (Sheet „Leben“, Blatt „reisen“), nur die Person. Nur im Arbeitsspeicher, nichts im Gerät.
// Weitere Unterreiter kommen in die Liste TEILE.

import { el, leeren, heute, MONATE, vergleiche } from '../ui/dom.js';
import { api } from '../api.js';
import { zeigeGespeichert } from '../ui/overlay.js';
import { auswahlFeld } from '../ui/auswahl.js';
import { amrumTeil } from './amrum.js';
import { KONTINENTE, LAENDER, landKuerzel } from '../ui/laender.js';

// SVG-Element bauen (el() aus dom.js kann nur HTML)
function svg(tag, attrs, kinder = []) {
    const k = document.createElementNS('http://www.w3.org/2000/svg', tag);
    Object.entries(attrs).forEach(([n, w]) => k.setAttribute(n, w));
    k.append(...kinder);
    return k;
}

const MAX_ORT = 200;
const TEILE = [{ id: 'laender', titel: 'Länder' }, { id: 'amrum', titel: 'Amrum' }];
let teil = 'laender'; // zuletzt offener Unterreiter, nur im Arbeitsspeicher

// Karten der Kontinente (icons/karten/<id>.json), je Karte nur einmal geladen: { breite, hoehe, laender: { DE: { d, p } } }.
// d = Umriss, p = Mitte eines sehr kleinen Landes (bekommt einen grünen Punkt, sonst sähe man es nicht).
const karten = new Map();
// Stadt- und Zwergstaaten: Ist einer noch nicht besucht, zeigt die Karte ihn als leeren Kreis (Wunsch der Person, 28.12.2026)
const KLEINE_STAATEN = ['AD', 'LI', 'MT', 'MC', 'SM', 'VA', 'SG'];
const GB_TEILE = ['GB-ENG', 'GB-SCT', 'GB-WLS', 'GB-NIR'];

// Zuletzt geladene Reisen, nur im Arbeitsspeicher. Beim Öffnen sofort zeigen, dann frisch laden.
let reisen = null;

const anzahl = (n, eins, viele) => n + ' ' + (n === 1 ? eins : viele);

// Zeitangabe aus dem Formular: „2019“, „7/2019“, „Juli 2019“ oder „14.7.2019“ → JJJJ, JJJJ-MM oder JJJJ-MM-TT.
// Leer bleibt leer, Unlesbares liefert null.
function zeitLesen(text) {
    const t = text.trim();
    if (!t) return '';
    const zwei = (z) => String(z).padStart(2, '0');
    let tag = null, monat = null, jahr = null, m;
    if ((m = /^(\d{4})$/.exec(t))) jahr = m[1];
    else if ((m = /^(\d{1,2})\s*[./-]\s*(\d{4})$/.exec(t))) [, monat, jahr] = m;
    else if ((m = /^(\d{1,2})\s*\.\s*(\d{1,2})\s*\.\s*(\d{4})$/.exec(t))) [, tag, monat, jahr] = m;
    else if ((m = /^([a-zä]{3,})\.?\s+(\d{4})$/i.exec(t))) {
        monat = MONATE.findIndex((x) => x.toLowerCase().startsWith(m[1].toLowerCase())) + 1;
        jahr = m[2];
    } else return null;
    if (jahr < 1900 || jahr > 2099 || (monat !== null && (monat < 1 || monat > 12))) return null;
    if (tag !== null && (tag < 1 || tag > new Date(jahr, monat, 0).getDate())) return null;
    return jahr + (monat === null ? '' : '-' + zwei(monat)) + (tag === null ? '' : '-' + zwei(tag));
}

// JJJJ-MM-TT → „14.07.2019“, JJJJ-MM → „Juli 2019“, JJJJ → „2019“
function zeitText(z) {
    const [jahr, monat, tag] = z.split('-');
    if (tag) return tag + '.' + monat + '.' + jahr;
    return monat ? MONATE[Number(monat) - 1] + ' ' + jahr : jahr;
}

function reiseZeit(r) {
    if (!r.von) return 'Zeit unbekannt';
    return r.bis && r.bis !== r.von ? zeitText(r.von) + ' bis ' + zeitText(r.bis) : zeitText(r.von);
}

const flagge = (kuerzel) => el('img', { attrs: { src: 'icons/flaggen/' + kuerzel + '.svg', alt: '', width: 96, height: 64 } });
// Neueste Reise zuerst, ohne Zeit ans Ende
const reisenIn = (kuerzel) => reisen.filter((r) => r.land === kuerzel).sort((a, b) => b.von.localeCompare(a.von));

export function render(container, ctx) {
    const dialog = el('dialog', { class: 'besitz-dialog', attrs: { 'aria-labelledby': 'urlaub-dialog-titel' } });
    let sendet = false; // gegen doppeltes Senden durch mehrfaches Tippen

    function oeffneDialog(titel, inhalt) {
        leeren(dialog);
        dialog.classList.remove('urlaub-karte-dialog');
        dialog.append(el('div', { class: 'besitz-dialog-inhalt' }, [
            el('div', { class: 'form-kopf' }, [
                el('h2', { text: titel, attrs: { id: 'urlaub-dialog-titel' } }),
                el('button', { class: 'form-zu', text: '×', attrs: { type: 'button', 'aria-label': 'Schließen' }, on: { click: () => dialog.close() } })
            ]),
            ...inhalt
        ]));
        if (!dialog.open) dialog.showModal();
        dialog.scrollTop = 0;
    }

    // Führt eine Anfrage aus: sperrt die Knöpfe, zeigt Fehler in status. Liefert die Antwort oder null.
    async function senden(status, knoepfe, action, werte) {
        if (sendet) return null;
        sendet = true;
        knoepfe.forEach((k) => { k.disabled = true; });
        status.textContent = 'Sende …';
        try {
            const antwort = await api('leben', action, werte);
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

    // --- Tipp auf eine Flagge: wann und wo ---
    function zeigeLand(kuerzel) {
        const land = LAENDER.get(kuerzel);
        const liste = reisenIn(kuerzel);
        oeffneDialog(land.name, [
            el('div', { class: 'urlaub-land' }, [
                flagge(kuerzel),
                el('span', { class: 'leise', text: KONTINENTE.find((k) => k.id === land.kontinent).name + ' · ' + anzahl(liste.length, 'Reise', 'Reisen') })
            ]),
            el('ul', { class: 'urlaub-reisen' }, liste.map((r) => el('li', {}, [
                el('div', { class: 'urlaub-reise' }, [
                    el('strong', { text: reiseZeit(r) }),
                    el('span', { class: r.ort ? '' : 'leise', text: r.ort || 'Kein Ort eingetragen' })
                ]),
                el('button', { class: 'knopf knopf-zweit', text: 'Ändern', attrs: { type: 'button', 'aria-label': 'Ändern: ' + reiseZeit(r) }, on: { click: () => zeigeForm(r) } })
            ]))),
            el('div', { class: 'besitz-form-knoepfe' }, [
                el('button', { class: 'knopf knopf-bereich', text: '+ Weitere Reise', attrs: { type: 'button' }, on: { click: () => zeigeForm(null, kuerzel) } })
            ])
        ]);
    }

    // --- Tipp auf den Umriss eines Kontinents: Karte mit allen Ländern, besuchte grün (Wunsch der Person, 28.12.2026) ---
    async function zeigeKarte(k, laender) {
        const box = el('div', { class: 'urlaub-karte' }, [el('p', { class: 'meldung', text: 'Lädt Karte …', attrs: { role: 'status' } })]);
        oeffneDialog(k.name, [box]);
        dialog.classList.add('urlaub-karte-dialog');
        let karte = karten.get(k.id);
        try {
            if (!karte) {
                const antwort = await fetch('icons/karten/' + k.id + '.json');
                if (!antwort.ok) throw new Error('Status ' + antwort.status);
                karte = await antwort.json();
                karten.set(k.id, karte);
            }
        } catch (e) {
            box.replaceChildren(el('p', { class: 'meldung', text: 'Karte nicht geladen. Bitte Internet prüfen und nochmal öffnen.' }));
            return;
        }
        const alle = new Set(reisen.map((r) => r.land));
        // Das Vereinigte Königreich steht auf der Karte als seine vier Teile
        if (alle.has('GB')) GB_TEILE.forEach((t) => alle.add(t));
        const eintraege = Object.entries(karte.laender);
        const namen = laender.map((l) => LAENDER.get(l).name);
        const ohneKarte = laender.filter((l) => l !== 'GB' && !karte.laender[l]).map((l) => LAENDER.get(l).name);
        const bild = svg('svg', { viewBox: '0 0 ' + karte.breite + ' ' + karte.hoehe, role: 'img', 'aria-label': 'Karte ' + k.name + '. Besucht: ' + namen.join(', ') }, [
            ...eintraege.map(([l, land]) => svg('path', { d: land.d, class: alle.has(l) ? 'ist-besucht' : '' })),
            ...eintraege.filter(([l, land]) => land.p && (alle.has(l) || KLEINE_STAATEN.includes(l)))
                .map(([l, land]) => svg('circle', { cx: land.p[0], cy: land.p[1], r: 6, class: alle.has(l) ? 'ist-besucht' : 'ist-leer' }))
        ]);
        box.replaceChildren(
            bild,
            el('p', { class: 'leise', text: anzahl(laender.length, 'besuchtes Land', 'besuchte Länder') + ' in Grün' })
        );
        const fehlen = KLEINE_STAATEN.filter((l) => karte.laender[l] && !alle.has(l)).map((l) => LAENDER.get(l).name).sort(vergleiche);
        if (fehlen.length) box.append(el('p', { class: 'leise', text: 'Leere Kreise, hier warst du noch nicht: ' + fehlen.join(', ') }));
        if (ohneKarte.length) box.append(el('p', { class: 'leise', text: 'Nicht auf der Karte: ' + ohneKarte.join(', ') }));
    }

    // --- Formular: neu oder ändern. kuerzel = vorgewähltes Land ---
    function zeigeForm(r, kuerzel = '') {
        const status = el('p', { class: 'meldung', attrs: { role: 'status', 'aria-live': 'polite' } });
        const land = auswahlFeld({ id: 'urlaub-f-land', maxlength: 60, placeholder: 'Tippen und auswählen', eintraege: [...LAENDER.values()].map((l) => l.name) });
        const vorher = LAENDER.get(r ? r.land : kuerzel);
        land.feld.value = vorher ? vorher.name : '';
        const textFeld = (id, wert, attrs) => el('input', { attrs: { id, type: 'text', autocomplete: 'off', value: wert, ...attrs } });
        const ort = textFeld('urlaub-f-ort', r ? r.ort : '', { maxlength: MAX_ORT, placeholder: 'ein oder mehrere Orte' });
        const von = textFeld('urlaub-f-von', r && r.von ? zeitText(r.von) : '', { maxlength: 20, 'aria-describedby': 'urlaub-f-hilfe' });
        const bis = textFeld('urlaub-f-bis', r && r.bis ? zeitText(r.bis) : '', { maxlength: 20, placeholder: 'freiwillig', 'aria-describedby': 'urlaub-f-hilfe' });

        const speichern = el('button', { class: 'knopf knopf-bereich', text: 'Speichern', attrs: { type: 'submit' } });
        const loeschen = r ? el('button', { class: 'knopf knopf-zweit', text: 'Löschen', attrs: { type: 'button' }, on: { click: () => entfernen() } }) : null;
        const abbrechen = el('button', { class: 'knopf knopf-zweit', text: 'Abbrechen', attrs: { type: 'button' }, on: { click: () => dialog.close() } });
        const knoepfe = [speichern, loeschen, abbrechen].filter(Boolean);
        const fehler = (text, feld) => { status.textContent = text; feld.focus(); };

        async function absenden(ev) {
            ev.preventDefault();
            const k = landKuerzel(land.feld.value);
            if (!k) return fehler('Bitte ein Land aus der Liste wählen.', land.feld);
            const v = zeitLesen(von.value);
            const b = zeitLesen(bis.value);
            const hilfe = ' bitte als 2019, 07/2019 oder 14.07.2019 eingeben.';
            if (v === null) return fehler('„Von“' + hilfe, von);
            if (b === null) return fehler('„Bis“' + hilfe, bis);
            if (b && !v) return fehler('Bitte auch „Von“ angeben.', von);
            if (v > heute().slice(0, v.length)) return fehler('Die Reise darf nicht in der Zukunft liegen.', von);
            const gleich = Math.min(v.length, b.length);
            if (b && b.slice(0, gleich) < v.slice(0, gleich)) return fehler('„Bis“ liegt vor „Von“.', bis);
            const werte = { land: k, ort: ort.value.trim(), von: v, bis: b };
            if (r) { werte.id = r.id; werte.geaendert_am = r.geaendert_am; }
            const antwort = await senden(status, knoepfe, 'reise_speichern', werte);
            if (!antwort || !antwort.reise) return;
            const i = reisen.findIndex((x) => x.id === antwort.reise.id);
            if (i >= 0) reisen[i] = antwort.reise; else reisen.push(antwort.reise);
            dialog.close();
            zeigeGespeichert(r ? 'Geändert' : 'Gespeichert', LAENDER.get(k).name);
            zeigeLaender();
        }

        // Löschen ist weich: Im Sheet steht dann geloescht = TRUE.
        async function entfernen() {
            if (!confirm('Diese Reise löschen (' + vorher.name + ', ' + reiseZeit(r) + ')?')) return;
            const antwort = await senden(status, knoepfe, 'reise_loeschen', { id: r.id, geaendert_am: r.geaendert_am });
            if (!antwort) return;
            reisen = reisen.filter((x) => x.id !== r.id);
            dialog.close();
            zeigeGespeichert('Gelöscht', vorher.name);
            zeigeLaender();
        }

        oeffneDialog(r ? 'Reise ändern' : 'Neue Reise', [
            el('form', { class: 'formular', attrs: { novalidate: true }, on: { submit: absenden, input: () => { if (!sendet) status.textContent = ''; } } }, [
                el('label', { text: 'Land', attrs: { for: 'urlaub-f-land' } }), land.box,
                el('label', { text: 'Wo', attrs: { for: 'urlaub-f-ort' } }), ort,
                el('label', { text: 'Von', attrs: { for: 'urlaub-f-von' } }), von,
                el('label', { text: 'Bis', attrs: { for: 'urlaub-f-bis' } }), bis,
                el('p', { class: 'leise', text: 'So genau, wie du es weißt: 2019, 07/2019 oder 14.07.2019. Leer = Zeit unbekannt.', attrs: { id: 'urlaub-f-hilfe' } }),
                el('div', { class: 'besitz-form-knoepfe' }, knoepfe),
                status
            ])
        ]);
        (vorher ? ort : land.feld).focus();
    }

    // --- Unterreiter Länder: je Kontinent der Umriss und die Flaggen A–Z ---
    const laenderBox = el('div');

    function zeigeLaender() {
        leeren(laenderBox);
        if (!reisen) return;
        const besucht = [...new Set(reisen.map((r) => r.land))].filter((k) => LAENDER.has(k));
        if (!besucht.length) {
            laenderBox.append(el('p', { class: 'leise', text: 'Noch keine Reisen. Tippe auf „+ Neue Reise“.' }));
        } else {
            const gruppen = KONTINENTE.map((k) => ({ k, laender: besucht.filter((l) => LAENDER.get(l).kontinent === k.id) })).filter((g) => g.laender.length);
            laenderBox.append(el('p', { class: 'urlaub-summe', text: anzahl(besucht.length, 'Land', 'Länder') + ' auf ' + anzahl(gruppen.length, 'Kontinent', 'Kontinenten') }));
            gruppen.forEach(({ k, laender }) => {
                laender.sort((a, b) => vergleiche(LAENDER.get(a).name, LAENDER.get(b).name));
                laenderBox.append(el('section', { class: 'urlaub-kontinent', attrs: { 'data-kontinent': k.id } }, [
                    el('h2', { class: 'besitz-ort' }, [
                        el('button', { class: 'urlaub-kontinent-name', attrs: { type: 'button', 'aria-label': k.name + ', Karte öffnen' }, on: { click: () => zeigeKarte(k, laender) } }, [
                            el('span', { class: 'urlaub-umriss', attrs: { 'aria-hidden': 'true' } }),
                            el('span', { text: k.name })
                        ]),
                        el('span', { class: 'besitz-zahl', text: anzahl(laender.length, 'Land', 'Länder') })
                    ]),
                    el('ul', { class: 'urlaub-flaggen' }, laender.map((l) => el('li', {}, [
                        el('button', { class: 'urlaub-flagge', attrs: { type: 'button' }, on: { click: () => zeigeLand(l) } }, [
                            flagge(l), el('span', { text: LAENDER.get(l).name })
                        ])
                    ])))
                ]));
            });
        }
        // Von Hand im Sheet eingetragene Kürzel, die die Liste nicht kennt, nicht stillschweigend weglassen
        const fremd = [...new Set(reisen.map((r) => r.land))].filter((k) => !LAENDER.has(k));
        if (fremd.length) laenderBox.append(el('p', { class: 'meldung', text: 'Unbekannte Länder-Kürzel im Blatt „reisen“: ' + fremd.join(', ') }));
    }

    // --- Laden ---
    const ladeStatus = el('p', { class: 'meldung besitz-lade', attrs: { role: 'status', 'aria-live': 'polite' } });
    const neuLaden = el('button', { class: 'knopf knopf-zweit besitz-neu', text: 'Neu laden', attrs: { type: 'button' }, on: { click: () => laden() } });
    const neuKnopf = el('button', { class: 'knopf knopf-bereich', text: '+ Neue Reise', attrs: { type: 'button' }, on: { click: () => zeigeForm(null) } });
    async function laden() {
        neuLaden.disabled = true;
        ladeStatus.textContent = reisen ? 'Aktualisiere …' : 'Lädt …';
        try {
            const d = await api('leben', 'reisen');
            reisen = Array.isArray(d.reisen) ? d.reisen : [];
            ladeStatus.textContent = '';
            zeigeLaender();
        } catch (e) {
            ladeStatus.textContent = 'Laden fehlgeschlagen: ' + e.message
                + (e.code === 'aktion' ? ' Bitte im Sheet „Leben“ die neue Fassung des Skripts einfügen, „einrichten“ ausführen und bereitstellen.' : '');
        } finally {
            neuLaden.disabled = false;
            neuKnopf.disabled = !reisen;
        }
    }
    neuKnopf.disabled = !reisen;

    // --- Unterreiter umschalten. Die Reisen laden erst, wenn „Länder“ offen ist. ---
    const inhalt = el('div');
    const knoepfe = TEILE.map((t) => ({ id: t.id, knopf: el('button', { class: 'ansicht', text: t.titel, attrs: { type: 'button' }, on: { click: () => { if (t.id !== teil) zeigeTeil(t.id); } } }) }));
    function zeigeTeil(id) {
        teil = id;
        knoepfe.forEach((k) => k.knopf.setAttribute('aria-pressed', String(k.id === id)));
        neuKnopf.hidden = id !== 'laender';
        if (id === 'amrum') { inhalt.replaceChildren(amrumTeil()); return; }
        inhalt.replaceChildren(ladeStatus, laenderBox, neuLaden);
        zeigeLaender();
        laden();
    }

    container.append(
        el('div', { class: 'besitz-kopf' }, [
            el('h1', { class: 'bereich-titel titel-mit-emoji' }, [
                el('span', { class: 'reiter-symbol urlaub-symbol', attrs: { 'data-symbol': 'urlaube', 'aria-hidden': 'true' } }),
                el('span', { text: ctx.bereich.titel })
            ]),
            neuKnopf
        ]),
        el('div', { class: 'ansichten', attrs: { role: 'group', 'aria-label': 'Bereiche', 'data-unterreiter': true } }, knoepfe.map((k) => k.knopf)),
        inhalt,
        dialog
    );
    zeigeTeil(ctx.teile[0] === 'amrum' ? 'amrum' : teil);
}
