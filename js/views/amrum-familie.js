// Familien-Link (Etappe 22, Schritt 22.3): #/amrum/<kennung des Skripts>, ohne Einrichtung. Zeigt nur die Amrum-Karte.
// Das Familien-Passwort (Skripteigenschaft FAMILIE_PIN) steht nie im Link. Was die Familie darf, prüft das Skript.
// Festlegungen: docs/STAND.md 4 „Urlaube“.

import { el, leeren } from '../ui/dom.js';
import { apiOeffentlich } from '../api.js';
import { lesen, schreiben, entfernen } from '../store.js';
import { amrumTeil } from './amrum.js';

export function render(container, ctx) {
    // Die Person selbst hat schon den vollen Zugang
    if ((lesen('skripte', {}) || {}).amrum) { location.replace('#/urlaube/amrum'); return; }
    container.setAttribute('data-bereich', 'urlaube');
    const gemerkt = lesen('amrum_familie', null) || {};
    const kennung = String(ctx.teile[0] || gemerkt.kennung || '');
    const inhalt = el('div');
    container.append(el('div', { class: 'seiten-kopf' }, [el('h1', { text: 'Amrum' })]), inhalt);
    if (!/^[A-Za-z0-9_-]{20,200}$/.test(kennung)) {
        inhalt.append(el('p', { class: 'meldung', text: 'Der Link ist nicht vollständig. Bitte lass ihn dir nochmal schicken.' }));
        return;
    }
    const adresse = 'https://script.google.com/macros/s/' + kennung + '/exec';

    function anmelden(text = '') {
        const feld = el('input', { attrs: { id: 'familie-passwort', type: 'password', autocomplete: 'current-password', required: true } });
        const name = el('input', { attrs: { id: 'familie-name', type: 'text', maxlength: '40', autocomplete: 'given-name', required: true } });
        name.value = lesen('amrum_name', '') || '';
        const status = el('p', { class: 'meldung', attrs: { role: 'status', 'aria-live': 'polite' }, text });
        const knopf = el('button', { class: 'knopf knopf-bereich', text: 'Karte öffnen', attrs: { type: 'submit' } });
        leeren(inhalt);
        inhalt.append(el('form', { class: 'formular', on: { submit: async (ev) => {
            ev.preventDefault();
            if (!name.value.trim()) { status.textContent = 'Bitte deinen Namen eintragen.'; return; }
            knopf.disabled = true;
            status.textContent = 'Prüfe Passwort …';
            try {
                await apiOeffentlich(adresse, 'ping', { pin: feld.value });
                if (!schreiben('amrum_familie', { kennung, passwort: feld.value }) || !schreiben('amrum_name', name.value.trim())) throw new Error('Der Speicher im Gerät ist gesperrt. Bitte nicht im privaten Fenster öffnen.');
                zeigen(feld.value);
            } catch (e) {
                status.textContent = e.message;
                knopf.disabled = false;
            }
        } } }, [
            el('p', { text: 'Hier sieht die Familie, wer auf Amrum wann wo gelaufen ist.' }),
            el('label', { text: 'Dein Name', attrs: { for: 'familie-name' } }), name,
            el('label', { text: 'Familien-Passwort', attrs: { for: 'familie-passwort' } }), feld,
            el('p', { class: 'leise', text: 'Alle mit diesem Passwort sehen deinen Namen und deine Spaziergänge auf der Insel. Die ganzen GPX-Dateien liegen im privaten Google Drive der Person, die dir den Link geschickt hat. Name, Passwort und Spaziergänge bleiben auch in diesem Gerät gespeichert.' }),
            knopf, status
        ]));
    }

    function zeigen(passwort) {
        const ruf = async (action, daten = {}) => {
            try {
                return await apiOeffentlich(adresse, action, { ...daten, pin: passwort });
            } catch (e) {
                // Passwort geändert: nicht weiter probieren, sonst sperrt sich das Skript. Wartende Spaziergänge bleiben im Gerät.
                if (e.code === 'pin') { entfernen('amrum_familie'); anmelden('Das Familien-Passwort gilt nicht mehr. Bitte neu eintragen.'); }
                throw e;
            }
        };
        leeren(inhalt);
        inhalt.append(amrumTeil({ familie: true, ruf }), el('button', { class: 'knopf knopf-zweit', text: 'Von diesem Gerät abmelden', attrs: { type: 'button' }, on: { click: () => {
            const gaenge = lesen('amrum', []);
            const warten = gaenge.some((g) => g.offen);
            if (!confirm('Name, Passwort und Spaziergänge aus diesem Gerät löschen?' + (warten ? ' Achtung: Noch nicht gesendete Spaziergänge gehen dabei verloren.' : ' Gesendete Spaziergänge bleiben für die Familie sichtbar.'))) return;
            gaenge.forEach((g) => entfernen('amrum_gpx_' + g.id));
            ['amrum', 'amrum_name', 'amrum_familie'].forEach(entfernen);
            anmelden();
        } } }));
    }

    if (gemerkt.passwort && gemerkt.kennung === kennung) zeigen(gemerkt.passwort); else anmelden();
}
