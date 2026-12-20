// Reiter Aktivismus (Etappe 20, Festlegungen in docs/STAND.md 4 „Aktivismus“). Nur die Person.
// Unterreiter „Uploadplan“: geplante Beiträge für Instagram und LinkedIn aus dem Sheet „Aktivismus“ (Blatt „uploadplan“).
// Ab 1.12.6 als Board (Wunsch der Person, 3.12.2026): Spalten Idee, Entwurf, Fertig, Geplant, Gepostet.
// Am PC alle Spalten nebeneinander, am Handy eine Spalte mit Knöpfen darüber (Wischen wechselt die Spalte).
// Ab 1.12.7 eine Reihe je Kanal (Wunsch der Person, 4.12.2026): oben Instagram, darunter LinkedIn, jede mit allen Spalten.
// Den Status ändert sonst das andere Projekt; hier geht es mit „Zurück“, „Weiter“ oder der Auswahl (schreibt die Spalte status).
// Plan und Captions schreibt ein anderes Claude-Projekt der Person direkt ins Sheet. Hier wird vor allem gelesen,
// kopiert und „gepostet“ markiert (Spalten gepostet_am und link). Bearbeiten und Neu anlegen gehen auch, sind aber die Ausnahme.
// Daten aus dem Skript „aktivismus“, nur im Arbeitsspeicher (nichts im Gerät).

import { el, leeren, heute, kalenderBeiKlick, vergleiche, datumText, sichereUrl } from '../ui/dom.js';
import { api } from '../api.js';
import { zeigeGespeichert } from '../ui/overlay.js';

// Zuletzt geladene Daten { beitraege, fehler, heute, zuViele }, nur im Arbeitsspeicher
let daten = null;
// Am Handy sichtbare Spalte des Boards
let spalteWahl = 'idee';
// Filter Kanal: '' = alle, sonst 'instagram' oder 'linkedin'
let kanalWahl = '';
// Spalte „Gepostet“: alle zeigen statt nur die neuesten
let alleGepostet = false;
const GEPOSTET_ANFANG = 10;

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
// Spalten des Boards: die offenen nach Status, dazu „Gepostet“ (kommt aus gepostet_am, kein Status)
const OFFEN = ['idee', 'entwurf', 'fertig', 'geplant'];
const SPALTEN = [...OFFEN.map((s) => ({ id: s, text: STATUS.find((x) => x.wert === s).text })), { id: 'gepostet', text: 'Gepostet' }];
const PLAN_FELDER = ['datum', 'uhrzeit', 'kanal', 'art', 'titel', 'caption', 'hashtags', 'status', 'serie', 'text_datei', 'notiz'];
const MAX = { titel: 100, caption: 3000, hashtags: 500, serie: 60, text_datei: 120, notiz: 1000, link: 300 };

const wort = (liste, wert) => (liste.find((x) => x.wert === wert) || {}).text || wert;
const kanaele = (b) => String(b.kanal || '').split(',').map((k) => k.trim()).filter(Boolean);
// Altes „instagram,linkedin“ in einer Zeile: die App zeigt einen Hinweis (Plan 3, Spalte D)
const istDoppelt = (b) => kanaele(b).length > 1;
const heuteText = () => (daten && /^\d{4}-\d{2}-\d{2}$/.test(daten.heute) ? daten.heute : heute());
const zeitpunkt = (b) => (b.datum || '') + ' ' + (b.uhrzeit || '99:99');

const spalteVon = (b) => (b.gepostet_am ? 'gepostet' : b.status);
const istUeberfaellig = (b) => !b.gepostet_am && Boolean(b.datum) && b.datum < heuteText();

// Beiträge je Spalte, auf Wunsch nur eines Kanals (Reihe). Offene: nach Datum und Uhrzeit, ohne Termin zuletzt. Gepostet: neueste oben.
function spalten(kanal = '') {
    const alle = (daten ? daten.beitraege : []).filter((b) => (!kanalWahl || kanaele(b).includes(kanalWahl)) && (!kanal || kanaele(b).includes(kanal)));
    const nachZeit = (a, b) => (a.datum ? zeitpunkt(a) : '9999').localeCompare(b.datum ? zeitpunkt(b) : '9999') || vergleiche(a.titel, b.titel);
    const nachPost = (a, b) => b.gepostet_am.localeCompare(a.gepostet_am) || zeitpunkt(b).localeCompare(zeitpunkt(a));
    const s = {};
    SPALTEN.forEach((sp) => {
        s[sp.id] = alle.filter((b) => spalteVon(b) === sp.id).sort(sp.id === 'gepostet' ? nachPost : nachZeit);
    });
    return s;
}

export function render(container, ctx) {
    const dialog = el('dialog', { class: 'besitz-dialog akt-dialog', attrs: { 'aria-labelledby': 'akt-dialog-titel' } });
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
            dialog.close();
            zeigeGespeichert(am ? 'Gepostet' : 'Wieder offen', b.titel);
            zeigeBoard();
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
            dialog.close();
            zeigeGespeichert(neu.status === 'verworfen' ? 'Verworfen' : (b ? 'Geändert' : 'Gespeichert'), neu.titel);
            zeigeBoard();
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

    // --- Status ändern: schickt alle Plan-Felder wie geladen, nur mit neuem Status (Schutz über „stand“) ---
    async function setzeStatus(b, neu, status, knoepfe) {
        const werte = { id: b.id, stand: b.stand };
        PLAN_FELDER.forEach((n) => { werte[n] = b[n] || ''; });
        werte.status = neu;
        const antwort = await senden(status, knoepfe, 'upload_speichern', werte);
        if (!antwort || !antwort.ok) return;
        b.status = neu;
        b.stand = antwort.stand;
        b.geaendert_von = 'thetadex';
        if (neu === 'verworfen') daten.beitraege = daten.beitraege.filter((x) => x.id !== b.id);
        else if (spalteVon(b) !== 'gepostet') spalteWahl = neu;
        dialog.close();
        zeigeGespeichert(wort(STATUS, neu), b.titel);
        zeigeBoard();
    }

    // --- Caption kopieren: Caption, Leerzeile, Hashtags ---
    async function kopiere(b, knopf, status) {
        const text = [b.caption, b.hashtags].filter((t) => t && t.trim()).join('\n\n');
        try {
            await navigator.clipboard.writeText(text);
            knopf.textContent = 'Kopiert ✓';
            setTimeout(() => { knopf.textContent = 'Caption kopieren'; }, 2000);
            status.textContent = '';
        } catch (e) {
            status.textContent = 'Kopieren ging nicht. Bitte die Caption unten markieren und kopieren.';
        }
    }

    const termin = (b) => (b.datum ? datumText(b.datum) + (b.uhrzeit ? ', ' + b.uhrzeit : '') : 'ohne Termin');
    const symbole = (b) => el('span', { class: 'akt-kanaele' }, kanaele(b).map((k) => el('img', {
        class: 'akt-kanal', attrs: { src: 'icons/social/' + k + '.svg', alt: wort(KANAELE, k), title: wort(KANAELE, k), width: 24, height: 24 }
    })));

    // --- Ein Beitrag im Fenster: Status verschieben, Caption kopieren, Gepostet, Bearbeiten, alle Texte ---
    function zeigeBeitrag(b) {
        const status = el('p', { class: 'meldung', attrs: { role: 'status', 'aria-live': 'polite' } });
        const gepostet = Boolean(b.gepostet_am);
        const i = OFFEN.indexOf(b.status);
        // Zurück: einen Status früher; bei Gepostet = wieder offen. Weiter: einen Status später; nach „Geplant“ kommt „Gepostet“.
        const zurueck = el('button', {
            class: 'knopf knopf-zweit', text: '← ' + (gepostet ? 'Wieder offen' : (i > 0 ? wort(STATUS, OFFEN[i - 1]) : 'Zurück')),
            attrs: { type: 'button', disabled: !gepostet && i <= 0 }
        });
        const weiter = el('button', {
            class: 'knopf knopf-bereich', text: (gepostet ? 'Weiter' : (i >= 0 && i < OFFEN.length - 1 ? wort(STATUS, OFFEN[i + 1]) : 'Gepostet')) + ' →',
            attrs: { type: 'button', disabled: gepostet }
        });
        const wahl = el('select', { attrs: { id: 'akt-b-status' } }, STATUS.map((o) => el('option', { text: o.text, attrs: { value: o.wert } })));
        if (!STATUS.some((o) => o.wert === b.status)) wahl.prepend(el('option', { text: b.status, attrs: { value: b.status } }));
        wahl.value = b.status;
        // Status erst mit dem Knopf speichern, nicht schon beim Wählen (ab 1.12.10, Fund 2 der Prüfung, WCAG 3.2.2)
        const setzen = el('button', { class: 'knopf knopf-zweit', text: 'Status setzen', attrs: { type: 'button', disabled: true } });
        const knoepfe = [zurueck, weiter, wahl, setzen];
        zurueck.addEventListener('click', async () => {
            if (!gepostet) { setzeStatus(b, OFFEN[i - 1], status, knoepfe); return; }
            const antwort = await senden(status, knoepfe, 'upload_gepostet', { id: b.id, gepostet_am: '', link: '' });
            if (!antwort || !antwort.ok) return;
            b.gepostet_am = '';
            b.link = '';
            spalteWahl = b.status;
            dialog.close();
            zeigeGespeichert('Wieder offen', b.titel);
            zeigeBoard();
        });
        weiter.addEventListener('click', () => {
            if (i >= 0 && i < OFFEN.length - 1) setzeStatus(b, OFFEN[i + 1], status, knoepfe);
            else zeigeGepostet(b);
        });
        wahl.addEventListener('change', () => { setzen.disabled = wahl.value === b.status; });
        setzen.addEventListener('click', () => {
            const neu = wahl.value;
            if (neu === b.status) return;
            if (neu === 'verworfen' && !confirm('„' + b.titel + '“ verwerfen? Die App zeigt ihn dann nicht mehr (im Sheet bleibt er).')) return;
            setzeStatus(b, neu, status, knoepfe).then(() => { if (dialog.open) setzen.disabled = wahl.value === b.status; });
        });

        const teile = [
            el('p', { class: 'akt-meta' }, [symbole(b), el('span', { class: 'leise', text: [termin(b), wort(ARTEN, b.art), wort(STATUS, b.status)].join(' · ') })])
        ];
        if (istUeberfaellig(b)) teile.push(el('p', { class: 'meldung akt-rot', text: 'Überfällig: Der Termin ist vorbei und der Beitrag ist noch nicht gepostet.' }));
        if (istDoppelt(b)) {
            teile.push(el('p', { class: 'meldung akt-hinweis', text: 'Diese Zeile gilt für beide Kanäle. Bitte im anderen Projekt in zwei Zeilen aufteilen (eine je Kanal), denn die Captions sind verschieden.' }));
        }
        teile.push(
            knoepfeReihe([zurueck, weiter]),
            el('div', { class: 'akt-status-wahl' }, [el('label', { text: 'Status', attrs: { for: 'akt-b-status' } }), wahl, setzen])
        );
        const unten = [];
        if (b.caption || b.hashtags) {
            const k = el('button', { class: 'knopf knopf-bereich', text: 'Caption kopieren', attrs: { type: 'button' } });
            k.addEventListener('click', () => kopiere(b, k, status));
            unten.push(k);
        }
        unten.push(
            el('button', { class: 'knopf knopf-zweit', text: gepostet ? 'Gepostet ändern' : 'Gepostet', attrs: { type: 'button' }, on: { click: () => zeigeGepostet(b) } }),
            el('button', { class: 'knopf knopf-zweit', text: 'Bearbeiten', attrs: { type: 'button' }, on: { click: () => zeigeForm(b) } })
        );
        teile.push(knoepfeReihe(unten), status);
        const absatz = (titel, text, klasse) => (text ? [el('h3', { class: 'akt-feld', text: titel }), el('p', { class: klasse || 'einkauf-notiz', text })] : []);
        teile.push(
            ...absatz('Caption', b.caption),
            ...absatz('Hashtags', b.hashtags, 'akt-hashtags'),
            ...absatz('Serie', b.serie, ''),
            ...absatz('Notiz', b.notiz),
            ...absatz('Textdatei', b.text_datei, '')
        );
        if (!b.caption) teile.push(el('p', { class: 'leise', text: 'Noch keine Caption.' }));
        if (gepostet) {
            const url = b.link ? sichereUrl(b.link) : null;
            teile.push(el('p', { class: 'leise' }, [
                el('span', { text: 'Gepostet am ' + datumText(b.gepostet_am) }),
                url ? el('span', { text: ' · ' }) : null,
                url ? el('a', { text: 'Zum Beitrag', attrs: { href: url, target: '_blank', rel: 'noopener noreferrer' } }) : null
            ]));
        }
        if (b.geaendert_von === 'thetadex') teile.push(el('p', { class: 'leise', text: 'Zuletzt in Thetadex geändert.' }));
        oeffneDialog(b.titel, teile);
        weiter.disabled ? zurueck.focus() : weiter.focus();
    }

    // Eine Karte: Kanal-Symbol und Art, Titel, Termin. Überfällig mit rotem Rand.
    function karte(b) {
        const rot = istUeberfaellig(b);
        return el('li', {}, [el('button', {
            class: 'akt-karte' + (rot ? ' ist-ueberfaellig' : ''), attrs: { type: 'button' },
            on: { click: () => zeigeBeitrag(b) }
        }, [
            el('span', { class: 'akt-karte-kopf' }, [
                symbole(b),
                el('span', { class: 'leise', text: wort(ARTEN, b.art) }),
                // Zeichen nur zum Sehen, der Text für Bildschirmleser daneben (ab 1.12.10, Fund 3 der Prüfung)
                istDoppelt(b) ? el('span', { class: 'akt-warn', attrs: { title: 'Zeile für beide Kanäle' } }, [
                    el('span', { text: '⚠', attrs: { 'aria-hidden': 'true' } }),
                    el('span', { class: 'nur-vorlesen', text: 'Zeile für beide Kanäle' })
                ]) : null
            ]),
            el('span', { class: 'akt-karte-titel', text: b.titel }),
            el('span', { class: 'leise akt-karte-zeit', text: (rot ? 'Überfällig · ' : '') + (b.gepostet_am ? 'gepostet ' + datumText(b.gepostet_am) : termin(b)) })
        ])]);
    }

    // --- Filter Kanal ---
    const filterLeiste = el('div', { class: 'ansichten', attrs: { role: 'group', 'aria-label': 'Kanal' } });
    function zeigeFilter() {
        leeren(filterLeiste);
        [{ wert: '', text: 'Alle' }, ...KANAELE].forEach((k) => filterLeiste.append(el('button', {
            class: 'ansicht', text: k.text,
            attrs: { type: 'button', 'aria-pressed': kanalWahl === k.wert ? 'true' : 'false' },
            on: { click: () => { kanalWahl = k.wert; zeigeBoard(); } }
        })));
    }

    // --- Board ---
    const spaltenWahl = el('div', { class: 'ansichten akt-spalten-wahl', attrs: { role: 'group', 'aria-label': 'Spalte' } });
    // Eigenes Wischen am Handy (Spalten), darum nicht das allgemeine Wischen für Unterreiter (js/ui/wischen.js)
    const board = el('div', { class: 'akt-board', attrs: { 'data-eigenes-wischen': true } });
    const unterBoard = el('div', { class: 'akt-unten' });
    function zeigeBoard() {
        zeigeFilter();
        leeren(spaltenWahl);
        leeren(board);
        leeren(unterBoard);
        if (!daten) { spaltenWahl.hidden = true; return; }
        spaltenWahl.hidden = false;
        const s = spalten();
        SPALTEN.forEach((sp) => spaltenWahl.append(el('button', {
            class: 'ansicht',
            attrs: { type: 'button', 'aria-pressed': spalteWahl === sp.id ? 'true' : 'false' },
            on: { click: () => { spalteWahl = sp.id; zeigeBoard(); } }
        }, [el('span', { text: sp.text }), el('span', { class: 'akt-wahl-zahl', text: String(s[sp.id].length) })])));
        // Eine Reihe je Kanal. Eine alte Zeile für beide Kanäle steht in beiden Reihen (mit ⚠).
        KANAELE.filter((k) => !kanalWahl || kanalWahl === k.wert).forEach((k) => {
            const r = spalten(k.wert);
            const anzahl = SPALTEN.reduce((n, sp) => n + r[sp.id].length, 0);
            const reihe = el('div', { class: 'akt-reihe-spalten' });
            SPALTEN.forEach((sp) => {
                let liste = r[sp.id];
                const mehr = sp.id === 'gepostet' && !alleGepostet && liste.length > GEPOSTET_ANFANG;
                if (mehr) liste = liste.slice(0, GEPOSTET_ANFANG);
                const rot = liste.filter(istUeberfaellig).length;
                const kennung = 'akt-sp-' + k.wert + '-' + sp.id;
                reihe.append(el('section', { class: 'akt-spalte' + (spalteWahl === sp.id ? ' ist-gewaehlt' : ''), attrs: { 'aria-labelledby': kennung } }, [
                    el('h3', { class: 'besitz-ort akt-spalte-kopf', attrs: { id: kennung } }, [
                        el('span', { text: sp.text }),
                        el('span', { class: 'besitz-zahl', text: String(r[sp.id].length) + (rot ? ' · ' + rot + ' überfällig' : '') })
                    ]),
                    liste.length ? el('ul', { class: 'akt-karten' }, liste.map(karte)) : el('p', { class: 'leise', text: 'Leer.' }),
                    mehr ? el('button', {
                        class: 'knopf knopf-zweit akt-mehr', text: 'Alle zeigen (' + r[sp.id].length + ')', attrs: { type: 'button' },
                        on: { click: () => { alleGepostet = true; zeigeBoard(); } }
                    }) : null
                ]));
            });
            board.append(el('section', { class: 'akt-reihe', attrs: { 'aria-labelledby': 'akt-reihe-' + k.wert } }, [
                el('h2', { class: 'akt-reihe-kopf', attrs: { id: 'akt-reihe-' + k.wert } }, [
                    el('img', { class: 'akt-kanal', attrs: { src: 'icons/social/' + k.wert + '.svg', alt: '', width: 24, height: 24 } }),
                    el('span', { text: k.text }),
                    el('span', { class: 'besitz-zahl leise', text: String(anzahl) })
                ]),
                reihe
            ]));
        });

        // Fehler im Plan: Zeilen, die das Skript nicht lesen konnte, mit Grund (nicht still weglassen)
        if (daten.fehler.length) {
            unterBoard.append(
                el('h2', { class: 'besitz-ort akt-fehler-kopf' }, [el('span', { text: 'Fehler im Plan' }), el('span', { class: 'besitz-zahl', text: String(daten.fehler.length) })]),
                el('p', { class: 'leise', text: 'Diese Zeilen im Sheet „Aktivismus“ zeigt die App nicht. Bitte im anderen Projekt oder im Sheet berichtigen.' }),
                el('ul', { class: 'akt-fehler' }, daten.fehler.map((f) => el('li', {}, [
                    el('strong', { text: 'Zeile ' + f.zeile + (f.titel ? ': ' + f.titel : (f.id ? ': ' + f.id : '')) }),
                    el('ul', {}, (Array.isArray(f.gruende) ? f.gruende : []).map((t) => el('li', { text: t })))
                ])))
            );
        }
        if (daten.zuViele) unterBoard.append(el('p', { class: 'meldung', text: 'Der Plan hat mehr als 2000 Zeilen. Die App zeigt nur die ersten 2000.' }));
    }

    // Am Handy: zur Seite wischen wechselt die Spalte
    const schmal = window.matchMedia('(max-width: 767px)');
    let wischStart = null;
    board.addEventListener('touchstart', (ev) => { wischStart = ev.touches.length === 1 ? { x: ev.touches[0].clientX, y: ev.touches[0].clientY } : null; }, { passive: true });
    board.addEventListener('touchend', (ev) => {
        if (!wischStart || !schmal.matches || !ev.changedTouches.length) return;
        const dx = ev.changedTouches[0].clientX - wischStart.x;
        const dy = ev.changedTouches[0].clientY - wischStart.y;
        wischStart = null;
        if (Math.abs(dx) < 60 || Math.abs(dy) > Math.abs(dx) * 0.6) return;
        const i = SPALTEN.findIndex((sp) => sp.id === spalteWahl) + (dx < 0 ? 1 : -1);
        if (i < 0 || i >= SPALTEN.length) return;
        spalteWahl = SPALTEN[i].id;
        zeigeBoard();
    }, { passive: true });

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
            zeigeBoard();
        } catch (e) {
            ladeStatus.textContent = 'Laden fehlgeschlagen: ' + e.message
                + (e.code === 'aktion' ? ' Bitte im Sheet „Aktivismus“ die neue Fassung des Skripts einfügen und bereitstellen (Schritt 20.1).' : '');
        } finally {
            neuLaden.disabled = false;
        }
    }

    // Unterreiter: zunächst nur „Uploadplan“ (Plan 5; weitere Punkte kommen später)
    const unterreiter = el('div', { class: 'ansichten', attrs: { role: 'group', 'aria-label': 'Bereiche', 'data-unterreiter': true } }, [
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
        spaltenWahl,
        board,
        unterBoard,
        neuLaden,
        dialog
    );
    zeigeBoard();
    laden();
}
