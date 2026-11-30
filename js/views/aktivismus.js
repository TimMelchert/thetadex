// Reiter Aktivismus (Etappe 20, docs/PLAN-ETAPPE-20.md, Schritt 20.2). Nur die Person.
// Unterreiter „Uploadplan“: geplante Beiträge für Instagram und LinkedIn aus dem Sheet „Aktivismus“ (Blatt „uploadplan“).
// Plan und Captions schreibt ein anderes Claude-Projekt der Person direkt ins Sheet. Hier wird vor allem gelesen,
// kopiert und „gepostet“ markiert (Spalten gepostet_am und link). Bearbeiten und Neu anlegen gehen auch, sind aber die Ausnahme.
// Daten aus dem Skript „aktivismus“, nur im Arbeitsspeicher (nichts im Gerät).

import { el, leeren, heute, kalenderBeiKlick, vergleiche, datumText, sichereUrl } from '../ui/dom.js';
import { api } from '../api.js';
import { zeigeGespeichert } from '../ui/overlay.js';

// Zuletzt geladene Daten { beitraege, fehler, heute, zuViele }, nur im Arbeitsspeicher
let daten = null;
// Aufgeklappter Beitrag (id) oder null
let offenId = null;
// Filter Kanal: '' = alle, sonst 'instagram' oder 'linkedin'
let kanalWahl = '';
// Liste „Gepostet“ aufgeklappt?
let gepostetOffen = false;

const KANAELE = [{ wert: 'instagram', text: 'Instagram' }, { wert: 'linkedin', text: 'LinkedIn' }];
const ARTEN = [
    { wert: 'post', text: 'Post' }, { wert: 'karussell', text: 'Karussell' }, { wert: 'reel', text: 'Reel' },
    { wert: 'story', text: 'Story' }, { wert: 'artikel', text: 'Artikel' }, { wert: 'sonstiges', text: 'Sonstiges' }
];
const STATUS = [
    { wert: 'idee', text: 'Idee' }, { wert: 'entwurf', text: 'Entwurf' }, { wert: 'fertig', text: 'Fertig' },
    { wert: 'geplant', text: 'Geplant' }, { wert: 'verworfen', text: 'Verworfen' }
];
// Grenzen wie im Skript (apps-script/aktivismus/Code.gs, MAX_)
const MAX = { titel: 100, caption: 3000, hashtags: 500, serie: 60, text_datei: 120, notiz: 1000, link: 300 };

const wort = (liste, wert) => (liste.find((x) => x.wert === wert) || {}).text || wert;
const kanaele = (b) => String(b.kanal || '').split(',').map((k) => k.trim()).filter(Boolean);
// Altes „instagram,linkedin“ in einer Zeile: die App zeigt einen Hinweis (Plan 3, Spalte D)
const istDoppelt = (b) => kanaele(b).length > 1;
const heuteText = () => (daten && /^\d{4}-\d{2}-\d{2}$/.test(daten.heute) ? daten.heute : heute());
const zeitpunkt = (b) => (b.datum || '') + ' ' + (b.uhrzeit || '99:99');

// Die vier Listen (Plan 5): Überfällig, Geplant, Ohne Termin, Gepostet
function gruppen() {
    const alle = (daten ? daten.beitraege : []).filter((b) => !kanalWahl || kanaele(b).includes(kanalWahl));
    const h = heuteText();
    const offen = alle.filter((b) => !b.gepostet_am);
    const nachZeit = (a, b) => zeitpunkt(a).localeCompare(zeitpunkt(b)) || vergleiche(a.titel, b.titel);
    return {
        ueberfaellig: offen.filter((b) => b.datum && b.datum < h).sort(nachZeit),
        geplant: offen.filter((b) => b.datum && b.datum >= h).sort(nachZeit),
        ohne: offen.filter((b) => !b.datum).sort((a, b) => vergleiche(a.titel, b.titel)),
        gepostet: alle.filter((b) => b.gepostet_am)
            .sort((a, b) => b.gepostet_am.localeCompare(a.gepostet_am) || zeitpunkt(b).localeCompare(zeitpunkt(a)))
    };
}

export function render(container, ctx) {
    const dialog = el('dialog', { class: 'besitz-dialog', attrs: { 'aria-labelledby': 'akt-dialog-titel' } });
    let sendet = false; // gegen doppeltes Senden durch mehrfaches Tippen

    function oeffneDialog(titel, inhalt) {
        leeren(dialog);
        dialog.append(el('div', { class: 'besitz-dialog-inhalt' }, [
            el('div', { class: 'form-kopf' }, [
                el('h2', { text: titel, attrs: { id: 'akt-dialog-titel' } }),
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
            const antwort = await api('aktivismus', action, werte);
            status.textContent = '';
            return antwort;
        } catch (e) {
            status.textContent = 'NICHT gespeichert: ' + e.message
                + (e.code === 'aktion' ? ' Bitte im Sheet „Aktivismus“ die neue Fassung des Skripts einfügen und bereitstellen.' : '');
            return null;
        } finally {
            sendet = false;
            knoepfe.forEach((k) => { k.disabled = false; });
        }
    }

    const knoepfeReihe = (knoepfe) => el('div', { class: 'besitz-form-knoepfe' }, knoepfe);
    const abbrechenKnopf = () => el('button', { class: 'knopf knopf-zweit', text: 'Abbrechen', attrs: { type: 'button' }, on: { click: () => dialog.close() } });

    // --- „Gepostet“: Datum (heute, änderbar) und Link (freiwillig). Ist er schon gepostet, geht auch „Wieder offen“. ---
    function zeigeGepostet(b) {
        const status = el('p', { class: 'meldung', attrs: { role: 'status', 'aria-live': 'polite' } });
        const datum = kalenderBeiKlick(el('input', { attrs: { id: 'akt-g-datum', type: 'date', max: heuteText(), autocomplete: 'off', value: b.gepostet_am || heuteText() } }));
        const link = el('input', { attrs: { id: 'akt-g-link', type: 'url', maxlength: MAX.link, autocomplete: 'off', placeholder: 'https://… (freiwillig)', value: b.link || '' } });
        const speichern = el('button', { class: 'knopf knopf-bereich', text: 'Gepostet', attrs: { type: 'submit' } });
        const wiederOffen = b.gepostet_am ? el('button', { class: 'knopf knopf-zweit', text: 'Wieder offen', attrs: { type: 'button' }, on: { click: () => schicke('') } }) : null;
        const knoepfe = [speichern, wiederOffen, abbrechenKnopf()].filter(Boolean);

        async function schicke(am) {
            const l = am ? link.value.trim() : '';
            if (am && am > heuteText()) { status.textContent = '„Gepostet am“ darf nicht in der Zukunft liegen.'; datum.focus(); return; }
            if (l && !/^https:\/\/\S+$/i.test(l)) { status.textContent = 'Link: bitte eine Adresse mit https://.'; link.focus(); return; }
            const antwort = await senden(status, knoepfe, 'upload_gepostet', { id: b.id, gepostet_am: am, link: l });
            if (!antwort || !antwort.ok) return;
            b.gepostet_am = antwort.gepostet_am || '';
            b.link = antwort.link || '';
            offenId = am ? null : b.id;
            dialog.close();
            zeigeGespeichert(am ? 'Gepostet' : 'Wieder offen', b.titel);
            zeigeListe();
        }

        oeffneDialog('Gepostet', [
            el('p', { class: 'leise', text: b.titel }),
            el('form', {
                class: 'formular', attrs: { novalidate: true },
                on: {
                    submit: (ev) => { ev.preventDefault(); if (!datum.value) { status.textContent = 'Bitte ein Datum wählen.'; datum.focus(); return; } schicke(datum.value); },
                    input: () => { if (!sendet) status.textContent = ''; }
                }
            }, [
                el('label', { text: 'Gepostet am', attrs: { for: 'akt-g-datum' } }), datum,
                el('label', { text: 'Link zum Beitrag', attrs: { for: 'akt-g-link' } }), link,
                knoepfeReihe(knoepfe),
                status
            ])
        ]);
        datum.focus();
    }

    // --- Bearbeiten (selten) oder neu anlegen. Das Skript prüft mit „stand“, ob das andere Projekt inzwischen geändert hat. ---
    function zeigeForm(b) {
        const status = el('p', { class: 'meldung', attrs: { role: 'status', 'aria-live': 'polite' } });
        const wahl = (id, liste, wert) => {
            const optionen = liste.slice();
            // Unbekannter Wert (zum Beispiel altes „instagram,linkedin“): bleibt wählbar, bis die Person ihn ändert
            if (wert && !optionen.some((o) => o.wert === wert)) optionen.unshift({ wert, text: wert });
            const s = el('select', { attrs: { id } }, optionen.map((o) => el('option', { text: o.text, attrs: { value: o.wert } })));
            s.value = wert || optionen[0].wert;
            return s;
        };
        const feld = (id, n, wert) => el('input', { attrs: { id, type: 'text', maxlength: MAX[n], autocomplete: 'off', value: wert || '' } });
        const lang = (id, n, wert, zeilen) => {
            const t = el('textarea', { attrs: { id, maxlength: MAX[n], rows: zeilen } });
            t.value = wert || '';
            return t;
        };
        const f = {
            titel: feld('akt-f-titel', 'titel', b && b.titel),
            datum: kalenderBeiKlick(el('input', { attrs: { id: 'akt-f-datum', type: 'date', autocomplete: 'off', value: b ? b.datum : '' } })),
            uhrzeit: el('input', { attrs: { id: 'akt-f-uhrzeit', type: 'time', autocomplete: 'off', value: b ? b.uhrzeit : '' } }),
            kanal: wahl('akt-f-kanal', KANAELE, b ? b.kanal : (kanalWahl || 'instagram')),
            art: wahl('akt-f-art', ARTEN, b ? b.art : 'post'),
            status: wahl('akt-f-status', STATUS, b ? b.status : 'idee'),
            caption: lang('akt-f-caption', 'caption', b && b.caption, 8),
            hashtags: lang('akt-f-hashtags', 'hashtags', b && b.hashtags, 2),
            serie: feld('akt-f-serie', 'serie', b && b.serie),
            text_datei: feld('akt-f-datei', 'text_datei', b && b.text_datei),
            notiz: lang('akt-f-notiz', 'notiz', b && b.notiz, 4)
        };
        const speichern = el('button', { class: 'knopf knopf-bereich', text: 'Speichern', attrs: { type: 'submit' } });
        const knoepfe = [speichern, abbrechenKnopf()];

        async function absenden(ev) {
            ev.preventDefault();
            if (!f.titel.value.trim()) { status.textContent = 'Bitte einen Titel eingeben.'; f.titel.focus(); return; }
            const werte = {};
            Object.keys(f).forEach((n) => { werte[n] = f[n].value; });
            if (b) { werte.id = b.id; werte.stand = b.stand; }
            const antwort = await senden(status, knoepfe, 'upload_speichern', werte);
            if (!antwort || !antwort.ok) return;
            // So übernehmen, wie das Skript es gespeichert hat; beim nächsten Laden kommt es genau so wieder
            const neu = { ...(b || { gepostet_am: '', link: '' }), ...werte, id: antwort.id, stand: antwort.stand, geaendert_von: 'thetadex' };
            neu.titel = neu.titel.trim();
            if (b) daten.beitraege = daten.beitraege.filter((x) => x.id !== b.id);
            if (neu.status !== 'verworfen') daten.beitraege.push(neu);
            offenId = neu.status !== 'verworfen' ? neu.id : null;
            dialog.close();
            zeigeGespeichert(neu.status === 'verworfen' ? 'Verworfen' : (b ? 'Geändert' : 'Gespeichert'), neu.titel);
            zeigeListe();
        }

        const label = (text, id) => el('label', { text, attrs: { for: id } });
        oeffneDialog(b ? 'Beitrag ändern' : 'Neuer Beitrag', [
            el('p', { class: 'leise besitz-hinweis', text: 'Den Plan schreibt sonst das andere Projekt. Hier nur ausnahmsweise ändern. „Verworfen“ blendet den Beitrag aus.' }),
            el('form', { class: 'formular', attrs: { novalidate: true }, on: { submit: absenden, input: () => { if (!sendet) status.textContent = ''; } } }, [
                label('Titel', 'akt-f-titel'), f.titel,
                label('Datum (leer = ohne Termin)', 'akt-f-datum'), f.datum,
                label('Uhrzeit (freiwillig)', 'akt-f-uhrzeit'), f.uhrzeit,
                label('Kanal', 'akt-f-kanal'), f.kanal,
                label('Art', 'akt-f-art'), f.art,
                label('Status', 'akt-f-status'), f.status,
                label('Caption', 'akt-f-caption'), f.caption,
                label('Hashtags', 'akt-f-hashtags'), f.hashtags,
                label('Serie', 'akt-f-serie'), f.serie,
                label('Textdatei (nur Name)', 'akt-f-datei'), f.text_datei,
                label('Notiz', 'akt-f-notiz'), f.notiz,
                knoepfeReihe(knoepfe),
                status
            ])
        ]);
        f.titel.focus();
    }

    // --- Caption kopieren: Caption, Leerzeile, Hashtags ---
    const listeStatus = el('p', { class: 'meldung akt-status', attrs: { role: 'status', 'aria-live': 'polite' } });
    async function kopiere(b, knopf) {
        const text = [b.caption, b.hashtags].filter((t) => t && t.trim()).join('\n\n');
        try {
            await navigator.clipboard.writeText(text);
            knopf.textContent = 'Kopiert ✓';
            setTimeout(() => { knopf.textContent = 'Caption kopieren'; }, 2000);
            listeStatus.textContent = '';
        } catch (e) {
            listeStatus.textContent = 'Kopieren ging nicht. Bitte die Caption unten markieren und kopieren.';
        }
    }

    // --- Ein aufgeklappter Beitrag ---
    function inhalt(b) {
        const teile = [];
        if (istDoppelt(b)) {
            teile.push(el('p', { class: 'meldung akt-hinweis', text: 'Diese Zeile gilt für beide Kanäle. Bitte im anderen Projekt in zwei Zeilen aufteilen (eine je Kanal), denn die Captions sind verschieden.' }));
        }
        const knoepfe = [];
        if (b.caption || b.hashtags) {
            const k = el('button', { class: 'knopf knopf-bereich', text: 'Caption kopieren', attrs: { type: 'button' } });
            k.addEventListener('click', () => kopiere(b, k));
            knoepfe.push(k);
        }
        knoepfe.push(
            el('button', { class: 'knopf knopf-zweit', text: b.gepostet_am ? 'Gepostet ändern' : 'Gepostet', attrs: { type: 'button' }, on: { click: () => zeigeGepostet(b) } }),
            el('button', { class: 'knopf knopf-zweit', text: 'Bearbeiten', attrs: { type: 'button' }, on: { click: () => zeigeForm(b) } })
        );
        teile.push(knoepfeReihe(knoepfe));
        const absatz = (titel, text, klasse) => (text ? [el('h3', { class: 'akt-feld', text: titel }), el('p', { class: klasse || 'einkauf-notiz', text })] : []);
        teile.push(
            ...absatz('Caption', b.caption),
            ...absatz('Hashtags', b.hashtags, 'akt-hashtags'),
            ...absatz('Serie', b.serie, ''),
            ...absatz('Notiz', b.notiz),
            ...absatz('Textdatei', b.text_datei, '')
        );
        if (!b.caption) teile.push(el('p', { class: 'leise', text: 'Noch keine Caption.' }));
        if (b.gepostet_am) {
            const url = b.link ? sichereUrl(b.link) : null;
            teile.push(el('p', { class: 'leise' }, [
                el('span', { text: 'Gepostet am ' + datumText(b.gepostet_am) }),
                url ? el('span', { text: ' · ' }) : null,
                url ? el('a', { text: 'Zum Beitrag', attrs: { href: url, target: '_blank', rel: 'noopener noreferrer' } }) : null
            ]));
        }
        if (b.geaendert_von === 'thetadex') teile.push(el('p', { class: 'leise', text: 'Zuletzt in Thetadex geändert.' }));
        return el('div', { class: 'einkauf-rezept-inhalt' }, teile);
    }

    // Eine Zeile: Kanal-Symbol, Titel, darunter Datum, Uhrzeit, Art, Status
    function zeile(b) {
        const istOffen = offenId === b.id;
        const termin = b.datum ? datumText(b.datum) + (b.uhrzeit ? ', ' + b.uhrzeit : '') : '';
        const klein = [termin, wort(ARTEN, b.art), wort(STATUS, b.status)].filter(Boolean).join(' · ');
        const symbole = el('span', { class: 'akt-kanaele' }, kanaele(b).map((k) => el('img', {
            class: 'akt-kanal', attrs: { src: 'icons/social/' + k + '.svg', alt: wort(KANAELE, k), title: wort(KANAELE, k), width: 24, height: 24 }
        })));
        return el('li', { class: 'einkauf-zeile einkauf-lm einkauf-rezept akt-zeile' + (istOffen ? ' ist-offen' : '') }, [
            el('button', {
                class: 'einkauf-lm-wahl akt-wahl', attrs: { type: 'button', 'aria-expanded': istOffen ? 'true' : 'false' },
                on: { click: () => { offenId = istOffen ? null : b.id; zeigeListe(); } }
            }, [
                symbole,
                el('span', { class: 'akt-text' }, [
                    el('span', { class: 'einkauf-lm-name' }, [
                        el('span', { class: 'einkauf-pfeil', text: istOffen ? '▾ ' : '▸ ', attrs: { 'aria-hidden': 'true' } }),
                        el('span', { text: b.titel }),
                        istDoppelt(b) ? el('span', { class: 'akt-warn', text: ' ⚠', attrs: { title: 'Zeile für beide Kanäle', 'aria-label': 'Zeile für beide Kanäle' } }) : null
                    ]),
                    el('span', { class: 'leise einkauf-klein', text: klein })
                ])
            ]),
            istOffen ? inhalt(b) : null
        ]);
    }

    // --- Filter Kanal ---
    const filterLeiste = el('div', { class: 'ansichten', attrs: { role: 'group', 'aria-label': 'Kanal' } });
    function zeigeFilter() {
        leeren(filterLeiste);
        [{ wert: '', text: 'Alle' }, ...KANAELE].forEach((k) => filterLeiste.append(el('button', {
            class: 'ansicht', text: k.text,
            attrs: { type: 'button', 'aria-pressed': kanalWahl === k.wert ? 'true' : 'false' },
            on: { click: () => { kanalWahl = k.wert; zeigeListe(); } }
        })));
    }

    // --- Listen ---
    const listeBox = el('div', { class: 'akt-liste' });
    function zeigeListe() {
        leeren(listeBox);
        zeigeFilter();
        if (!daten) return;
        if (offenId && !daten.beitraege.some((b) => b.id === offenId)) offenId = null;
        const g = gruppen();
        const kopf = (titel, anzahl, extra) => el('h2', { class: 'besitz-ort' + (extra ? ' ' + extra : '') }, [
            el('span', { text: titel }), el('span', { class: 'besitz-zahl', text: String(anzahl) })
        ]);
        const liste = (beitraege) => el('ul', { class: 'einkauf-liste' }, beitraege.map(zeile));

        if (g.ueberfaellig.length) listeBox.append(kopf('Überfällig', g.ueberfaellig.length, 'akt-ueberfaellig'), liste(g.ueberfaellig));
        listeBox.append(kopf('Geplant', g.geplant.length),
            g.geplant.length ? liste(g.geplant) : el('p', { class: 'leise', text: 'Nichts mit Termin geplant.' }));
        if (g.ohne.length) listeBox.append(kopf('Ohne Termin', g.ohne.length), liste(g.ohne));

        // „Gepostet“: neueste oben, eingeklappt
        const auf = el('button', {
            class: 'akt-auf', attrs: { type: 'button', 'aria-expanded': gepostetOffen ? 'true' : 'false' },
            on: { click: () => { gepostetOffen = !gepostetOffen; zeigeListe(); } }
        }, [
            el('span', { text: (gepostetOffen ? '▾ ' : '▸ ') + 'Gepostet' }),
            el('span', { class: 'besitz-zahl', text: String(g.gepostet.length) })
        ]);
        listeBox.append(el('h2', { class: 'besitz-ort akt-gepostet' }, [auf]));
        if (gepostetOffen) listeBox.append(g.gepostet.length ? liste(g.gepostet) : el('p', { class: 'leise', text: 'Noch nichts gepostet.' }));

        // Fehler im Plan: Zeilen, die das Skript nicht lesen konnte, mit Grund (nicht still weglassen)
        if (daten.fehler.length) {
            listeBox.append(
                kopf('Fehler im Plan', daten.fehler.length, 'akt-fehler-kopf'),
                el('p', { class: 'leise', text: 'Diese Zeilen im Sheet „Aktivismus“ zeigt die App nicht. Bitte im anderen Projekt oder im Sheet berichtigen.' }),
                el('ul', { class: 'akt-fehler' }, daten.fehler.map((f) => el('li', {}, [
                    el('strong', { text: 'Zeile ' + f.zeile + (f.titel ? ': ' + f.titel : (f.id ? ': ' + f.id : '')) }),
                    el('ul', {}, (Array.isArray(f.gruende) ? f.gruende : []).map((t) => el('li', { text: t })))
                ])))
            );
        }
        if (daten.zuViele) listeBox.append(el('p', { class: 'meldung', text: 'Der Plan hat mehr als 2000 Zeilen. Die App zeigt nur die ersten 2000.' }));
    }

    // --- Laden ---
    const ladeStatus = el('p', { class: 'meldung besitz-lade', attrs: { role: 'status', 'aria-live': 'polite' } });
    const neuLaden = el('button', { class: 'knopf knopf-zweit besitz-neu', text: 'Neu laden', attrs: { type: 'button' }, on: { click: () => laden() } });
    async function laden() {
        neuLaden.disabled = true;
        ladeStatus.textContent = daten ? 'Aktualisiere …' : 'Lädt …';
        try {
            const d = await api('aktivismus', 'uploadplan');
            daten = {
                beitraege: Array.isArray(d.beitraege) ? d.beitraege : [],
                fehler: Array.isArray(d.fehler) ? d.fehler : [],
                heute: d.heute || '',
                zuViele: Boolean(d.zuViele)
            };
            ladeStatus.textContent = '';
            neuKnopf.hidden = false;
            zeigeListe();
        } catch (e) {
            ladeStatus.textContent = 'Laden fehlgeschlagen: ' + e.message
                + (e.code === 'aktion' ? ' Bitte im Sheet „Aktivismus“ die neue Fassung des Skripts einfügen und bereitstellen (Schritt 20.1).' : '');
        } finally {
            neuLaden.disabled = false;
        }
    }

    // Unterreiter: zunächst nur „Uploadplan“ (Plan 5; weitere Punkte kommen später)
    const unterreiter = el('div', { class: 'ansichten', attrs: { role: 'group', 'aria-label': 'Bereiche' } }, [
        el('button', { class: 'ansicht', text: 'Uploadplan', attrs: { type: 'button', 'aria-pressed': 'true' } })
    ]);
    const neuKnopf = el('button', { class: 'knopf knopf-bereich', text: '+ Neuer Beitrag', attrs: { type: 'button', hidden: !daten }, on: { click: () => zeigeForm(null) } });
    container.append(
        el('div', { class: 'besitz-kopf' }, [
            el('h1', { class: 'bereich-titel titel-mit-emoji' }, [
                el('span', { class: 'titel-emoji', text: '✊', attrs: { 'aria-hidden': 'true' } }),
                el('span', { text: ctx.bereich.titel })
            ]),
            neuKnopf
        ]),
        unterreiter,
        filterLeiste,
        ladeStatus,
        listeStatus,
        listeBox,
        neuLaden,
        dialog
    );
    zeigeListe();
    laden();
}
