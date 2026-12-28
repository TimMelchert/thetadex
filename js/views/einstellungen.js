// Einstellungen: Aussehen, Passwort und Script-Adressen, gespeichert nur im Gerät.

import { el, leeren } from '../ui/dom.js';
import { lesen, schreiben, abmelden } from '../store.js';
import { SKRIPTE } from '../config.js';
import { api } from '../api.js';
import { AUSSEHEN, aktuellesAussehen, setzeAussehen, wendeAussehenAn } from '../ui/aussehen.js';

// Eine gültige Adresse einer Apps-Script-Web-App
const SKRIPT_MUSTER = /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/;

export function render(container) {
    const skripte = lesen('skripte', {}) || {};
    const meldung = el('p', { class: 'meldung', attrs: { role: 'status', 'aria-live': 'polite' } });

    const passwortFeld = el('input', {
        attrs: { id: 'feld-passwort', type: 'password', autocomplete: 'current-password', placeholder: lesen('passwort') ? 'gespeichert – nur zum Ändern ausfüllen' : '' }
    });

    const adressFelder = SKRIPTE.map((s) => ({
        id: s.id,
        feld: el('input', {
            attrs: { id: 'feld-skript-' + s.id, type: 'url', inputmode: 'url', autocomplete: 'off', spellcheck: 'false', value: skripte[s.id] || '' }
        }),
        titel: s.titel
    }));

    // Eigene Passwörter einzelner Skripte (Visitenkarte, ab 10.1)
    const eigeneFelder = SKRIPTE.filter((s) => s.eigenesPasswort).map((s) => ({
        name: s.eigenesPasswort,
        titel: s.titel,
        feld: el('input', {
            attrs: { id: 'feld-pw-' + s.id, type: 'password', autocomplete: 'off', placeholder: lesen(s.eigenesPasswort) ? 'gespeichert – nur zum Ändern ausfüllen' : '' }
        })
    }));

    function speichern(ev) {
        ev.preventDefault();
        const neu = {};
        for (const a of adressFelder) {
            const wert = a.feld.value.trim();
            if (!wert) continue;
            if (!SKRIPT_MUSTER.test(wert)) {
                meldung.textContent = 'Die Adresse für ' + a.titel + ' sieht nicht richtig aus. Sie beginnt mit https://script.google.com/macros/s/ und endet mit /exec.';
                a.feld.focus();
                return;
            }
            neu[a.id] = wert;
        }
        const pw = passwortFeld.value;
        if (!pw && !lesen('passwort')) {
            meldung.textContent = 'Bitte ein Passwort eintragen.';
            passwortFeld.focus();
            return;
        }
        const ok = schreiben('skripte', neu) && (!pw || schreiben('passwort', pw))
            && eigeneFelder.every((f) => !f.feld.value || schreiben(f.name, f.feld.value));
        passwortFeld.value = '';
        eigeneFelder.forEach((f) => {
            if (ok && f.feld.value) f.feld.setAttribute('placeholder', 'gespeichert – nur zum Ändern ausfüllen');
            f.feld.value = '';
        });
        meldung.textContent = ok ? 'Gespeichert.' : 'Konnte nicht speichern. Ist der private Modus des Browsers an?';
        if (ok) passwortFeld.setAttribute('placeholder', 'gespeichert – nur zum Ändern ausfüllen');
        // Welche Reiter sichtbar sind, hängt an den Adressen (Schritt 4.5)
        if (ok) window.dispatchEvent(new Event('thetadex-skripte'));
    }

    // Fragt jedes eingetragene Skript mit einer Aktion, die nur liest.
    async function pruefen() {
        const gespeichert = lesen('skripte', {}) || {};
        leeren(ergebnis);
        const liste = SKRIPTE.filter((s) => gespeichert[s.id]);
        if (!liste.length) {
            ergebnis.append(el('li', { text: 'Noch keine Script-Adresse gespeichert.' }));
            return;
        }
        pruefKnopf.disabled = true;
        for (const s of liste) {
            const zeile = el('li', { text: s.titel + ': wird geprüft …' });
            ergebnis.append(zeile);
            try {
                const antwort = await api(s.id, s.test);
                // Skripte mit zwei Passwörtern sagen, als wer man angemeldet ist
                const rolle = antwort && antwort.rolle === 'partner' ? ' Angemeldet als Partner*in.'
                    : antwort && antwort.rolle === 'person' ? ' Angemeldet als Hauptperson.' : '';
                zeile.textContent = s.titel + ': Verbindung klappt.' + rolle;
            } catch (e) {
                zeile.textContent = s.titel + ': ' + e.message;
            }
        }
        pruefKnopf.disabled = false;
    }

    function allesLoeschen() {
        if (!confirm('Passwörter und Script-Adressen von diesem Gerät löschen?' + (lesen('amrum', []).some((g) => g.offen) ? ' Achtung: Amrum-Spaziergänge, die noch nicht in Drive sind, gehen dabei verloren.' : ''))) return;
        abmelden();
        wendeAussehenAn();
        location.hash = '#/';
    }

    const formular = el('form', { class: 'formular', attrs: { novalidate: true }, on: { submit: speichern } }, [
        el('label', { text: 'Passwort', attrs: { for: 'feld-passwort' } }),
        passwortFeld,
        el('p', { class: 'leise', text: 'Nur Skripte mit eingetragener Adresse erscheinen als Reiter. Leere Felder bleiben einfach leer.' }),
        ...adressFelder.flatMap((a) => [
            el('label', { text: 'Script-Adresse ' + a.titel, attrs: { for: 'feld-skript-' + a.id } }),
            a.feld,
            ...eigeneFelder.filter((f) => 'feld-pw-' + a.id === f.feld.id).flatMap((f) => [
                el('label', { text: 'Eigenes Passwort ' + f.titel, attrs: { for: f.feld.id } }),
                f.feld,
                el('p', { class: 'leise', text: 'Nicht dasselbe wie oben. Die Adresse dieses Skripts steht in jedem Link, darum hat es ein eigenes Passwort.' })
            ])
        ]),
        el('button', { class: 'knopf', text: 'Speichern', attrs: { type: 'submit' } })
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

    const ergebnis = el('ul', { class: 'pruefliste', attrs: { 'aria-live': 'polite' } });
    const pruefKnopf = el('button', { class: 'knopf knopf-zweit', text: 'Verbindung prüfen', attrs: { type: 'button' }, on: { click: pruefen } });

    container.append(
        el('h1', { text: 'Einstellungen' }),
        el('p', { class: 'leise', text: 'Alles hier bleibt nur auf diesem Gerät gespeichert. Nichts davon landet im Repo.' }),
        el('h2', { text: 'Aussehen' }),
        el('div', { class: 'ansichten aussehen-wahl', attrs: { role: 'group', 'aria-label': 'Aussehen' } }, aussehenKnoepfe),
        el('h2', { text: 'Zugang' }),
        formular,
        meldung,
        el('h2', { text: 'Verbindung' }),
        el('p', { text: 'Prüft mit den gespeicherten Angaben, ob jedes Skript antwortet. Es wird nichts eingetragen.' }),
        pruefKnopf,
        ergebnis,
        el('h2', { text: 'Abmelden' }),
        el('p', { text: 'Löscht alles, was Thetadex auf diesem Gerät gespeichert hat: Passwörter, Adressen, Aussehen, Kontostände, Einkaufsliste, Uni-Daten und Teilen-Links.' }),
        el('button', { class: 'knopf knopf-zweit', text: 'Abmelden', attrs: { type: 'button' }, on: { click: allesLoeschen } })
    );
}
