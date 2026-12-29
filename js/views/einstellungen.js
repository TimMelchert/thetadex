// Einstellungen: Aussehen, Passwort und Script-Adressen, gespeichert nur im Gerät.

import { el } from '../ui/dom.js';
import { lesen, schreiben, abmelden } from '../store.js';
import { SKRIPTE, BEREICHE, features } from '../config.js';
import { api } from '../api.js';
import { AUSSEHEN, aktuellesAussehen, setzeAussehen, wendeAussehenAn } from '../ui/aussehen.js';

// Eine gültige Adresse einer Apps-Script-Web-App
const SKRIPT_MUSTER = /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/;

export function render(container) {
    const skripte = lesen('skripte', {}) || {};
    const meldung = el('p', { class: 'meldung', attrs: { role: 'status', 'aria-live': 'polite' } });

    const adressFelder = SKRIPTE.map((s) => ({
        id: s.id,
        feld: el('input', {
            attrs: { id: 'feld-skript-' + s.id, type: 'url', inputmode: 'url', autocomplete: 'off', spellcheck: 'false', value: skripte[s.id] || '' }
        }),
        titel: s.titel
    }));

    // Eigene Passwörter einzelner Skripte (Visitenkarte, ab 10.1)
    const eigeneFelder = SKRIPTE.filter((s) => s.eigenesPasswort).map((s) => ({
        id: s.id,
        name: s.eigenesPasswort,
        feld: el('input', {
            attrs: { id: 'feld-pw-' + s.id, type: 'password', autocomplete: 'off', placeholder: lesen(s.eigenesPasswort) ? 'gespeichert – nur zum Ändern ausfüllen' : '' }
        })
    }));

    // Das Passwort (ab 1.14.10, Wunsch der Person, 29.12.2026) steht in jeder Zeile, es bleibt aber eins für alle Skripte:
    // Tippen in einer Zeile füllt die Felder der anderen mit. Skripte mit eigenem Passwort haben stattdessen ihres.
    const passwortFelder = SKRIPTE.filter((s) => !s.eigenesPasswort).map((s) => ({
        id: s.id,
        feld: el('input', {
            attrs: { id: 'feld-passwort-' + s.id, type: 'password', autocomplete: 'current-password', placeholder: lesen('passwort') ? 'gespeichert – nur zum Ändern ausfüllen' : '' },
            on: { input: (ev) => passwortFelder.forEach((f) => { if (f.feld !== ev.target) f.feld.value = ev.target.value; }) }
        })
    }));

    // Eine aufklappbare Zeile je Skript (ab 1.14.8): Reiter, die daran hängen, und ihr Zustand. Offen sind Adresse und Passwort.
    const zeilen = adressFelder.map((a) => {
        const reiter = BEREICHE.filter((b) => features[b.id] && (b.skript === a.id || b.id === a.id));
        const eigenes = eigeneFelder.find((f) => f.id === a.id);
        const passwort = eigenes || passwortFelder.find((f) => f.id === a.id);
        const zustand = el('span', { class: 'einst-zustand' });
        const fehler = el('p', { class: 'einst-fehler', attrs: { hidden: true } });
        const knoten = el('details', { class: 'einst-zeile', attrs: { 'data-bereich': reiter.length ? reiter[0].id : 'urlaube' } }, [
            el('summary', {}, [
                el('span', { class: 'einst-name', text: reiter.map((b) => b.titel).join(', ') || a.titel }),
                zustand
            ]),
            el('div', { class: 'einst-felder' }, [
                fehler,
                el('label', { text: 'Script-Adresse', attrs: { for: a.feld.id } }),
                a.feld,
                el('label', { text: eigenes ? 'Eigenes Passwort' : 'Passwort', attrs: { for: passwort.feld.id } }),
                passwort.feld,
                el('p', { class: 'leise', text: eigenes
                    ? 'Nicht dasselbe wie in den anderen Zeilen. Die Adresse dieses Skripts steht in jedem Link, darum hat es ein eigenes Passwort.'
                    : 'Gilt für alle Zeilen außer „Visitenkarte“. Einmal eintragen reicht.' })
            ])
        ]);
        const zeile = {
            id: a.id,
            knoten,
            // art: '' (ruhig), 'gut' oder 'schlecht'. fehlertext steht ausführlich in der aufgeklappten Zeile.
            setze(text, art = '', fehlertext = '') {
                zustand.textContent = text;
                zustand.setAttribute('data-art', art);
                fehler.textContent = fehlertext;
                fehler.hidden = !fehlertext;
            },
            gespeichert() { zeile.setze((lesen('skripte', {}) || {})[a.id] ? 'eingetragen' : 'leer'); }
        };
        [a.feld, passwort.feld].forEach((f) => f.addEventListener('input', () => zeile.setze('nicht gespeichert')));
        zeile.gespeichert();
        return zeile;
    });

    function speichern(ev) {
        ev.preventDefault();
        const neu = {};
        for (const a of adressFelder) {
            const wert = a.feld.value.trim();
            if (!wert) continue;
            if (!SKRIPT_MUSTER.test(wert)) {
                meldung.textContent = 'Die Adresse für ' + a.titel + ' sieht nicht richtig aus. Sie beginnt mit https://script.google.com/macros/s/ und endet mit /exec.';
                zeilen.find((z) => z.id === a.id).knoten.open = true;
                a.feld.focus();
                return;
            }
            neu[a.id] = wert;
        }
        const pw = passwortFelder[0].feld.value;
        if (!pw && !lesen('passwort')) {
            meldung.textContent = 'Bitte ein Passwort eintragen.';
            // In der ersten Zeile mit Adresse, sonst in der ersten überhaupt
            const ziel = passwortFelder.find((f) => neu[f.id]) || passwortFelder[0];
            zeilen.find((z) => z.id === ziel.id).knoten.open = true;
            ziel.feld.focus();
            return;
        }
        const ok = schreiben('skripte', neu) && (!pw || schreiben('passwort', pw))
            && eigeneFelder.every((f) => !f.feld.value || schreiben(f.name, f.feld.value));
        [...passwortFelder, ...eigeneFelder].forEach((f) => {
            if (ok && f.feld.value) f.feld.setAttribute('placeholder', 'gespeichert – nur zum Ändern ausfüllen');
            f.feld.value = '';
        });
        meldung.textContent = ok ? 'Gespeichert.' : 'Konnte nicht speichern. Ist der private Modus des Browsers an?';
        if (ok) zeilen.forEach((z) => z.gespeichert());
        // Welche Reiter sichtbar sind, hängt an den Adressen (Schritt 4.5)
        if (ok) window.dispatchEvent(new Event('thetadex-skripte'));
    }

    // Fragt jedes eingetragene Skript mit einer Aktion, die nur liest. Das Ergebnis steht in der Zeile des Skripts.
    async function pruefen() {
        const gespeichert = lesen('skripte', {}) || {};
        const liste = SKRIPTE.filter((s) => gespeichert[s.id]);
        if (!liste.length) {
            meldung.textContent = 'Noch keine Script-Adresse gespeichert.';
            return;
        }
        pruefKnopf.disabled = true;
        meldung.textContent = 'Verbindungen werden geprüft …';
        let gut = 0;
        for (const s of liste) {
            const zeile = zeilen.find((z) => z.id === s.id);
            zeile.setze('wird geprüft …');
            try {
                const antwort = await api(s.id, s.test);
                gut++;
                // Skripte mit zwei Passwörtern sagen, als wer man angemeldet ist
                zeile.setze(antwort && antwort.rolle === 'partner' ? 'klappt als Partner*in' : 'klappt', 'gut');
            } catch (e) {
                zeile.setze('klappt nicht', 'schlecht', e.message);
                // Nur den ersten Fehler aufklappen, sonst wird die Seite ohne Netz sehr lang
                if (!zeilen.some((z) => z.knoten.open)) zeile.knoten.open = true;
            }
        }
        meldung.textContent = gut === liste.length ? 'Alle ' + gut + ' Verbindungen klappen.' : gut + ' von ' + liste.length + ' Verbindungen klappen.';
        pruefKnopf.disabled = false;
    }

    function allesLoeschen() {
        if (!confirm('Passwörter und Script-Adressen von diesem Gerät löschen?' + (lesen('amrum', []).some((g) => g.offen) ? ' Achtung: Amrum-Spaziergänge, die noch nicht in Drive sind, gehen dabei verloren.' : ''))) return;
        abmelden();
        wendeAussehenAn();
        location.hash = '#/';
    }

    const pruefKnopf = el('button', { class: 'knopf knopf-zweit', text: 'Verbindung prüfen', attrs: { type: 'button' }, on: { click: pruefen } });

    const formular = el('form', { class: 'formular einst-formular', attrs: { novalidate: true }, on: { submit: speichern } }, [
        el('p', { class: 'leise', text: 'Nur Reiter mit eingetragener Adresse erscheinen. Tippe auf eine Zeile, um Adresse und Passwort zu ändern.' }),
        el('div', { class: 'einst-liste' }, zeilen.map((z) => z.knoten)),
        el('div', { class: 'einst-knoepfe' }, [
            el('button', { class: 'knopf', text: 'Speichern', attrs: { type: 'submit' } }),
            pruefKnopf
        ])
    ]);

    // Aussehen: gilt sofort, ohne Speichern-Knopf
    const aussehenKnoepfe = AUSSEHEN.map((a) => el('button', {
        class: 'ansicht', text: a.titel,
        attrs: { type: 'button', 'data-wert': a.id, 'aria-pressed': a.id === aktuellesAussehen() ? 'true' : 'false' },
        on: {
            click: () => {
                setzeAussehen(a.id);
                aussehenKnoepfe.forEach((k) => k.setAttribute('aria-pressed', k.getAttribute('data-wert') === a.id ? 'true' : 'false'));
            }
        }
    }));

    container.append(
        el('h1', { text: 'Einstellungen' }),
        el('p', { class: 'leise', text: 'Alles hier bleibt nur auf diesem Gerät gespeichert. Nichts davon landet im Repo.' }),
        el('h2', { text: 'Aussehen' }),
        el('div', { class: 'ansichten aussehen-wahl', attrs: { role: 'group', 'aria-label': 'Aussehen' } }, aussehenKnoepfe),
        el('h2', { text: 'Zugang' }),
        formular,
        meldung,
        el('h2', { text: 'Abmelden' }),
        el('p', { text: 'Löscht alles, was Thetadex auf diesem Gerät gespeichert hat: Passwörter, Adressen, Aussehen, Kontostände, Einkaufsliste, Uni-Daten und Teilen-Links.' }),
        el('button', { class: 'knopf knopf-zweit', text: 'Abmelden', attrs: { type: 'button' }, on: { click: allesLoeschen } })
    );
}
