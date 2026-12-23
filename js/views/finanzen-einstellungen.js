// Finanzen → Einstellungen (ab 1.13.21): das Blatt „Einstellungen“ des Finanz-Sheets in der App ansehen und bearbeiten.
// Jede Art (Spalte „liste“) hat eine kurze Erklärung und nur die Felder, die für sie zählen.
// Die App prüft im Gerät, was die anderen Teile so nicht lesen können, und zeigt es als Hinweis an der Zeile.
// Die Zeilen liegen nur im Arbeitsspeicher. Geschrieben wird nur über das Skript (Aktionen einstellungSpeichern, einstellungLoeschen).

import { el, leeren, euro, MONATE, vergleiche } from '../ui/dom.js';
import { auswahlFeld } from '../ui/auswahl.js';
import { api } from '../api.js';
import { zeigeGespeichert } from '../ui/overlay.js';

// Welche Felder je Art zählen (wie einstPruefen_ im Finanz-Skript). pflicht = ohne diesen Wert liest die App die Zeile nicht.
const ARTEN = {
    zweck: {
        titel: 'Feste Zwecke', kurz: 'Fester Zweck',
        erklaerung: 'Vorschläge beim Buchen. Mit Betrag zählt er als feste Ausgabe oder Einnahme.',
        felder: ['name', 'kategorie', 'betrag', 'monate', 'personen', 'sms'], pflicht: ['name']
    },
    kategorie: {
        titel: 'Kategorien', kurz: 'Kategorie',
        erklaerung: 'Auswahl beim Buchen. „Dein Anteil“ zählt nur, wenn es in der Kategorie Rückzahlungen gibt.',
        felder: ['name', 'anteil'], pflicht: ['name']
    },
    rueckzahlung: {
        titel: 'Rückzahlungen', kurz: 'Rückzahlung',
        erklaerung: 'Nur Rückzahlungen ohne festen Zweck. Wer zurückzahlt, trägst du sonst beim Zweck ein.',
        felder: ['name', 'kategorie', 'zweck', 'betrag', 'sms'], pflicht: ['name', 'kategorie', 'zweck']
    },
    eigenanteil: {
        titel: 'Eigenanteile', kurz: 'Eigenanteil',
        erklaerung: 'Nur Anteile ohne passende Kategorie. Sonst steht der Anteil bei der Kategorie.',
        felder: ['kategorie', 'betrag'], pflicht: ['kategorie', 'betrag']
    },
    sms: {
        titel: 'SMS-Suchwörter', kurz: 'SMS-Wort',
        erklaerung: 'Nur Wörter ohne festen Zweck. Gehört ein Wort zu einem Zweck oder einer Rückzahlung, steht es dort.',
        felder: ['name', 'zweck', 'kategorie'], pflicht: ['name']
    }
};

// Feldnamen je Art (Spalte im Sheet in Klammern)
function feldName(liste, feld) {
    const namen = {
        name: { zweck: 'Zweck', kategorie: 'Kategorie', rueckzahlung: 'Person', sms: 'Suchwort' },
        betrag: { zweck: 'Betrag (€, freiwillig)', eigenanteil: 'Dein Anteil (€)', rueckzahlung: 'Soll-Betrag (€, freiwillig)' },
        zweck: { rueckzahlung: 'Zweck ihrer Zahlung' },
        sms: { zweck: 'SMS-Wörter, wenn du zahlst (mit Komma, freiwillig)', rueckzahlung: 'SMS-Wörter ihrer Zahlung (mit Komma, freiwillig)' }
    };
    const standard = { name: 'Name', kategorie: 'Kategorie', betrag: 'Betrag (€)', zweck: 'Zweck', monate: 'Nur in diesen Monaten (keiner = jeden)', sms: 'SMS-Suchwörter (mit Komma getrennt, freiwillig)', anteil: 'Dein Anteil (€ im Monat, freiwillig)', personen: 'Wer zahlt dir davon zurück? (freiwillig: Name, Soll-Betrag, SMS-Wörter)' };
    return (namen[feld] || {})[liste] || standard[feld];
}

const norm = (t) => String(t == null ? '' : t).trim().toLowerCase();

// Monate aus dem Text der Spalte „monate“, wie monateAus_ im Skript. Liefert null, wenn etwas nicht lesbar ist.
function monateAus(text) {
    const teile = String(text || '').split(/[,;\s]+/).filter(Boolean);
    const liste = [];
    for (const t of teile) {
        const n = Number(t);
        if (!(n >= 1 && n <= 12 && Math.floor(n) === n)) return null;
        if (!liste.includes(n)) liste.push(n);
    }
    return liste.sort((a, b) => a - b);
}

// Ab 1.13.25: SMS-Suchwörter hängen am Zweck (Wunsch der Person, 10.12.2026).
// Zweck einer Zeile (fester Zweck: Name, Rückzahlung: Zweck ihrer Zahlung) und die Suchwörter, die dorthin zeigen.
const eigenerZweck = (z) => (z.liste === 'zweck' ? z.name : z.liste === 'rueckzahlung' ? z.zweck : '');
const smsWoerter = (z, alle) => {
    const zw = norm(eigenerZweck(z));
    return zw ? alle.filter((x) => x.liste === 'sms' && x.name && norm(x.zweck) === zw) : [];
};

// Ab 1.13.27: Rückzahlungen eines festen Zwecks (ihr Zweck beginnt mit „<Zweck> “, wie im Skript einstGehoert_)
const personenVon = (z, alle) => {
    const pre = norm(z.name);
    return z.liste === 'zweck' && pre ? alle.filter((x) => x.liste === 'rueckzahlung' && norm(x.zweck).startsWith(pre + ' ')) : [];
};

// Ab 1.13.26: Eigenanteil einer Kategorie (Zeile „eigenanteil“ mit dieser Kategorie)
const anteilZeile = (z, alle) => alle.find((x) => x.liste === 'eigenanteil' && norm(x.kategorie) === norm(z.name)) || null;

// Hinweise je Zeile: was die App so nicht oder anders liest
function hinweise(z, alle) {
    const art = ARTEN[z.liste];
    if (!art) return [z.liste ? 'Unbekannte Art „' + z.liste + '“ in Spalte „liste“: Diese Zeile wird nicht gelesen.' : 'Spalte „liste“ ist leer: Diese Zeile wird nicht gelesen.'];
    const aus = [];
    const leer = { name: !z.name, kategorie: !z.kategorie, betrag: !z.betragText, zweck: !z.zweck, monate: !z.monate };
    for (const f of art.pflicht) if (leer[f]) aus.push('Es fehlt: ' + feldName(z.liste, f) + '.' );
    for (const f of ['name', 'kategorie', 'betrag', 'zweck', 'monate']) {
        if (!leer[f] && !art.felder.includes(f)) aus.push('Spalte „' + f + '“ zählt hier nicht (wird beim Speichern geleert).');
    }
    if (z.betragText && art.felder.includes('betrag') && z.betrag === null) aus.push('Betrag „' + z.betragText + '“ ist keine Zahl.');
    if (z.monate && z.liste === 'zweck' && monateAus(z.monate) === null) aus.push('Monate „' + z.monate + '“ nicht lesbar (Zahlen 1 bis 12, mit Komma getrennt).');
    if (z.monate && z.liste === 'zweck' && !z.betragText) aus.push('Monate zählen nur mit Betrag.');
    const kategorien = alle.filter((x) => x.liste === 'kategorie').map((x) => norm(x.name));
    if (z.kategorie && art.felder.includes('kategorie') && !kategorien.includes(norm(z.kategorie))) {
        aus.push('Kategorie „' + z.kategorie + '“ steht nicht bei den Kategorien.');
    }
    if (z.liste === 'rueckzahlung' && z.zweck && !alle.some((x) => x.liste === 'zweck' && norm(x.name) === norm(z.zweck))) {
        aus.push('Zweck fehlt in der Auswahl beim Buchen. Einmal öffnen und speichern, dann kommt er dazu.');
    }
    if (z.liste === 'zweck' && z.betragText && alle.some((x) => x.liste === 'rueckzahlung' && norm(x.zweck) === norm(z.name))) {
        aus.push('Gehört zu einer Rückzahlung. Mit Betrag zählt er zusätzlich als feste Einnahme.');
    }
    if (z.liste === 'sms' && !z.zweck && !z.kategorie) aus.push('Ohne Zweck und Kategorie bringt es nichts.');
    if (z.liste === 'eigenanteil' && z.kategorie && !alle.some((x) => x.liste === 'rueckzahlung' && norm(x.kategorie) === norm(z.kategorie))) {
        aus.push('Wirkt nur mit einer Rückzahlung in dieser Kategorie.');
    }
    const schluessel = (x) => x.liste + '|' + (x.liste === 'eigenanteil' ? norm(x.kategorie) : norm(x.name) + (x.liste === 'rueckzahlung' ? '|' + norm(x.kategorie) + '|' + norm(x.zweck) : ''));
    if (alle.some((x) => x !== z && schluessel(x) === schluessel(z))) aus.push('Doppelt: einen davon löschen.');
    return aus;
}

// box: Behälter der Ansicht. beiAenderung(): nach jedem Speichern (Buchen-Formular und Auswertung neu laden).
// Liefert { laden() }.
export function einstellungenBereich(box, beiAenderung) {
    let zeilen = null;
    let frueher = [];  // alte Beträge (liste „frueher“, schreibt nur das Skript), siehe finanzen-preise.js
    let kannGiltAb = false; // das bereitgestellte Skript kennt „gilt ab“
    let sendet = false;
    const status = el('p', { class: 'meldung', attrs: { role: 'status', 'aria-live': 'polite' } });
    const listeBox = el('div', { class: 'finanz-einst-liste' });
    const nurHinweise = el('input', { attrs: { id: 'finanz-einst-hinweise', type: 'checkbox' }, on: { change: () => zeigeListe() } });
    const zaehler = el('span');
    const filter = el('label', { class: 'finanz-einst-filter', attrs: { for: 'finanz-einst-hinweise' } }, [nurHinweise, zaehler]);
    const dialog = el('dialog', { class: 'besitz-dialog', attrs: { 'aria-labelledby': 'finanz-einst-titel' } });

    box.append(
        el('div', { class: 'finanz-einst-kopf' }, [
            el('button', { class: 'knopf knopf-bereich', text: '+ Neu', attrs: { type: 'button' }, on: { click: () => zeigeForm(null) } }),
            filter
        ]),
        status, listeBox, dialog
    );

    async function laden() {
        status.textContent = zeilen ? '' : 'Lädt …';
        try {
            const d = await api('finanzen', 'einstellungenListe');
            if (!Array.isArray(d.zeilen)) throw new Error('Das Skript kennt die Einstellungen noch nicht. Bitte die neue Code.gs bereitstellen (Neue Version).');
            merke(d);
            status.textContent = '';
            zeigeListe();
        } catch (e) {
            status.textContent = 'Laden fehlgeschlagen: ' + e.message;
        }
    }

    function merke(d) {
        const alle = d.zeilen;
        kannGiltAb = d.giltAb === true;
        frueher = alle.filter((z) => z.liste === 'frueher');
        zeilen = alle.filter((z) => z.liste !== 'frueher');
    }

    // Alte Beträge eines Postens oder einer Rückzahlung als Text, zum Beispiel „23,98 € bis Dezember 2026“
    function frueherText(zweck) {
        return frueher.filter((f) => zweck && norm(f.name) === norm(zweck)).sort((a, b) => vergleiche(a.monate, b.monate)).map((f) => {
            const t = /(\d{4})-(\d{2})$/.exec(f.monate);
            return (Number(f.betrag) > 0 ? euro(f.betrag) : 'nichts') + ' bis ' + (t ? MONATE[Number(t[2]) - 1] + ' ' + t[1] : f.monate);
        }).join(', ');
    }

    function zeile(z, liste) {
        const h = hinweise(z, liste);
        const teile = [];
        if (z.liste === 'eigenanteil') teile.push(z.kategorie);
        else if (z.kategorie && z.liste !== 'kategorie') teile.push(z.kategorie);
        if (z.zweck) teile.push('Zweck: ' + z.zweck);
        if (z.betragText && z.liste !== 'eigenanteil') teile.push(z.betrag !== null ? euro(z.betrag) : z.betragText);
        if (z.monate) teile.push('Monate: ' + z.monate);
        const alteBetraege = frueherText(eigenerZweck(z));
        if (alteBetraege) teile.push('früher ' + alteBetraege);
        const anteil = z.liste === 'kategorie' ? anteilZeile(z, liste) : null;
        if (anteil) teile.push('Dein Anteil: ' + (anteil.betrag !== null ? euro(anteil.betrag) : anteil.betragText));
        const personen = personenVon(z, liste);
        if (personen.length) teile.push('zurück: ' + personen.map((x) => x.name + (x.betrag !== null ? ' ' + euro(x.betrag) : '') + (smsWoerter(x, liste).length ? ' (SMS)' : '')).join(', '));
        const woerter = smsWoerter(z, liste);
        if (woerter.length) teile.push('SMS: ' + woerter.map((x) => x.name).join(', '));
        // Im Block „Noch zuordnen“ steht die Art vorn (ab 1.13.29)
        if (z.liste !== 'zweck') teile.unshift(ARTEN[z.liste] ? ARTEN[z.liste].kurz : 'Unbekannte Art');
        const titel = z.liste === 'eigenanteil' ? (z.betrag !== null ? euro(z.betrag) : z.betragText || '–') : (z.name || '(ohne Namen)');
        return el('li', {}, [
            el('button', { class: 'finanz-einst-zeile' + (h.length ? ' hat-hinweis' : ''), attrs: { type: 'button' }, on: { click: () => zeigeForm(z) } }, [
                el('span', { class: 'finanz-einst-name', text: titel }),
                teile.length ? el('span', { class: 'leise klein', text: teile.join(' · ') }) : null,
                ...h.map((t) => el('span', { class: 'finanz-einst-hinweis klein', text: '⚠ ' + t }))
            ])
        ]);
    }

    function zeigeListe() {
        leeren(listeBox);
        if (!zeilen) return;
        const mitHinweis = zeilen.filter((z) => hinweise(z, zeilen).length);
        zaehler.textContent = 'Nur mit Hinweis (' + mitHinweis.length + ')';
        filter.hidden = !mitHinweis.length;
        if (!mitHinweis.length) nurHinweise.checked = false;
        // Ab 1.13.24: Zwecke, die zu einer Rückzahlung gehören, stehen nur bei der Rückzahlung (Wunsch der Person, 10.12.2026)
        // Rückzahlungen, die zu einem festen Zweck gehören, stehen dort (ab 1.13.27)
        const zuPosten = (z) => z.liste === 'rueckzahlung' && !hinweise(z, zeilen).length
            && zeilen.some((x) => x.liste === 'zweck' && x.name && norm(z.zweck).startsWith(norm(x.name) + ' '));
        const zuRueckzahlung = (z) => z.liste === 'zweck' && !z.betragText && !hinweise(z, zeilen).length
            && zeilen.some((x) => x.liste === 'rueckzahlung' && norm(x.zweck) === norm(z.name));
        // SMS-Wörter, deren Zweck ein fester Zweck oder eine Rückzahlung ist, stehen dort (ab 1.13.25)
        const zuZweck = (z) => z.liste === 'sms' && z.zweck && !hinweise(z, zeilen).length
            && zeilen.some((x) => (x.liste === 'zweck' || x.liste === 'rueckzahlung') && norm(eigenerZweck(x)) === norm(z.zweck));
        // Eigenanteile stehen bei ihrer Kategorie (ab 1.13.26)
        const zuKategorie = (z) => z.liste === 'eigenanteil' && !hinweise(z, zeilen).length
            && zeilen.some((x) => x.liste === 'kategorie' && norm(x.name) === norm(z.kategorie));
        const sichtbar = (nurHinweise.checked ? mitHinweis : zeilen).filter((z) => !zuRueckzahlung(z) && !zuZweck(z) && !zuKategorie(z) && !zuPosten(z));
        // Ab 1.13.29 (Wunsch der Person, 10.12.2026): drei Blöcke passend zum Formular.
        // Posten = feste Zwecke mit allem, was dazugehört; Kategorien kurz nebeneinander; der Rest nur, wenn es ihn gibt.
        const sortiert = (liste) => liste.sort((a, b) => vergleiche(a.name || a.kategorie, b.name || b.kategorie));
        const posten = sortiert(sichtbar.filter((z) => z.liste === 'zweck'));
        const kategorien = sortiert(sichtbar.filter((z) => z.liste === 'kategorie'));
        const rest = sortiert(sichtbar.filter((z) => z.liste !== 'zweck' && z.liste !== 'kategorie'));
        const block = (titel, inhalt, notiz) => listeBox.append(el('section', { class: 'karte finanz-einst-gruppe' }, [
            el('h2', { text: titel }), notiz ? el('p', { class: 'leise klein', text: notiz }) : null, inhalt
        ]));
        if (posten.length || !nurHinweise.checked) {
            block('Posten (' + posten.length + ')', posten.length ? el('ul', { class: 'finanz-einst-zeilen' }, posten.map((z) => zeile(z, zeilen)))
                : el('p', { class: 'leise klein', text: 'Noch keine. Tippe auf „+ Neu“.' }));
        }
        if (kategorien.length || !nurHinweise.checked) {
            const hinweisZeilen = [];
            const chips = kategorien.map((z) => {
                const h = hinweise(z, zeilen);
                h.forEach((t) => hinweisZeilen.push(el('p', { class: 'finanz-einst-hinweis klein', text: '⚠ ' + z.name + ': ' + t })));
                const a = anteilZeile(z, zeilen);
                const text = z.name + (a ? ' · ' + (a.betrag !== null ? euro(a.betrag) : a.betragText) : '');
                return el('button', { class: 'finanz-einst-chip' + (h.length ? ' hat-hinweis' : ''), text, attrs: { type: 'button' }, on: { click: () => zeigeForm(z) } });
            });
            block('Kategorien (' + kategorien.length + ')', el('div', {}, [el('div', { class: 'finanz-einst-chips' }, chips), ...hinweisZeilen]),
                kategorien.length ? 'Betrag dahinter = dein Anteil.' : '');
        }
        if (rest.length) {
            block('Noch zuordnen (' + rest.length + ')', el('ul', { class: 'finanz-einst-zeilen' }, rest.map((z) => zeile(z, zeilen))),
                'Gehört zu keinem Posten. Antippen und ergänzen, oder beim passenden Posten eintragen und hier löschen.');
        }
    }

    // --- Formular in einem Fenster: neu (z = null) oder ändern ---
    function zeigeForm(z) {
        const formStatus = el('p', { class: 'meldung', attrs: { role: 'status', 'aria-live': 'polite' } });
        const alle = zeilen || [];
        const art = el('select', { attrs: { id: 'finanz-einst-art' } }, Object.entries(ARTEN).map(([wert, a]) => el('option', { text: a.titel, attrs: { value: wert } })));
        art.value = z && ARTEN[z.liste] ? z.liste : (z ? '' : 'zweck');
        if (!art.value) art.prepend(el('option', { text: 'Bitte wählen', attrs: { value: '' } }));
        if (!art.value) art.value = '';
        const erklaerung = el('p', { class: 'leise klein' });

        const name = el('input', { attrs: { id: 'finanz-einst-name', type: 'text', maxlength: 100, autocomplete: 'off' } });
        name.value = z ? z.name : '';
        const kategorie = auswahlFeld({ id: 'finanz-einst-kategorie', maxlength: 40, placeholder: 'wählen oder eintippen', eintraege: alle.filter((x) => x.liste === 'kategorie').map((x) => x.name) });
        kategorie.feld.value = z ? z.kategorie : '';
        const zweck = auswahlFeld({ id: 'finanz-einst-zweck', maxlength: 100, placeholder: 'wählen oder eintippen', eintraege: alle.filter((x) => x.liste === 'zweck').map((x) => x.name) });
        zweck.feld.value = z ? z.zweck : '';
        const betrag = el('input', { attrs: { id: 'finanz-einst-betrag', type: 'number', inputmode: 'decimal', step: '0.01', min: '0', placeholder: '0,00' } });
        betrag.value = z && z.betrag !== null ? String(z.betrag) : '';
        const gewaehlt = (z && monateAus(z.monate)) || [];
        const monatsHaken = MONATE.map((m, i) => el('input', { attrs: { id: 'finanz-einst-m' + (i + 1), type: 'checkbox', value: String(i + 1), checked: gewaehlt.includes(i + 1) } }));
        const monate = el('fieldset', { class: 'finanz-einst-monate' }, [
            el('legend', { text: feldName('zweck', 'monate') }),
            ...MONATE.map((m, i) => el('label', { attrs: { for: 'finanz-einst-m' + (i + 1) } }, [monatsHaken[i], el('span', { text: m.slice(0, 3) })]))
        ]);

        const smsFeld = el('input', { attrs: { id: 'finanz-einst-sms', type: 'text', maxlength: 500, autocomplete: 'off', placeholder: 'zum Beispiel HAENDLER X.' } });
        const smsAnfang = z ? smsWoerter(z, alle).map((x) => x.name).join(', ') : '';
        smsFeld.value = smsAnfang;

        const anteilFeld = el('input', { attrs: { id: 'finanz-einst-anteil', type: 'number', inputmode: 'decimal', step: '0.01', min: '0', placeholder: '0,00' } });
        const altAnteil = z && z.liste === 'kategorie' ? anteilZeile(z, alle) : null;
        anteilFeld.value = altAnteil && altAnteil.betrag !== null ? String(altAnteil.betrag) : '';

        // Ab 1.13.32: je Person eine Zeile, Name mit Vorschlägen aus den vorhandenen Rückzahlungen, dazu ihre SMS-Wörter
        const altPersonen = z ? personenVon(z, alle) : [];
        const namenVorschlag = [...new Set(alle.filter((x) => x.liste === 'rueckzahlung' && x.name).map((x) => x.name))].sort(vergleiche);
        const personenListe = el('div', { class: 'finanz-einst-personen-liste' });
        const personenZeilen = [];
        let personNr = 0;
        function personZeile(name = '', woerter = '', soll = null) {
            const id = 'finanz-einst-p' + (personNr++);
            const nameFeld = auswahlFeld({ id, maxlength: 60, placeholder: 'Name wählen oder eintippen', eintraege: namenVorschlag });
            nameFeld.feld.value = name;
            nameFeld.feld.setAttribute('aria-label', 'Name');
            const sms = el('input', { class: 'finanz-einst-person-sms', attrs: { id: id + '-sms', type: 'text', maxlength: 500, autocomplete: 'off', placeholder: 'SMS-Wörter, mit Komma', 'aria-label': 'SMS-Wörter dieser Person' } });
            sms.value = woerter;
            // Ab 1.13.34: Soll-Betrag je Person, damit die App bei gleichem SMS-Wort den passenden Zweck wählt
            const betragFeld = el('input', { attrs: { id: id + '-betrag', type: 'number', inputmode: 'decimal', step: '0.01', min: '0', placeholder: '€', 'aria-label': 'Soll-Betrag dieser Person (€)' } });
            betragFeld.value = soll !== null && soll !== undefined ? String(soll) : '';
            const eintrag = { nameFeld, sms, betragFeld, box: null };
            const weg = el('button', {
                class: 'knopf knopf-zweit finanz-einst-weg', text: '×', attrs: { type: 'button', 'aria-label': 'Person entfernen' },
                on: { click: () => { eintrag.box.remove(); personenZeilen.splice(personenZeilen.indexOf(eintrag), 1); } }
            });
            eintrag.box = el('div', { class: 'finanz-einst-person' }, [nameFeld.box, betragFeld, weg, sms]);
            personenZeilen.push(eintrag);
            personenListe.append(eintrag.box);
            return eintrag;
        }
        altPersonen.forEach((x) => personZeile(x.name, smsWoerter(x, alle).map((w) => w.name).join(', '), x.betrag));
        const personenBox = el('div', { class: 'finanz-einst-personen', attrs: { role: 'group', 'aria-labelledby': 'finanz-einst-personen-titel' } }, [
            personenListe,
            el('button', { class: 'knopf knopf-zweit', text: '+ Person', attrs: { type: 'button' }, on: { click: () => personZeile().nameFeld.feld.focus() } })
        ]);

        // Ab 1.13.50: „gilt ab“, sichtbar nur beim Ändern, wenn sich ein Betrag geändert hat
        const heute = new Date();
        const jetztMonat = heute.getFullYear() * 12 + heute.getMonth();
        const giltAb = el('select', { attrs: { id: 'finanz-einst-gilt' } }, [
            ...Array.from({ length: 25 }, (_, i) => jetztMonat + 6 - i).map((m) => el('option', {
                text: 'ab ' + MONATE[m % 12] + ' ' + Math.floor(m / 12), attrs: { value: Math.floor(m / 12) + '-' + String((m % 12) + 1).padStart(2, '0'), selected: m === jetztMonat }
            })),
            el('option', { text: 'für alle Monate (Tippfehler berichtigen)', attrs: { value: '' } })
        ]);
        const giltBox = el('div', { class: 'finanz-einst-gilt' }, [
            el('label', { text: 'Neuer Betrag gilt', attrs: { for: 'finanz-einst-gilt' } }), giltAb,
            el('p', { class: 'leise klein', text: !kannGiltAb ? 'Für „gilt ab“ bitte die neue Code.gs im Finanz-Skript bereitstellen (Neue Version). Bis dahin gilt der neue Betrag für alle Monate.'
                : 'Davor zählt weiter der alte Betrag. Zieht jemand aus, den Betrag leeren statt die Person zu entfernen, dann bleiben offene Beträge stehen.' })
        ]);
        giltAb.disabled = !kannGiltAb;
        const zahl = (t) => (t === '' || t === null || t === undefined ? 0 : Number(t));
        function betragGeaendert() {
            if (!z || !['zweck', 'rueckzahlung'].includes(art.value) || art.value !== z.liste) return false;
            if (zahl(betrag.value) !== zahl(z.betrag)) return true;
            return art.value === 'zweck' && personenZeilen.some((x) => {
                const war = altPersonen.find((y) => norm(y.name) === norm(x.nameFeld.feld.value));
                return zahl(x.betragFeld.value) !== zahl(war ? war.betrag : null);
            });
        }
        const zeigeGilt = () => { giltBox.hidden = !betragGeaendert(); };
        const alteTexte = z ? [[z.name, frueherText(eigenerZweck(z))], ...altPersonen.map((x) => [x.name, frueherText(x.zweck)])].filter(([, t]) => t) : [];

        // Je Feld: Beschriftung und Eingabe; sichtbar nur, wenn das Feld für die Art zählt
        const felder = {
            name: [el('label', { attrs: { for: 'finanz-einst-name' } }), name],
            kategorie: [el('label', { attrs: { for: 'finanz-einst-kategorie' } }), kategorie.box],
            zweck: [el('label', { attrs: { for: 'finanz-einst-zweck' } }), zweck.box],
            betrag: [el('label', { attrs: { for: 'finanz-einst-betrag' } }), betrag],
            monate: [monate],
            personen: [el('label', { attrs: { id: 'finanz-einst-personen-titel' } }), personenBox],
            sms: [el('label', { attrs: { for: 'finanz-einst-sms' } }), smsFeld],
            anteil: [el('label', { attrs: { for: 'finanz-einst-anteil' } }), anteilFeld]
        };
        const alt = z ? hinweise(z, alle).filter((t) => t.startsWith('Spalte „')) : [];
        const altHinweis = el('p', { class: 'finanz-einst-hinweis klein', text: alt.length ? '⚠ ' + alt.join(' ') : '' });
        altHinweis.hidden = !alt.length;
        function artGewechselt() {
            const a = ARTEN[art.value];
            erklaerung.textContent = a ? a.erklaerung : '';
            for (const [f, teile] of Object.entries(felder)) {
                const sichtbar = Boolean(a && a.felder.includes(f));
                teile.forEach((t) => { t.hidden = !sichtbar; });
                if (sichtbar && teile[0].tagName === 'LABEL') teile[0].textContent = feldName(art.value, f) + (a.pflicht.includes(f) ? ' *' : '');
            }
        }
        art.addEventListener('change', () => { artGewechselt(); zeigeGilt(); });
        artGewechselt();
        zeigeGilt();

        const speichern = el('button', { class: 'knopf knopf-bereich', text: 'Speichern', attrs: { type: 'submit' } });
        const loeschen = z ? el('button', { class: 'knopf knopf-zweit', text: 'Löschen', attrs: { type: 'button' }, on: { click: () => entfernen() } }) : null;
        const abbrechen = el('button', { class: 'knopf knopf-zweit', text: 'Abbrechen', attrs: { type: 'button' }, on: { click: () => dialog.close() } });
        const knoepfe = [speichern, loeschen, abbrechen].filter(Boolean);
        const altWerte = z ? { liste: z.liste, name: z.name, kategorie: z.kategorie, zweck: z.zweck } : null;

        async function senden(action, werte) {
            if (sendet) return null;
            sendet = true;
            knoepfe.forEach((k) => { k.disabled = true; });
            formStatus.textContent = 'Sende …';
            try {
                const d = await api('finanzen', action, werte);
                formStatus.textContent = '';
                return d;
            } catch (e) {
                formStatus.textContent = 'NICHT gespeichert: ' + e.message;
                if (e.code === 'geaendert') laden();
                return null;
            } finally {
                sendet = false;
                knoepfe.forEach((k) => { k.disabled = false; });
            }
        }

        function fertig(d, text, zusatz) {
            if (Array.isArray(d.zeilen)) merke(d);
            dialog.close();
            zeigeGespeichert(text, zusatz);
            zeigeListe();
            beiAenderung();
        }

        async function absenden(ev) {
            ev.preventDefault();
            const a = ARTEN[art.value];
            if (!a) { formStatus.textContent = 'Bitte eine Art wählen.'; art.focus(); return; }
            const eintrag = {
                liste: art.value,
                name: name.value.trim(),
                kategorie: kategorie.feld.value.trim(),
                zweck: zweck.feld.value.trim(),
                betrag: betrag.value === '' ? null : Number(betrag.value),
                monate: monatsHaken.filter((h) => h.checked).map((h) => Number(h.value))
            };
            if (a.felder.includes('personen')) {
                eintrag.personen = personenZeilen.map((x) => ({
                    name: x.nameFeld.feld.value.trim(),
                    betrag: x.betragFeld.value === '' ? null : Number(x.betragFeld.value),
                    sms: x.sms.value.split(',').map((w) => w.trim()).filter(Boolean).slice(0, 20)
                })).filter((x) => x.name).slice(0, 20);
                if (eintrag.personen.length && !eintrag.kategorie) { formStatus.textContent = 'Für Rückzahlungen bitte eine Kategorie wählen.'; return; }
            }
            if (kannGiltAb && betragGeaendert()) eintrag.giltAb = giltAb.value;
            if (a.felder.includes('anteil')) {
                eintrag.anteil = anteilFeld.value === '' ? null : Number(anteilFeld.value);
                if (eintrag.anteil !== null && !(eintrag.anteil >= 0)) { formStatus.textContent = 'Bitte einen Anteil ab 0 eingeben.'; anteilFeld.focus(); return; }
            }
            // Suchwörter nur mitschicken, wenn sie für die Art zählen und sich etwas geändert hat (oder der Zweck umbenannt wurde)
            if (a.felder.includes('sms') && (smsFeld.value !== smsAnfang || smsAnfang)) {
                eintrag.sms = smsFeld.value.split(',').map((w) => w.trim()).filter(Boolean).slice(0, 20);
            }
            const leer = { name: !eintrag.name, kategorie: !eintrag.kategorie, zweck: !eintrag.zweck, betrag: eintrag.betrag === null, monate: false };
            const fehlt = a.pflicht.find((f) => leer[f]);
            if (fehlt) { formStatus.textContent = 'Bitte ausfüllen: ' + feldName(art.value, fehlt) + '.'; return; }
            if (eintrag.betrag !== null && !(eintrag.betrag >= 0)) { formStatus.textContent = 'Bitte einen Betrag ab 0 eingeben.'; betrag.focus(); return; }
            const d = await senden('einstellungSpeichern', { zeile: z ? z.zeile : 0, alt: altWerte, eintrag });
            if (d) fertig(d, z ? 'Geändert' : 'Gespeichert', eintrag.name || eintrag.kategorie);
        }

        async function entfernen() {
            const mit = altPersonen.length ? ' Die Rückzahlungen von ' + altPersonen.map((x) => x.name).join(', ') + ' fallen mit weg.' : '';
            if (!confirm(mit ? 'Diesen Zweck löschen?' + mit : z.liste === 'rueckzahlung' ? 'Diese Rückzahlung löschen? Ihr Zweck verschwindet mit aus der Auswahl beim Buchen.' : 'Diese Zeile im Sheet löschen?')) return;
            const d = await senden('einstellungLoeschen', { zeile: z.zeile, alt: altWerte });
            if (d) fertig(d, 'Gelöscht', z.name || z.kategorie);
        }

        leeren(dialog);
        dialog.append(el('div', { class: 'besitz-dialog-inhalt' }, [
            el('div', { class: 'form-kopf' }, [
                el('h2', { text: z ? 'Ändern' : 'Neu', attrs: { id: 'finanz-einst-titel' } }),
                el('button', { class: 'form-zu', text: '×', attrs: { type: 'button', 'aria-label': 'Schließen' }, on: { click: () => dialog.close() } })
            ]),
            el('form', { class: 'formular', attrs: { novalidate: true }, on: { submit: absenden, input: () => { zeigeGilt(); if (!sendet) formStatus.textContent = ''; } } }, [
                el('label', { text: 'Art', attrs: { for: 'finanz-einst-art' } }), art, erklaerung,
                ...Object.values(felder).flat(),
                giltBox,
                ...alteTexte.map(([n, t]) => el('p', { class: 'leise klein', text: 'Früher bei ' + n + ': ' + t + '.' })),
                altHinweis,
                el('div', { class: 'besitz-form-knoepfe' }, knoepfe),
                formStatus
            ])
        ]));
        if (!dialog.open) dialog.showModal();
        dialog.scrollTop = 0;
    }

    return { laden };
}
