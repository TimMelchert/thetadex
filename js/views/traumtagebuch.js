// Reiter Traumtagebuch (Etappe 21, docs/PLAN-ETAPPE-21.md). Ein Eintrag = Datum (die Nacht) und Freitext.
// Daten aus dem Skript „leben“ (Sheet „Leben“, Blatt „traeume“), nur die Person. Nur im Arbeitsspeicher, nichts im Gerät.
// Schlafdauer: Die App holt sie beim Anzeigen aus Tracking (Aktion „tabelle“, je Jahr) und kopiert sie nirgends hin.
// Der Traum vom 4.12. zeigt den Tracking-Wert vom 4.12. (die Person trägt abends ein, wie lange sie letzte Nacht geschlafen hat).
// Welches Tracking-Feld die Schlafdauer ist, steht nicht im Repo (Tracking-Felder sind privat): Die Person wählt es einmal je Gerät.

import { el, leeren, heute, kalenderBeiKlick, MONATE, datumText } from '../ui/dom.js';
import { api } from '../api.js';
import { lesen, schreiben } from '../store.js';
import { zeigeGespeichert } from '../ui/overlay.js';

const MAX_TEXT = 10000;
const WOCHENTAGE = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
// Gewähltes Tracking-Feld im Gerät: Name des Felds, '' = keins, null = noch nicht gewählt
const SCHLAF_SCHLUESSEL = 'traum_schlaffeld';

// Zuletzt geladene Träume, nur im Arbeitsspeicher. Beim Öffnen sofort zeigen, dann frisch laden.
let traeume = null;
// Schlafwerte aus Tracking, nur im Arbeitsspeicher: Jahr → { felder, werte: { datum: [werte] } }
const tracking = new Map();
// Aufgeklappte Träume (ids), solange die Seite offen ist
const offen = new Set();

const hatTracking = () => Boolean((lesen('skripte', {}) || {}).tracking);

// „Fr, 04.12.2026“
function tagText(iso) {
    const d = new Date(iso + 'T12:00:00');
    return (isNaN(d) ? '' : WOCHENTAGE[d.getDay()] + ', ') + datumText(iso);
}

// Schlafdauer für ein Datum als Text („7,5 h“) oder leer
function schlafText(datum) {
    const feld = lesen(SCHLAF_SCHLUESSEL, null);
    if (!feld) return '';
    const jahr = tracking.get(Number(datum.slice(0, 4)));
    if (!jahr) return '';
    const i = jahr.felder.findIndex((f) => f.feld === feld);
    const zeile = jahr.werte[datum];
    if (i < 0 || !zeile) return '';
    const v = zeile[i];
    if (v === null || v === undefined || v === '') return '';
    return typeof v === 'number' ? v.toLocaleString('de-DE', { maximumFractionDigits: 2 }) + ' h' : String(v);
}

export function render(container, ctx) {
    const dialog = el('dialog', { class: 'besitz-dialog', attrs: { 'aria-labelledby': 'traum-dialog-titel' } });
    let sendet = false; // gegen doppeltes Senden durch mehrfaches Tippen

    function oeffneDialog(titel, inhalt) {
        leeren(dialog);
        dialog.append(el('div', { class: 'besitz-dialog-inhalt' }, [
            el('div', { class: 'form-kopf' }, [
                el('h2', { text: titel, attrs: { id: 'traum-dialog-titel' } }),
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

    // --- Formular: neu oder ändern ---
    function zeigeForm(t) {
        const status = el('p', { class: 'meldung', attrs: { role: 'status', 'aria-live': 'polite' } });
        const datum = kalenderBeiKlick(el('input', { attrs: { id: 'traum-f-datum', type: 'date', max: heute(), value: t ? t.datum : heute() } }));
        const text = el('textarea', { attrs: { id: 'traum-f-text', maxlength: MAX_TEXT, rows: 12 } });
        text.value = t ? t.text : '';

        const speichern = el('button', { class: 'knopf knopf-bereich', text: 'Speichern', attrs: { type: 'submit' } });
        const loeschen = t ? el('button', { class: 'knopf knopf-zweit', text: 'Löschen', attrs: { type: 'button' }, on: { click: () => entfernen() } }) : null;
        const abbrechen = el('button', { class: 'knopf knopf-zweit', text: 'Abbrechen', attrs: { type: 'button' }, on: { click: () => dialog.close() } });
        const knoepfe = [speichern, loeschen, abbrechen].filter(Boolean);

        async function absenden(ev) {
            ev.preventDefault();
            const d = datum.value;
            if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) { status.textContent = 'Bitte ein Datum angeben.'; datum.focus(); return; }
            if (d > heute()) { status.textContent = 'Das Datum darf nicht in der Zukunft liegen.'; datum.focus(); return; }
            if (!text.value.trim()) { status.textContent = 'Bitte einen Text eingeben.'; text.focus(); return; }
            const werte = { datum: d, text: text.value };
            if (t) { werte.id = t.id; werte.geaendert_am = t.geaendert_am; }
            const antwort = await senden(status, knoepfe, 'traum_speichern', werte);
            if (!antwort || !antwort.traum) return;
            const i = traeume.findIndex((x) => x.id === antwort.traum.id);
            if (i >= 0) traeume[i] = antwort.traum; else traeume.push(antwort.traum);
            offen.add(antwort.traum.id);
            dialog.close();
            zeigeGespeichert(t ? 'Geändert' : 'Gespeichert', tagText(antwort.traum.datum));
            zeigeListe();
            ladeSchlaf();
        }

        // Löschen ist weich: Im Sheet steht dann geloescht = TRUE.
        async function entfernen() {
            if (!confirm('Den Traum vom ' + datumText(t.datum) + ' löschen?')) return;
            const antwort = await senden(status, knoepfe, 'traum_loeschen', { id: t.id, geaendert_am: t.geaendert_am });
            if (!antwort) return;
            traeume = traeume.filter((x) => x.id !== t.id);
            dialog.close();
            zeigeGespeichert('Gelöscht', tagText(t.datum));
            zeigeListe();
        }

        oeffneDialog(t ? 'Traum ändern' : 'Neuer Traum', [
            el('form', { class: 'formular', attrs: { novalidate: true }, on: { submit: absenden, input: () => { if (!sendet) status.textContent = ''; } } }, [
                el('label', { text: 'Datum (die Nacht, Tag des Aufwachens)', attrs: { for: 'traum-f-datum' } }), datum,
                el('label', { text: 'Traum', attrs: { for: 'traum-f-text' } }), text,
                el('div', { class: 'besitz-form-knoepfe' }, knoepfe),
                status
            ])
        ]);
        text.focus();
    }

    // --- Schlaf aus Tracking ---
    const schlafBox = el('div', { class: 'karte traum-schlaf-wahl', attrs: { hidden: true } });
    const schlafStatus = el('p', { class: 'meldung', attrs: { role: 'status', 'aria-live': 'polite' } });

    // Lädt die Tracking-Jahre, in denen Träume stehen (jedes Jahr nur einmal, solange die Seite offen ist)
    async function ladeSchlaf(frisch) {
        if (!hatTracking() || !traeume) return;
        const wahl = lesen(SCHLAF_SCHLUESSEL, null);
        if (wahl === '') return;
        const jahre = new Set(traeume.map((t) => Number(t.datum.slice(0, 4))));
        if (wahl === null) jahre.add(Number(heute().slice(0, 4))); // für die Auswahl der Felder
        const fehlen = [...jahre].filter((j) => frisch || !tracking.has(j));
        if (!fehlen.length) { zeigeSchlafWahl(); return; }
        try {
            for (const jahr of fehlen) {
                const d = await api('tracking', 'tabelle', { jahr });
                const werte = {};
                (Array.isArray(d.zeilen) ? d.zeilen : []).forEach((z) => { werte[z.datum] = z.werte; });
                tracking.set(jahr, { felder: Array.isArray(d.felder) ? d.felder : [], werte });
            }
            schlafStatus.textContent = '';
        } catch (e) {
            schlafStatus.textContent = 'Schlafdauer aus Tracking nicht geladen: ' + e.message;
        }
        zeigeSchlafWahl();
        zeigeListe();
    }

    // Einmal je Gerät: welches Tracking-Feld ist die Schlafdauer?
    function zeigeSchlafWahl(aendern) {
        leeren(schlafBox);
        const wahl = lesen(SCHLAF_SCHLUESSEL, null);
        schlafBox.hidden = !hatTracking() || (wahl !== null && !aendern);
        if (schlafBox.hidden) return;
        const felder = [];
        tracking.forEach((j) => j.felder.forEach((f) => { if (f.art === 'zahl' && !felder.includes(f.feld)) felder.push(f.feld); }));
        if (!felder.length) { schlafBox.append(el('p', { class: 'leise', text: 'Lade Felder aus Tracking …' })); return; }
        const auswahl = el('select', { attrs: { id: 'traum-schlaf-feld' } }, [
            el('option', { text: 'Keins (keine Schlafdauer zeigen)', attrs: { value: '' } }),
            ...felder.map((f) => el('option', { text: f, attrs: { value: f } }))
        ]);
        auswahl.value = wahl && felder.includes(wahl) ? wahl : '';
        schlafBox.append(el('div', { class: 'formular' }, [
            el('label', { text: 'Welches Feld aus Tracking ist die Schlafdauer?', attrs: { for: 'traum-schlaf-feld' } }),
            auswahl,
            el('p', { class: 'leise einkauf-klein', text: 'Nur auf diesem Gerät gespeichert. Die Werte selbst bleiben in Tracking.' }),
            el('div', { class: 'besitz-form-knoepfe' }, [
                el('button', {
                    class: 'knopf knopf-bereich', text: 'Übernehmen', attrs: { type: 'button' },
                    on: { click: () => { schreiben(SCHLAF_SCHLUESSEL, auswahl.value); zeigeSchlafWahl(); zeigeListe(); ladeSchlaf(); } }
                })
            ])
        ]));
    }

    // --- Suche (rechnet nur im Gerät) ---
    let suchWarten = null;
    const suche = el('input', {
        attrs: { id: 'traum-suche', type: 'search', autocomplete: 'off', placeholder: 'Wort im Traum oder Datum' },
        on: { input: () => { clearTimeout(suchWarten); suchWarten = setTimeout(zeigeListe, 200); } }
    });
    const trefferText = el('span', { class: 'besitz-treffer', attrs: { 'aria-live': 'polite' } });
    const suchBox = el('div', { class: 'formular besitz-suche', attrs: { role: 'search' } }, [
        el('label', { text: 'Suchen', attrs: { for: 'traum-suche' } }), suche, trefferText
    ]);

    // --- Liste: neueste Nacht zuerst, je Monat eine Überschrift ---
    const listeBox = el('div', { class: 'traum-liste' });

    function zeile(t) {
        const istOffen = offen.has(t.id);
        const schlaf = schlafText(t.datum);
        return el('li', { class: 'einkauf-zeile einkauf-lm einkauf-rezept traum-zeile' + (istOffen ? ' ist-offen' : '') }, [
            el('button', {
                class: 'einkauf-lm-wahl', attrs: { type: 'button', 'aria-expanded': istOffen ? 'true' : 'false' },
                on: { click: () => { if (istOffen) offen.delete(t.id); else offen.add(t.id); zeigeListe(); } }
            }, [
                el('span', { class: 'traum-kopf' }, [
                    el('span', { class: 'einkauf-lm-name', text: tagText(t.datum) }),
                    schlaf ? el('span', { class: 'traum-schlaf', text: 'Schlaf: ' + schlaf }) : null
                ]),
                istOffen ? null : el('span', { class: 'leise einkauf-klein traum-vorschau', text: t.text })
            ]),
            istOffen ? el('div', { class: 'einkauf-rezept-inhalt' }, [
                el('p', { class: 'einkauf-notiz', text: t.text }),
                el('div', { class: 'besitz-form-knoepfe' }, [
                    el('button', { class: 'knopf knopf-zweit', text: 'Bearbeiten', attrs: { type: 'button' }, on: { click: () => zeigeForm(t) } })
                ])
            ]) : null
        ]);
    }

    function zeigeListe() {
        leeren(listeBox);
        if (!traeume) return;
        [...offen].forEach((id) => { if (!traeume.some((t) => t.id === id)) offen.delete(id); });
        const wort = suche.value.trim().toLowerCase();
        const passt = (t) => !wort || t.text.toLowerCase().includes(wort) || datumText(t.datum).includes(wort) || t.datum.includes(wort);
        // Neueste Nacht zuerst; in derselben Nacht der später eingetragene oben
        const liste = traeume.map((t, i) => ({ t, i })).filter((x) => passt(x.t))
            .sort((a, b) => (a.t.datum < b.t.datum ? 1 : a.t.datum > b.t.datum ? -1 : b.i - a.i)).map((x) => x.t);
        trefferText.textContent = wort ? (liste.length === 1 ? '1 Traum' : liste.length + ' Träume') : '';
        if (!traeume.length) {
            listeBox.append(el('p', { class: 'leise', text: 'Noch keine Träume. Tippe auf „+ Neuer Traum“.' }));
            return;
        }
        if (!liste.length) {
            listeBox.append(el('p', { class: 'leise', text: 'Kein Traum passt zur Suche.' }));
            return;
        }
        let monat = '';
        let ul = null;
        liste.forEach((t) => {
            const m = t.datum.slice(0, 7);
            if (m !== monat) {
                monat = m;
                listeBox.append(el('h2', { class: 'besitz-ort traum-monat', text: MONATE[Number(m.slice(5, 7)) - 1] + ' ' + m.slice(0, 4) }));
                ul = el('ul', { class: 'einkauf-liste' });
                listeBox.append(ul);
            }
            ul.append(zeile(t));
        });
    }

    // --- Laden ---
    const ladeStatus = el('p', { class: 'meldung besitz-lade', attrs: { role: 'status', 'aria-live': 'polite' } });
    const neuLaden = el('button', { class: 'knopf knopf-zweit besitz-neu', text: 'Neu laden', attrs: { type: 'button' }, on: { click: () => laden(true) } });
    const feldAendern = el('button', {
        class: 'knopf knopf-zweit', text: 'Feld für Schlafdauer ändern', attrs: { type: 'button', hidden: !hatTracking() },
        on: { click: async () => { if (!tracking.size) { schreiben(SCHLAF_SCHLUESSEL, null); await ladeSchlaf(); } zeigeSchlafWahl(true); schlafBox.scrollIntoView({ block: 'nearest' }); } }
    });
    async function laden(frisch) {
        neuLaden.disabled = true;
        ladeStatus.textContent = traeume ? 'Aktualisiere …' : 'Lädt …';
        try {
            const d = await api('leben', 'traeume');
            traeume = Array.isArray(d.traeume) ? d.traeume : [];
            ladeStatus.textContent = '';
            zeigeListe();
            ladeSchlaf(frisch);
        } catch (e) {
            ladeStatus.textContent = 'Laden fehlgeschlagen: ' + e.message
                + (e.code === 'aktion' ? ' Bitte im Sheet „Leben“ die neue Fassung des Skripts einfügen, „einrichten“ ausführen und bereitstellen (Schritt 21.1).' : '');
        } finally {
            neuLaden.disabled = false;
        }
    }

    const neuKnopf = el('button', { class: 'knopf knopf-bereich', text: '+ Neuer Traum', attrs: { type: 'button' }, on: { click: () => zeigeForm(null) } });

    container.append(
        el('div', { class: 'besitz-kopf' }, [
            el('h1', { class: 'bereich-titel titel-mit-emoji' }, [
                el('span', { class: 'reiter-symbol traum-symbol', attrs: { 'data-symbol': 'traumtagebuch', 'aria-hidden': 'true' } }),
                el('span', { text: ctx.bereich.titel })
            ]),
            neuKnopf
        ]),
        schlafBox,
        schlafStatus,
        suchBox,
        ladeStatus,
        listeBox,
        el('div', { class: 'besitz-form-knoepfe' }, [neuLaden, feldAendern]),
        dialog
    );
    zeigeSchlafWahl();
    zeigeListe();
    laden(false);
}
