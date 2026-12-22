// Reiter Finanzen: Kontostände und Buchen (Ausgabe, Einnahme, Umbuchung).
// Zwecke und Kategorien kommen aus dem Blatt „Einstellungen“ des Finanz-Sheets und werden nicht im Gerät gespeichert.
// Im Gerät liegen nur die zuletzt bekannten Kontostände (docs/STAND.md, Abschnitt 5).

import { el, leeren, heute, kalenderBeiKlick, euro } from '../ui/dom.js';
import { auswahlFeld } from '../ui/auswahl.js';
import { lesen, schreiben } from '../store.js';
import { api } from '../api.js';
import { zeigeGespeichert } from '../ui/overlay.js';
import { zumMonat } from './finanzen-preise.js';
import { auswertung } from './finanzen-auswertung.js';
import { smsBereich } from './finanzen-sms.js';
import { einstellungenBereich } from './finanzen-einstellungen.js';

// Konten wie im Finanz-Skript (KONTEN_). [Wert fürs Skript, Name in der Auswahl, Schlüssel in den Ständen, kurzer Name]
// Kreditkarte gibt es seit 9.11.2026 nicht mehr (Wunsch der Person): nicht mehr in den Ständen und beim Buchen.
// Das Blatt im Sheet bleibt mit den alten Buchungen stehen und zählt in „Analyse Monate“ weiter mit.
const KONTEN = [
    ['Konto', 'Konto (EC)', 'konto', 'Konto'],
    ['Paypal', 'PayPal', 'paypal', 'PayPal'],
    ['Portemonnaie', 'Portemonnaie (Bar)', 'portemonnaie', 'Bar'],
    ['Muenzglas', 'Münzglas', 'muenzglas', 'Münzen'],
    ['Pfandbons', 'Pfandbons', 'pfandbons', 'Pfand']
];

const norm = (t) => String(t == null ? '' : t).trim().toLowerCase();

export function render(container, ctx) {
    const status = el('p', { class: 'meldung', attrs: { role: 'status', 'aria-live': 'polite' } });
    let zwecke = [];
    let einstellungen = null;
    let auswertungAktuell = false; // nach einer Buchung beim nächsten Öffnen neu laden

    // --- Kontostände ---
    const gesamt = el('span', { class: 'finanz-gesamt-wert', text: '…' });
    const werte = {};
    const staende = el('div', { class: 'karte finanz-staende' }, [
        el('p', { class: 'finanz-gesamt' }, [gesamt, el('span', { class: 'leise', text: 'Vermögen aktuell' })]),
        el('dl', { class: 'finanz-konten' }, KONTEN.flatMap(([, , schl, kurz]) => {
            werte[schl] = el('dd', { text: '…' });
            return [el('div', {}, [el('dt', { text: kurz }), werte[schl]])];
        }))
    ]);

    function zeigeStaende(s) {
        if (!s || typeof s !== 'object') return;
        gesamt.textContent = euro(s.gesamt);
        // Grün, wenn das Vermögen positiv ist, rot, wenn negativ (Wunsch der Person)
        gesamt.classList.toggle('finanz-plus', Number(s.gesamt) > 0);
        gesamt.classList.toggle('finanz-minus', Number(s.gesamt) < 0);
        for (const [, , schl] of KONTEN) werte[schl].textContent = euro(s[schl]);
    }

    // --- Formular ---
    const konto = el('select', { attrs: { id: 'finanz-konto' } }, KONTEN.map(([wert, name]) => el('option', { text: name, attrs: { value: wert } })));
    const ziel = el('select', { attrs: { id: 'finanz-ziel' } }, KONTEN.map(([wert, name]) => el('option', { text: name, attrs: { value: wert } })));

    let datumManuell = false;
    const datum = kalenderBeiKlick(el('input', { attrs: { id: 'finanz-datum', type: 'date', value: heute(), autocomplete: 'off' }, on: { change: () => { datumManuell = true; } } }));
    const wiederDa = () => {
        if (!datum.isConnected) { document.removeEventListener('visibilitychange', wiederDa); return; }
        if (!document.hidden && !datumManuell) datum.value = heute();
    };
    document.addEventListener('visibilitychange', wiederDa);

    const betrag = el('input', { attrs: { id: 'finanz-betrag', type: 'number', inputmode: 'decimal', step: '0.01', min: '0', placeholder: '0,00' } });
    const split = el('input', { attrs: { id: 'finanz-split', type: 'checkbox' } });
    // Ab 1.13.40 (Wunsch der Person, 18.12.2026): „Ausgelegt“ = selbst bezahlt, das Geld kommt ganz zurück.
    // Steht wie „GETEILT“ in der Split-Spalte als „AUSGELEGT“ und zählt nicht als eigene Ausgabe. Nur eins von beiden geht.
    const ausgelegt = el('input', { attrs: { id: 'finanz-ausgelegt', type: 'checkbox' } });
    split.addEventListener('change', () => { if (split.checked) ausgelegt.checked = false; });
    ausgelegt.addEventListener('change', () => { if (ausgelegt.checked) split.checked = false; });

    const kategorie = auswahlFeld({ id: 'finanz-kategorie', maxlength: 40, placeholder: 'wählen oder eintippen' });
    // Zweck gewählt: Kategorie und Betrag setzen. Aus der Liste gewählt = überschreiben, getippt = nur leere Felder füllen.
    function zweckAnwenden(text, ueberschreiben) {
        const z = zwecke.find((x) => norm(x.name) === norm(text));
        if (!z) return;
        if (z.kategorie && (ueberschreiben || !kategorie.feld.value.trim())) kategorie.feld.value = z.kategorie;
        if (z.betrag != null && (ueberschreiben || betrag.value === '')) betrag.value = String(z.betrag);
    }
    const zweck = auswahlFeld({ id: 'finanz-zweck', maxlength: 100, placeholder: 'wählen oder eintippen', beiWahl: (t) => zweckAnwenden(t, true) });
    zweck.feld.addEventListener('change', () => zweckAnwenden(zweck.feld.value, false));

    const knopfAus = el('button', { class: 'knopf knopf-aus', text: 'Ausgabe', attrs: { type: 'button' }, on: { click: () => senden('aus') } });
    const knopfEin = el('button', { class: 'knopf knopf-ein', text: 'Einnahme', attrs: { type: 'button' }, on: { click: () => senden('ein') } });
    const knopfUmb = el('button', { class: 'knopf knopf-zweit', text: 'Umbuchung bestätigen', attrs: { type: 'button' }, on: { click: () => senden('umbuchung') } });
    const knoepfe = [knopfAus, knopfEin, knopfUmb];

    // --- Kontowecker-SMS (Etappe 9): Vorschlag ins Formular übernehmen, gebucht wird erst mit Ausgabe oder Einnahme ---
    let smsAktiv = null;
    const smsHinweisText = el('span');
    // Ab 1.13.34: Gehört das SMS-Wort zu mehreren Zwecken und passt kein Soll-Betrag, stehen die anderen Zwecke hier zur Wahl
    const smsWahl = el('span', { class: 'sms-wahl' });
    const smsHinweis = el('p', { class: 'sms-hinweis', attrs: { hidden: true } }, [
        smsHinweisText, smsWahl,
        el('button', { class: 'knopf knopf-zweit', text: 'Abbrechen', attrs: { type: 'button' }, on: { click: () => smsLoesen() } })
    ]);
    function smsLoesen() {
        smsAktiv = null;
        smsHinweis.hidden = true;
    }
    let beiSmsAnzahl = () => {};
    const sms = smsBereich((n) => beiSmsAnzahl(n), (eintrag, v) => {
        smsAktiv = eintrag;
        konto.value = 'Konto';
        datum.value = eintrag.datum;
        datumManuell = true;
        betrag.value = v ? String(v.betrag) : '';
        zweck.feld.value = v ? v.zweck : '';
        kategorie.feld.value = v ? v.kategorie : '';
        if (v) zweckAnwenden(v.zweck, false);
        split.checked = false;
        ausgelegt.checked = false;
        smsHinweisText.textContent = 'Aus SMS vom ' + eintrag.datum.split('-').reverse().join('.') +
            (v ? ': Vorschlag ' + (v.mode === 'aus' ? 'Ausgabe' : 'Einnahme') + '. Prüfen, dann buchen.' : ': bitte ausfüllen, dann buchen.');
        leeren(smsWahl);
        const andere = v && Array.isArray(v.andere) ? v.andere : [];
        if (andere.length) {
            smsHinweisText.textContent += ' Oder:';
            for (const a of andere) {
                smsWahl.append(el('button', {
                    class: 'knopf knopf-zweit', text: a.zweck, attrs: { type: 'button' },
                    on: { click: () => { zweck.feld.value = a.zweck; kategorie.feld.value = a.kategorie; zweckAnwenden(a.zweck, false); leeren(smsWahl); } }
                }));
            }
        }
        smsHinweis.hidden = false;
        status.textContent = '';
        zeigeModus('buchen');
        formular.scrollIntoView({ block: 'start', behavior: 'smooth' });
    });

    let sendet = false; // gegen Doppelbuchungen durch mehrfaches Tippen
    async function senden(mode) {
        if (sendet) return;
        const wert = Number(betrag.value);
        if (!isFinite(wert) || wert <= 0) {
            status.textContent = 'Bitte einen Betrag größer 0 eingeben.';
            betrag.focus();
            return;
        }
        if (mode === 'umbuchung' && konto.value === ziel.value) {
            status.textContent = 'Konto und Ziel sind gleich.';
            ziel.focus();
            return;
        }
        if (!/^\d{4}-\d{2}-\d{2}$/.test(datum.value)) {
            status.textContent = 'Bitte ein Datum wählen.';
            datum.focus();
            return;
        }

        sendet = true;
        knoepfe.forEach((k) => { k.disabled = true; });
        status.textContent = 'Speichere …';
        try {
            const s = await api('finanzen', 'buchen', {
                mode,
                reiter: konto.value,
                ziel: ziel.value,
                betrag: wert,
                zweck: zweck.feld.value.trim() || 'Transfer',
                kategorie: kategorie.feld.value.trim() || 'Allgemein',
                datum: datum.value,
                split: split.checked,
                ausgelegt: ausgelegt.checked,
                ...(smsAktiv ? { sms_id: smsAktiv.id } : {})
            });
            const ausSms = !!smsAktiv;
            if (smsAktiv) { sms.entfernen(smsAktiv.id); smsLoesen(); datumManuell = false; datum.value = heute(); }
            zeigeStaende(s);
            schreiben('kontostaende', s);
            // Felder leeren; Konto und Datum bleiben
            zweck.feld.value = '';
            kategorie.feld.value = '';
            betrag.value = '';
            split.checked = false;
            ausgelegt.checked = false;
            const art = mode === 'aus' ? 'Ausgabe' : mode === 'ein' ? 'Einnahme' : 'Umbuchung';
            status.textContent = '';
            zeigeGespeichert('Gespeichert', art + ' ' + euro(wert));
            auswertungAktuell = false;
            // Ab 1.13.40 (Wunsch der Person): Nach einer Buchung aus einer SMS zurück zu „SMS“, solange noch welche offen sind
            if (ausSms && sms.anzahl() > 0) zeigeModus('sms');
        } catch (e) {
            status.textContent = 'NICHT gespeichert: ' + e.message;
            if (e.code === 'erledigt') { smsLoesen(); sms.laden(); }
        } finally {
            sendet = false;
            knoepfe.forEach((k) => { k.disabled = false; });
        }
    }

    const formular = el('form', { class: 'formular finanz-formular', attrs: { novalidate: true }, on: { submit: (ev) => ev.preventDefault() } }, [
        smsHinweis,
        el('label', { text: 'Konto', attrs: { for: 'finanz-konto' } }), konto,
        el('label', { text: 'Datum', attrs: { for: 'finanz-datum' } }), datum,
        el('label', { text: 'Zweck', attrs: { for: 'finanz-zweck' } }), zweck.box,
        el('label', { text: 'Kategorie', attrs: { for: 'finanz-kategorie' } }), kategorie.box,
        el('label', { text: 'Betrag (€)', attrs: { for: 'finanz-betrag' } }),
        el('div', { class: 'finanz-betrag-zeile' }, [
            betrag,
            el('div', { class: 'finanz-split-haken' }, [
                el('label', { class: 'finanz-split', attrs: { for: 'finanz-split', title: 'Halb geteilt: zählt zur Hälfte' } }, [split, el('span', { text: 'Split' })]),
                el('label', { class: 'finanz-split', attrs: { for: 'finanz-ausgelegt', title: 'Ausgelegt: Geld kommt ganz zurück, zählt nicht als deine Ausgabe' } }, [ausgelegt, el('span', { text: 'Ausgelegt' })])
            ])
        ]),
        el('div', { class: 'finanz-knoepfe' }, [knopfAus, knopfEin]),
        status,
        el('div', { class: 'karte finanz-umbuchung' }, [
            el('label', { text: 'Umbuchung nach', attrs: { for: 'finanz-ziel' } }), ziel, knopfUmb
        ])
    ]);

    const neuLaden = el('button', { class: 'knopf knopf-zweit', text: 'Erneut laden', attrs: { type: 'button' }, on: { click: () => laden() } });
    neuLaden.hidden = true;

    // Umschalter Buchen / SMS / Auswertung (wie bei Tracking und Döner).
    // „SMS“ (offene Kontowecker-SMS, „Noch zuordnen“) ist ein eigener Umschalter am Handy und auf schmalen Bildschirmen;
    // auf breiten Bildschirmen steht die Liste rechts neben dem Formular (css/components.css). So passt „Buchen“ weiter auf einen Bildschirm.
    const haupt = el('div', { class: 'finanz-haupt' }, [staende, formular, neuLaden]);
    const buchenBox = el('div', { attrs: { id: 'finanz-buchen', 'data-modus': 'buchen' } }, [haupt, sms.box]);
    const auswertungBox = el('div', { attrs: { id: 'finanz-auswertung', hidden: true } });
    let auswertungTeil = null;
    // Einstellungen (ab 1.13.21): Blatt „Einstellungen“ in der App bearbeiten. Nach jeder Änderung Formular und Auswertung neu laden.
    const einstBox = el('div', { attrs: { id: 'finanz-einstellungen', hidden: true } });
    let einstTeil = null;
    const ansichtKnoepfe = [['Buchen', 'buchen', 'finanz-buchen'], ['SMS', 'sms', 'sms-karte'], ['Auswertung', 'auswertung', 'finanz-auswertung']].map(([text, modus, ziel], i) => {
        const b = el('button', {
            class: 'ansicht' + (modus === 'sms' ? ' ansicht-sms' : ''), text,
            attrs: { type: 'button', 'aria-pressed': i === 0 ? 'true' : 'false', 'aria-controls': ziel },
            on: { click: () => { zeigeModus(modus); if (modus === 'sms') sms.laden(); } }
        });
        return [b, modus];
    });
    // Zahnrad rechts über dem Bereich (Wunsch der Person, 10.12.2026): öffnet die Einstellungen, nochmal tippen geht zurück zu „Buchen“
    const zahnrad = el('button', {
        class: 'knopf knopf-zweit finanz-zahnrad',
        attrs: { type: 'button', 'aria-label': 'Einstellungen', title: 'Einstellungen', 'aria-pressed': 'false', 'aria-controls': 'finanz-einstellungen' },
        on: { click: () => zeigeModus(zahnrad.getAttribute('aria-pressed') === 'true' ? 'buchen' : 'einstellungen') }
    }, [el('span', { class: 'reiter-symbol', attrs: { 'data-symbol': 'einstellungen', 'aria-hidden': 'true' } })]);
    ansichtKnoepfe.push([zahnrad, 'einstellungen']);
    const smsKnopf = ansichtKnoepfe[1][0];
    smsKnopf.hidden = true;
    function zeigeModus(modus) {
        ansichtKnoepfe.forEach(([k, m]) => k.setAttribute('aria-pressed', m === modus ? 'true' : 'false'));
        buchenBox.hidden = modus === 'auswertung' || modus === 'einstellungen';
        auswertungBox.hidden = modus !== 'auswertung';
        einstBox.hidden = modus !== 'einstellungen';
        if (modus === 'einstellungen') {
            if (!einstTeil) einstTeil = einstellungenBereich(einstBox, () => { auswertungAktuell = false; laden(); });
            einstTeil.laden();
            return;
        }
        if (modus !== 'auswertung') buchenBox.dataset.modus = modus;
        if (modus !== 'auswertung' || auswertungAktuell) return;
        auswertungAktuell = true;
        if (auswertungTeil) auswertungTeil.neuLaden();
        else auswertungTeil = auswertung(auswertungBox, () => einstellungen);
    }
    // Offene SMS neu laden, wenn die Seite wieder sichtbar wird, und alle 5 Minuten, solange sie offen ist
    // (sonst bliebe am PC eine SMS stehen, die am Handy schon erledigt ist). Endet, sobald der Reiter verlassen wird.
    const smsFrisch = () => {
        if (!buchenBox.isConnected) {
            document.removeEventListener('visibilitychange', smsFrisch);
            clearInterval(smsUhr);
            return;
        }
        if (!document.hidden) sms.laden();
    };
    document.addEventListener('visibilitychange', smsFrisch);
    const smsUhr = setInterval(smsFrisch, 5 * 60 * 1000);

    // Anzahl offener SMS am Umschalter; ohne offene SMS verschwindet er
    beiSmsAnzahl = (n) => {
        smsKnopf.textContent = 'SMS (' + n + ')';
        smsKnopf.hidden = n === 0;
        if (n === 0 && buchenBox.dataset.modus === 'sms' && !buchenBox.hidden) zeigeModus('buchen');
    };

    container.append(el('h1', { class: 'bereich-titel titel-mit-emoji' }, [
        el('span', { class: 'titel-emoji', text: '💶', attrs: { 'aria-hidden': 'true' } }),
        el('span', { text: ctx.bereich.titel })
    ]), el('div', { class: 'finanz-ansichten-zeile' }, [
        el('div', { class: 'ansichten', attrs: { 'data-unterreiter': true } }, ansichtKnoepfe.filter(([b]) => b !== zahnrad).map(([b]) => b)), zahnrad
    ]), buchenBox, auswertungBox, einstBox);

    // Zuletzt bekannte Stände sofort zeigen, dann frisch laden
    zeigeStaende(lesen('kontostaende'));

    async function laden() {
        try {
            const [s, e] = await Promise.all([api('finanzen', 'stats'), api('finanzen', 'einstellungen')]);
            zeigeStaende(s);
            schreiben('kontostaende', s);
            einstellungen = e;
            const jetzt = new Date();
            zwecke = zumMonat(e, jetzt.getFullYear() * 12 + jetzt.getMonth()).zwecke;
            zweck.setzeEintraege(zwecke.map((z) => z.name));
            kategorie.setzeEintraege(Array.isArray(e.kategorien) ? e.kategorien : []);
            sms.laden(Array.isArray(e.smsWoerter) ? e.smsWoerter : []);
            if (!neuLaden.hidden) { neuLaden.hidden = true; status.textContent = ''; }
        } catch (err) {
            status.textContent = 'Laden fehlgeschlagen: ' + err.message;
            neuLaden.hidden = false;
        }
    }
    laden();
}
