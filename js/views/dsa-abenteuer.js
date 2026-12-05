// Pen & Paper, ab 0.6.8 (Wunsch der Person, 31.10.2026): Ansichten „Abenteuer“ und „DM“.
// Abenteuer: alle gespielten Abenteuer (ab 1.13.12), darin Sessions mit Datum und kurzem Text; wer dabei war und wer gemastert hat.
// Der Link für einen Bogen zeigt die Abenteuer, bei denen er dabei war (nur lesen).
// DM: ein Textfeld „Abenteuerideen“ und Abenteuer, die die Person leitet (Titel, Text, Haken „abgeschlossen“).
// DM-Inhalte gibt das Skript nie über den geteilten Link heraus.
// Ab 0.6.9: Bilder je gespieltem Abenteuer (Wunsch der Person, 1.11.2026), auch im geteilten Link zu sehen.
// Ab 1.13.8: Im Gruppen-Link (#/pnp/…) darf jede Person Abenteuer, Sessions und Bilder anlegen, ändern und löschen (h.abSchreiben).
// Ab 1.13.9: Im Abenteuer stehen auch die Änderungen am Verlauf, die zu ihm gehören (h.verlaufZeile).
// h = Helfer aus js/views/dsa.js: daten, nurLesen, abSchreiben, verlaufZeile, karte, oeffneDialog, senden, formKnoepfe, textFeld, feld, dialog, zeigeAlles, datumText,
//     offen, holeBild (lädt ein Bild nach), jetzt (die aktuellen Daten nach dem Senden)

import { el, heute, kalenderBeiKlick } from '../ui/dom.js';
import { zeigeGespeichert } from '../ui/overlay.js';
import { verkleinereBild } from '../ui/bild.js';
import { auswahlFeld } from '../ui/auswahl.js';

const MAX_ATEXT = 10000;
const MAX_STEXT = 3000;

const status = () => el('p', { class: 'meldung', attrs: { role: 'status', 'aria-live': 'polite' } });
// Filter nach Jahr in der Ansicht Abenteuer (ab 1.13.12), nur im Arbeitsspeicher; '' = alle Jahre
let jahrFilter = '';

// --- Gespielte Abenteuer (alle) ---
export function abenteuerAnsicht(h) {
    const { daten } = h;
    // Nur ansehen (geteilter Bogen) oder auch ändern (mit Passwort, Gruppen-Link)
    const nurLesen = !h.abSchreiben;
    const sessionsVon = (a) => daten.sessions.filter((s) => s.abenteuer_id === a.id)
        .sort((x, y) => (x.datum < y.datum ? 1 : x.datum > y.datum ? -1 : 0));
    // Ab 1.13.12 (Wunsch der Person, 5.12.2026): alle gespielten Abenteuer, nicht nur die des gewählten Bogens.
    // Datum eines Abenteuers = sein eigenes Datum oder die letzte Session, je nachdem, was später ist.
    const datumCache = new Map();
    const datumVon = (a) => {
        if (!datumCache.has(a.id)) datumCache.set(a.id, [a.datum || '', ...sessionsVon(a).map((x) => x.datum)].reduce((m, d) => (d > m ? d : m), ''));
        return datumCache.get(a.id);
    };
    // Ab 1.13.14 (Wunsch der Person): erst die Abenteuer mit Datum, das neueste oben; die ohne Datum danach
    const alle = daten.abenteuer.filter((a) => a.art === 'spieler')
        .sort((x, y) => {
            const dx = datumVon(x), dy = datumVon(y);
            return dx < dy ? 1 : dx > dy ? -1 : x.titel.localeCompare(y.titel, 'de');
        });
    const jahre = [...new Set(alle.map((a) => datumVon(a).slice(0, 4)).filter(Boolean))].sort().reverse();
    if (jahrFilter && !jahre.includes(jahrFilter)) jahrFilter = '';
    const sortiert = jahrFilter ? alle.filter((a) => datumVon(a).startsWith(jahrFilter)) : alle;
    // Kampagne (ab 1.13.11, freiwillig): Abenteuer einer Kampagne stehen zusammen unter ihrem Namen.
    // Ab 1.13.14 steht die Kampagne dort, wo ihr neuestes Abenteuer nach Datum stünde; Abenteuer ohne Kampagne bleiben an ihrem Platz.
    const rangK = (a) => sortiert.findIndex((x) => (a.kampagne ? x.kampagne === a.kampagne : x === a));
    const liste = sortiert.map((a, i) => ({ a, i })).sort((x, y) => rangK(x.a) - rangK(y.a) || x.i - y.i).map(({ a }) => a);
    let letzteKampagne = '';
    let gruppe = null;
    const teile = [];
    const jahrWahl = jahre.length ? el('select', { attrs: { id: 'dsa-ab-jahr', 'aria-label': 'Jahr' }, on: { change: () => { jahrFilter = jahrWahl.value; h.zeigeAlles(); } } }, [
        el('option', { text: 'Alle Jahre', attrs: { value: '' } }), ...jahre.map((j) => el('option', { text: j, attrs: { value: j } }))
    ]) : null;
    if (jahrWahl) jahrWahl.value = jahrFilter;
    teile.push(el('div', { class: 'dsa-ab-kopf' }, [
        jahrWahl,
        nurLesen ? null : el('button', { class: 'knopf knopf-bereich', text: '+ Abenteuer', attrs: { type: 'button' }, on: { click: () => zeigeAbenteuerForm(h, null) } })
    ].filter(Boolean)));
    if (!liste.length) {
        teile.push(el('p', { class: 'leise', text: jahrFilter ? 'Keine Abenteuer in ' + jahrFilter + '.' : nurLesen ? 'Noch keine Abenteuer.' : 'Noch kein Abenteuer. Lege mit „+ Abenteuer“ das erste an.' }));
    }
    liste.forEach((a) => {
        // Ab 1.13.14: eine Kampagne ist ein eingerahmter Block mit Überschrift; Abenteuer ohne Kampagne stehen ohne Überschrift dazwischen
        if ((a.kampagne || '') !== letzteKampagne) {
            letzteKampagne = a.kampagne || '';
            gruppe = a.kampagne ? el('div', { class: 'dsa-kampagne-gruppe' }, [el('h3', { class: 'dsa-gruppe dsa-kampagne', text: 'Kampagne: ' + a.kampagne })]) : null;
            if (gruppe) teile.push(gruppe);
        }
        const sessions = sessionsVon(a);
        const inhalt = [];
        const wer = dabeiText(h, a);
        if (wer) inhalt.push(el('p', { class: 'leise dsa-ab-dabei', text: 'Dabei: ' + wer }));
        if (a.meister) inhalt.push(el('p', { class: 'leise dsa-ab-dabei', text: 'Gemastert: ' + a.meister }));
        if (a.text) inhalt.push(el('p', { class: 'dsa-notiz dsa-ab-text', text: a.text }));
        const fotos = Array.isArray(a.bilder) ? a.bilder : [];
        if (fotos.length) inhalt.push(bilderLeiste(h, a, fotos));
        // Ab 1.13.9: Änderungen an Geld, LeP, AP … dieses Abenteuers stehen unter der Session ihres Tages (nur mit Passwort; der Gruppen-Link hat keinen Verlauf)
        const bogenVon = (v) => daten.boegen.find((b) => b.id === v.bogen_id) || { zaehler: [] };
        const mehrere = daten.boegen.length > 1;
        const zeile = (v) => h.verlaufZeile(bogenVon(v), v, false, mehrere);
        const aenderungen = daten.verlauf.filter((v) => v.abenteuer_id === a.id)
            .sort((x, y) => ((y.tag || '') + y.datum).localeCompare((x.tag || '') + x.datum));
        const amTag = (tag) => aenderungen.filter((v) => v.tag === tag);
        // Ab 1.13.13 (Wunsch der Person, 5.12.2026): „+ Session“ steht im Abenteuer über den Sessions, nicht mehr in der Kopfleiste
        if (!nurLesen) {
            inhalt.push(el('div', { class: 'dsa-ab-session-neu' }, [
                el('button', { class: 'knopf knopf-zweit dsa-klein', text: '+ Session', attrs: { type: 'button', 'aria-label': 'Neue Session bei ' + a.titel }, on: { click: () => zeigeSessionForm(h, a, null) } })
            ]));
        }
        if (sessions.length) {
            inhalt.push(el('ol', { class: 'dsa-sessions' }, sessions.map((s) => {
                const kinder = [el('span', { class: 'dsa-notiz dsa-session-text', text: s.text || '–' }), el('span', { class: 'dsa-session-datum', text: h.datumText(s.datum, true) })];
                const dazu = amTag(s.datum);
                return el('li', {}, [nurLesen ? el('div', { class: 'dsa-session' }, kinder)
                    : el('button', { class: 'dsa-session dsa-session-knopf', attrs: { type: 'button', 'aria-label': 'Session vom ' + h.datumText(s.datum, true) + ' bearbeiten' }, on: { click: () => zeigeSessionForm(h, a, s) } }, kinder),
                dazu.length ? el('ul', { class: 'dsa-verlauf-liste dsa-session-verlauf' }, dazu.map(zeile)) : null].filter(Boolean));
            })));
        } else if (!a.datum) {
            inhalt.push(el('p', { class: 'leise', text: 'Noch keine Session.' }));
        }
        // Änderungen an einem Tag ohne Session (zum Beispiel Session später gelöscht)
        const ohne = aenderungen.filter((v) => !sessions.some((s) => s.datum === v.tag));
        if (ohne.length) {
            inhalt.push(el('h3', { class: 'dsa-gruppe', text: sessions.length ? 'Weitere Änderungen' : 'Verlauf' }), el('ul', { class: 'dsa-verlauf-liste' }, ohne.map(zeile)));
        }
        if (!nurLesen) {
            const st = status();
            const datei = el('input', { class: 'unsichtbar', attrs: { id: 'dsa-ab-bild-' + a.id, type: 'file', accept: 'image/*', multiple: true, tabindex: '-1', 'aria-hidden': 'true' } });
            datei.addEventListener('change', () => ladeHoch(h, a, [...datei.files], st, knoepfe));
            const knoepfe = [
                el('button', { class: 'knopf knopf-zweit dsa-klein', text: '✎ Abenteuer bearbeiten', attrs: { type: 'button' }, on: { click: () => zeigeAbenteuerForm(h, a) } }),
                el('button', { class: 'knopf knopf-zweit dsa-klein', text: '🖼 Bild anhängen', attrs: { type: 'button' }, on: { click: () => datei.click() } })
            ];
            inhalt.push(el('div', { class: 'dsa-ab-knoepfe' }, [...knoepfe, datei]), st);
        }
        const d = datumVon(a);
        // Ab 1.13.13: rechts in der Kopfleiste steht das Datum (eigenes Datum oder letzte Session) statt „+“ und Anzahl
        (gruppe || { append: (k) => teile.push(k) }).append(h.karte('ab-' + a.id, a.titel, null, inhalt, d ? h.datumText(d, true) : '', titelBild(h, a, fotos)));
    });
    return teile;
}

// Titelbild (ab 1.13.14, Wunsch der Person): das erste Bild klein vorn in der zugeklappten Kopfleiste
function titelBild(h, a, fotos) {
    if (!fotos.length) return null;
    const bild = el('img', { class: 'dsa-ab-titelbild', attrs: { alt: '', hidden: true, loading: 'lazy' } });
    h.holeBild(fotos[0]).then((adresse) => { bild.src = adresse; bild.hidden = false; }).catch(() => {});
    return bild;
}

// Vorschaubilder eines Abenteuers. Tipp zeigt das Bild groß (mit Passwort auch „Bild entfernen“).
function bilderLeiste(h, a, fotos) {
    return el('div', { class: 'dsa-ab-bilder' }, fotos.map((id, i) => {
        const bild = el('img', { attrs: { alt: 'Bild ' + (i + 1) + ' zu ' + a.titel, hidden: true, loading: 'lazy' } });
        const text = el('span', { class: 'leise', text: '…' });
        h.holeBild(id)
            .then((adresse) => { bild.src = adresse; bild.hidden = false; text.remove(); })
            .catch(() => { text.textContent = '⚠'; text.title = 'Bild nicht geladen'; });
        return el('button', {
            class: 'dsa-ab-bild', attrs: { type: 'button', 'aria-label': 'Bild ' + (i + 1) + ' groß zeigen' },
            on: { click: () => { if (!bild.hidden) zeigeGross(h, a, id, bild.src, i, fotos.length); } }
        }, [bild, text]);
    }));
}

function zeigeGross(h, a, id, src, i, n) {
    const st = status();
    const zu = el('button', { class: 'knopf knopf-zweit', text: 'Schließen', attrs: { type: 'button' }, on: { click: () => h.dialog.close() } });
    const knoepfe = [zu];
    // Ab 1.13.14: ein anderes Bild als Titelbild (nach vorn) setzen
    if (h.abSchreiben && i > 0) {
        knoepfe.unshift(el('button', {
            class: 'knopf knopf-zweit', text: 'Als Titelbild', attrs: { type: 'button' },
            on: {
                click: async () => {
                    const jetzt = h.jetzt().abenteuer.find((x) => x.id === a.id) || a;
                    if (!await h.senden(st, knoepfe, 'abenteuer_titelbild', { abenteuer_id: a.id, geaendert_am: jetzt.geaendert_am, bild: id })) return;
                    h.dialog.close();
                    h.zeigeAlles();
                    zeigeGespeichert('Titelbild gesetzt');
                }
            }
        }));
    }
    if (h.abSchreiben) {
        knoepfe.unshift(el('button', {
            class: 'knopf knopf-zweit', text: 'Bild entfernen', attrs: { type: 'button' },
            on: {
                click: async () => {
                    if (!confirm('Bild vom Abenteuer entfernen? (Die Datei bleibt im Drive-Ordner „Thetadex DSA“.)')) return;
                    const jetzt = h.jetzt().abenteuer.find((x) => x.id === a.id) || a;
                    if (!await h.senden(st, knoepfe, 'abenteuer_bild_weg', { abenteuer_id: a.id, geaendert_am: jetzt.geaendert_am, bild: id })) return;
                    h.dialog.close();
                    h.zeigeAlles();
                    zeigeGespeichert('Entfernt');
                }
            }
        }));
    }
    h.oeffneDialog(a.titel + (n > 1 ? ' · Bild ' + (i + 1) + ' von ' + n : ''), [
        el('img', { class: 'besitz-dialog-bild', attrs: { src, alt: 'Bild ' + (i + 1) + ' zu ' + a.titel } }),
        st,
        el('div', { class: 'besitz-form-knoepfe' }, knoepfe)
    ]);
}

// Gewählte Bilder nacheinander verkleinern und hochladen
async function ladeHoch(h, a, dateien, st, knoepfe) {
    if (!dateien.length) return;
    let fertig = 0;
    for (const datei of dateien) {
        let daten;
        try {
            st.textContent = 'Verkleinere Bild ' + (fertig + 1) + ' von ' + dateien.length + ' …';
            daten = await verkleinereBild(datei);
        } catch (e) {
            st.textContent = e.message;
            break;
        }
        const jetzt = h.jetzt().abenteuer.find((x) => x.id === a.id);
        if (!jetzt) { st.textContent = 'Das Abenteuer gibt es nicht mehr. Bitte neu laden.'; break; }
        const name = String(datei.name || 'Bild').replace(/\.[^.]*$/, '').slice(0, 60);
        if (!await h.senden(st, knoepfe, 'abenteuer_bild', { abenteuer_id: a.id, geaendert_am: jetzt.geaendert_am, name, bild_daten: daten.replace(/^data:image\/jpeg;base64,/, '') })) break;
        fertig += 1;
    }
    if (fertig) {
        h.offen.add('ab-' + a.id);
        h.zeigeAlles();
        zeigeGespeichert(fertig > 1 ? fertig + ' Bilder angehängt' : 'Bild angehängt');
    }
}

// „Dabei: Name, Name, Mitspieler“: die gewählten Charaktere (bogen_id und dabei), dann die Mitspieler*innen
function dabeiText(h, a) {
    const namen = [a.bogen_id, ...(a.dabei || [])].map((id) => (h.daten.boegen.find((b) => b.id === id) || {}).name).filter(Boolean);
    if (a.mitspieler) namen.push(a.mitspieler);
    return namen.join(', ');
}

function zeigeAbenteuerForm(h, a) {
    const st = status();
    // Wer war dabei (ab 1.13.14, Wunsch der Person): alle Namen, die schon einmal vorkamen (Charaktere und Mitspieler*innen),
    // zum Antippen; dazu ein Feld für neue Namen. Niemand ist vorgewählt. Der erste gewählte Charakter wird bogen_id, die anderen dabei.
    const namenIn = (t) => String(t || '').split(',').map((x) => x.trim()).filter(Boolean);
    const klein = (n) => n.toLocaleLowerCase('de');
    const charaktere = [...h.daten.boegen].sort((x, y) => x.name.localeCompare(y.name, 'de'));
    const istCharakter = (n) => charaktere.some((b) => klein(b.name) === klein(n));
    const mitNamen = [];
    h.daten.abenteuer.flatMap((x) => namenIn(x.mitspieler)).forEach((n) => { if (!istCharakter(n) && !mitNamen.some((m) => klein(m) === klein(n))) mitNamen.push(n); });
    mitNamen.sort((x, y) => x.localeCompare(y, 'de'));
    const gewaehlt = new Set(a ? [a.bogen_id, ...(a.dabei || [])].filter(Boolean) : []);
    if (a) namenIn(a.mitspieler).forEach((n) => { const b = charaktere.find((c) => klein(c.name) === klein(n)); gewaehlt.add(b ? b.id : 'm:' + klein(n)); });
    const chip = (schluessel, name) => {
        const k = el('button', { class: 'dsa-chip dsa-dabei-chip', text: name, attrs: { type: 'button', 'aria-pressed': String(gewaehlt.has(schluessel)) } });
        k.addEventListener('click', () => { if (gewaehlt.has(schluessel)) gewaehlt.delete(schluessel); else gewaehlt.add(schluessel); k.setAttribute('aria-pressed', String(gewaehlt.has(schluessel))); });
        return k;
    };
    const namenWahl = el('div', { class: 'dsa-chips dsa-dabei-namen' }, [
        ...charaktere.map((b) => chip(b.id, b.name)),
        ...mitNamen.map((n) => chip('m:' + klein(n), n))
    ]);
    const mitspieler = h.textFeld('dsa-ab-mit', '', 200, { placeholder: 'freiwillig, Namen mit Komma getrennt' });
    // Wer hat gemastert (ab 1.13.15, Wunsch der Person): ein Name zum Antippen (Mitspieler*innen und frühere Meister*innen, keine Charaktere), noch einmal tippen nimmt ihn weg;
    // ein neuer Name im Feld darunter geht vor.
    const meisterNamen = [];
    [...mitNamen, ...h.daten.abenteuer.map((x) => x.meister || '')].map((n) => n.trim()).filter(Boolean)
        .forEach((n) => { if (!meisterNamen.some((m) => klein(m) === klein(n))) meisterNamen.push(n); });
    meisterNamen.sort((x, y) => x.localeCompare(y, 'de'));
    let meister = a && a.meister ? (meisterNamen.find((m) => klein(m) === klein(a.meister)) || a.meister) : '';
    const meisterWahl = el('div', { class: 'dsa-chips dsa-dabei-namen', attrs: { role: 'group', 'aria-label': 'Wer hat gemastert' } });
    const zeigeMeister = () => meisterWahl.replaceChildren(...meisterNamen.map((n) => {
        const k = el('button', { class: 'dsa-chip dsa-dabei-chip', text: n, attrs: { type: 'button', 'aria-pressed': String(n === meister) } });
        k.addEventListener('click', () => { meister = meister === n ? '' : n; zeigeMeister(); });
        return k;
    }));
    zeigeMeister();
    const neuerMeister = h.textFeld('dsa-ab-meister', '', 80, { placeholder: 'freiwillig, neuer Name' });
    // Eigenes Datum (ab 1.13.12, freiwillig): reicht bei Abenteuern mit nur einem Abend
    const datum = kalenderBeiKlick(el('input', { attrs: { id: 'dsa-ab-datum', type: 'date', value: a ? a.datum || '' : '', min: '1900-01-01', max: '2100-12-31' } }));
    // Kampagne (ab 1.13.11, freiwillig), bekannte zum Antippen
    const kampagne = auswahlFeld({ id: 'dsa-ab-kampagne', maxlength: 80, placeholder: 'freiwillig' });
    kampagne.setzeEintraege([...new Set(h.daten.abenteuer.map((x) => x.kampagne).filter(Boolean))].sort((x, y) => x.localeCompare(y, 'de')));
    kampagne.feld.value = a ? a.kampagne || '' : '';
    const titel = h.textFeld('dsa-ab-titel', a && a.titel, 80);
    const text = el('textarea', { attrs: { id: 'dsa-ab-text', maxlength: MAX_ATEXT, rows: 4, placeholder: 'freiwillig, worum es geht' } });
    text.value = a ? a.text : '';
    const knoepfe = h.formKnoepfe(a ? () => loesche(h, a, st, knoepfe, 'Abenteuer „' + a.titel + '“ mit allen Sessions löschen? (Im Sheet zurückholbar)') : null, 'Löschen');
    async function absenden(ev) {
        ev.preventDefault();
        if (!titel.value.trim()) { st.textContent = 'Bitte einen Titel angeben.'; titel.focus(); return; }
        const ids = charaktere.filter((b) => gewaehlt.has(b.id)).map((b) => b.id);
        // Neue Namen: ist es ein Charakter, zählt er als Charakter
        const freie = mitNamen.filter((n) => gewaehlt.has('m:' + klein(n)));
        namenIn(mitspieler.value).forEach((n) => {
            const b = charaktere.find((c) => klein(c.name) === klein(n));
            if (b) { if (!ids.includes(b.id)) ids.push(b.id); } else if (!freie.some((m) => klein(m) === klein(n))) freie.push(n);
        });
        const mitText = freie.join(', ');
        if (mitText.length > 200) { st.textContent = 'Die Namen der Mitspieler*innen sind zu lang (höchstens 200 Zeichen).'; return; }
        // Der bisherige erste Charakter bleibt vorn, wenn er noch dabei ist
        const eigner = a && ids.includes(a.bogen_id) ? a.bogen_id : ids[0] || '';
        const meisterText = neuerMeister.value.trim() || meister;
        if (datum.value && !/^\d{4}-\d{2}-\d{2}$/.test(datum.value)) { st.textContent = 'Bitte ein gültiges Datum angeben.'; return; }
        const werte = { art: 'spieler', bogen_id: eigner, titel: titel.value.trim(), text: text.value.trim(), datum: datum.value,
            dabei: ids.filter((id) => id !== eigner), mitspieler: mitText, meister: meisterText, kampagne: kampagne.feld.value.trim() };
        if (a) Object.assign(werte, { id: a.id, geaendert_am: a.geaendert_am });
        if (!await h.senden(st, knoepfe, 'abenteuer_speichern', { abenteuer: werte })) return;
        h.dialog.close();
        h.zeigeAlles();
        zeigeGespeichert(a ? 'Gespeichert' : 'Abenteuer angelegt');
    }
    h.oeffneDialog(a ? 'Abenteuer bearbeiten' : 'Neues Abenteuer', [
        el('form', { class: 'formular', on: { submit: absenden } }, [
            ...h.feld('dsa-ab-titel', 'Titel', titel),
            ...h.feld('dsa-ab-text', 'Beschreibung', text),
            ...h.feld('dsa-ab-datum', 'Datum (freiwillig)', datum),
            el('label', { text: 'Kampagne', attrs: { for: 'dsa-ab-kampagne' } }), kampagne.box,
            el('fieldset', { class: 'dsa-dabei' }, [el('legend', { text: 'Wer war dabei (antippen)' }), namenWahl]),
            ...h.feld('dsa-ab-mit', 'Neue Mitspieler*innen', mitspieler),
            el('fieldset', { class: 'dsa-dabei' }, [el('legend', { text: 'Wer hat gemastert (einen antippen)' }), meisterWahl]),
            ...h.feld('dsa-ab-meister', 'Neue*r Meister*in', neuerMeister),
            st,
            el('div', { class: 'besitz-form-knoepfe' }, knoepfe)
        ])
    ]);
    titel.focus();
}

function zeigeSessionForm(h, a, s) {
    const st = status();
    const datum = kalenderBeiKlick(el('input', { attrs: { id: 'dsa-se-datum', type: 'date', value: s ? s.datum : heute() } }));
    const text = el('textarea', { attrs: { id: 'dsa-se-text', maxlength: MAX_STEXT, rows: 5, placeholder: 'Was ist passiert?' } });
    text.value = s ? s.text : '';
    const knoepfe = h.formKnoepfe(s ? () => loesche(h, s, st, knoepfe, 'Session vom ' + h.datumText(s.datum, true) + ' löschen? (Im Sheet zurückholbar)', 'session_loeschen') : null, 'Löschen');
    async function absenden(ev) {
        ev.preventDefault();
        if (!/^\d{4}-\d{2}-\d{2}$/.test(datum.value)) { st.textContent = 'Bitte ein Datum angeben.'; return; }
        const werte = { abenteuer_id: a.id, datum: datum.value, text: text.value.trim() };
        if (s) Object.assign(werte, { id: s.id, geaendert_am: s.geaendert_am });
        if (!await h.senden(st, knoepfe, 'session_speichern', { session: werte })) return;
        h.offen.add('ab-' + a.id);
        h.dialog.close();
        h.zeigeAlles();
        zeigeGespeichert(s ? 'Gespeichert' : 'Session gespeichert');
    }
    h.oeffneDialog((s ? 'Session' : 'Neue Session') + ': ' + a.titel, [
        el('form', { class: 'formular', on: { submit: absenden } }, [
            ...h.feld('dsa-se-datum', 'Wann', datum),
            ...h.feld('dsa-se-text', 'Was ist passiert', text),
            st,
            el('div', { class: 'besitz-form-knoepfe' }, knoepfe)
        ])
    ]);
    text.focus();
}

async function loesche(h, x, st, knoepfe, frage, action = 'abenteuer_loeschen') {
    if (!confirm(frage)) return;
    if (!await h.senden(st, knoepfe, action, { id: x.id, geaendert_am: x.geaendert_am })) return;
    h.dialog.close();
    h.zeigeAlles();
    zeigeGespeichert('Gelöscht');
}

// --- DM: Abenteuerideen und Abenteuer, die die Person leitet ---
export function dmAnsicht(h) {
    const { daten } = h;
    const ideen = daten.abenteuer.find((a) => a.art === 'ideen') || null;
    const dm = daten.abenteuer.filter((a) => a.art === 'dm').sort((x, y) => x.titel.localeCompare(y.titel, 'de'));
    const offen = dm.filter((a) => !a.abgeschlossen);
    const fertig = dm.filter((a) => a.abgeschlossen);

    const teile = [];
    // Abenteuerideen: ein Textfeld, das direkt bearbeitet wird
    teile.push(el('section', { class: 'dsa-abschnitt dsa-dm-box' }, [
        el('h2', { class: 'dsa-dm-titel', text: 'Abenteuerideen' }),
        ...textBox(h, 'dsa-dm-ideen', ideen ? ideen.text : '', 8, 'Ideen, Orte, Gegner, Wendungen …', async (wert, st, knoepfe) => {
            const werte = { art: 'ideen', text: wert };
            if (ideen) Object.assign(werte, { id: ideen.id, geaendert_am: ideen.geaendert_am });
            return h.senden(st, knoepfe, 'abenteuer_speichern', { abenteuer: werte });
        })
    ]));
    teile.push(el('div', { class: 'dsa-ab-kopf' }, [
        el('h2', { class: 'dsa-dm-titel', text: 'Abenteuer, die ich leite' }),
        el('button', { class: 'knopf knopf-bereich', text: '+ Abenteuer', attrs: { type: 'button' }, on: { click: () => zeigeDmForm(h, null) } })
    ]));
    if (!offen.length) teile.push(el('p', { class: 'leise', text: fertig.length ? 'Alle Abenteuer sind abgeschlossen.' : 'Noch keins. Lege mit „+ Abenteuer“ eins an.' }));
    offen.forEach((a) => teile.push(dmKarte(h, a)));
    if (fertig.length) {
        teile.push(h.karte('dm-fertig', 'Abgeschlossene Abenteuer', null, fertig.map((a) => dmKarte(h, a)), fertig.length));
    }
    return teile;
}

// Ein Abenteuer als DM: Titel (✎ ändert ihn), Text direkt bearbeiten, Haken „abgeschlossen“ speichert sofort
function dmKarte(h, a) {
    const st = status();
    const haken = el('input', { attrs: { id: 'dsa-dm-fertig-' + a.id, type: 'checkbox', checked: a.abgeschlossen } });
    let text = null;
    const speichere = (wert, s, knoepfe) => h.senden(s, knoepfe, 'abenteuer_speichern', {
        abenteuer: { id: a.id, geaendert_am: a.geaendert_am, art: 'dm', titel: a.titel, text: wert, abgeschlossen: haken.checked }
    });
    const box = textBox(h, 'dsa-dm-text-' + a.id, a.text, 6, 'Worum geht es, was ist vorbereitet …', speichere);
    text = box[1];
    haken.addEventListener('change', async () => {
        if (await speichere(text.value.trim(), st, [haken])) {
            h.zeigeAlles();
            zeigeGespeichert(haken.checked ? 'Abgeschlossen' : 'Wieder offen');
        } else {
            haken.checked = !haken.checked;
        }
    });
    return h.karte('dm-' + a.id, a.titel, { zeichen: '✎', label: 'Titel von ' + a.titel + ' ändern', tun: () => zeigeDmForm(h, a) }, [
        ...box,
        el('div', { class: 'uni-schalter' }, [haken, el('label', { text: 'Abenteuer abgeschlossen', attrs: { for: haken.id } })]),
        st
    ]);
}

// Textfeld mit Knopf „Speichern“, der erst nach einer Änderung aktiv wird
function textBox(h, id, wert, zeilen, platzhalter, speichern) {
    const st = status();
    const feld = el('textarea', { class: 'dsa-dm-feld', attrs: { id, maxlength: MAX_ATEXT, rows: zeilen, placeholder: platzhalter, 'aria-label': platzhalter } });
    feld.value = wert || '';
    const knopf = el('button', { class: 'knopf knopf-bereich', text: 'Speichern', attrs: { type: 'button', disabled: true } });
    feld.addEventListener('input', () => { knopf.disabled = feld.value === (wert || ''); st.textContent = knopf.disabled ? '' : 'Noch nicht gespeichert.'; });
    knopf.addEventListener('click', async () => {
        if (await speichern(feld.value.trim(), st, [knopf, feld])) {
            h.zeigeAlles();
            zeigeGespeichert();
        }
    });
    return [el('label', { class: 'unsichtbar', text: platzhalter, attrs: { for: id } }), feld, el('div', { class: 'dsa-dm-knoepfe' }, [knopf, st])];
}

function zeigeDmForm(h, a) {
    const st = status();
    const titel = h.textFeld('dsa-dm-titel', a && a.titel, 80);
    const knoepfe = h.formKnoepfe(a ? () => loesche(h, a, st, knoepfe, 'Abenteuer „' + a.titel + '“ löschen? (Im Sheet zurückholbar)') : null, 'Löschen');
    async function absenden(ev) {
        ev.preventDefault();
        if (!titel.value.trim()) { st.textContent = 'Bitte einen Titel angeben.'; titel.focus(); return; }
        const werte = a ? { id: a.id, geaendert_am: a.geaendert_am, art: 'dm', titel: titel.value.trim(), text: a.text, abgeschlossen: a.abgeschlossen }
            : { art: 'dm', titel: titel.value.trim(), text: '', abgeschlossen: false };
        const antwort = await h.senden(st, knoepfe, 'abenteuer_speichern', { abenteuer: werte });
        if (!antwort) return;
        if (antwort.id) h.offen.add('dm-' + antwort.id);
        h.dialog.close();
        h.zeigeAlles();
        zeigeGespeichert(a ? 'Gespeichert' : 'Abenteuer angelegt');
    }
    h.oeffneDialog(a ? 'Abenteuer bearbeiten' : 'Neues Abenteuer (DM)', [
        el('form', { class: 'formular', on: { submit: absenden } }, [
            ...h.feld('dsa-dm-titel', 'Titel', titel),
            a ? null : el('p', { class: 'leise besitz-hinweis', text: 'Den Text schreibst du danach direkt in der Karte.' }),
            st,
            el('div', { class: 'besitz-form-knoepfe' }, knoepfe)
        ].filter(Boolean))
    ]);
    titel.focus();
}
