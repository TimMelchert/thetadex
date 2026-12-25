// Bucket List (Etappe 14, docs/PLAN-ETAPPE-14.md). Eine gemeinsame Liste von Zielen.
// Ab 1.13.53 kein eigener Reiter mehr: Die Listen sind Unterreiter im Reiter „Projekte & Bucket“ (js/views/projekte.js),
// nach Projekte und Bingo (Wunsch der Person, 23.12.2026). Die Leiste baut projekte.js, diese Datei meldet ihr die Namen der Listen.
// Oben die offenen Ziele, unten „Erreicht“; beide mit Pfeilen ^ und v sortierbar (wie die Abteilungen der Einkaufsliste).
// Ein Tipp auf den Titel klappt das Ziel auf (Bild, Notiz, „erreicht am“). Person und Partner*in dürfen alles (ab 16.4).
// Weitere Listen (ab 14.3, Wunsch der Person, 23.11.2026): Jede Liste mit Namen ist ein eigener Unterreiter neben der Hauptliste.
// Die Namen stehen nur im Sheet (Spalte „liste“), nicht im Repo. Eine neue Liste entsteht, wenn ein Ziel einen neuen Namen bekommt.
// Daten aus dem Skript „gemeinsam“ (Sheet „Gemeinsam“, Blatt „bucketlist“). Nur im Arbeitsspeicher.

import { el, leeren, heute, kalenderBeiKlick, vergleiche, datumText } from '../ui/dom.js';
import { api } from '../api.js';
import { zeigeGespeichert } from '../ui/overlay.js';
import { bildSpeicher, bildFeld } from '../ui/bild.js';
import { auswahlFeld } from '../ui/auswahl.js';

// Zuletzt geladene Daten { ziele, projekte, rolle }, nur im Arbeitsspeicher (projekte für die Auswahl, ab 1.13.56). Beim Öffnen sofort zeigen, dann frisch laden.
let daten = null;
// Aufgeklapptes Ziel (id) oder null
let offenId = null;
// Gewählte Liste (Unterreiter): leer = Hauptliste. Bleibt, solange die Seite offen ist.
let listeWahl = '';
export const HAUPTLISTE = 'Bucket List'; // vorher „Meine“ (Wunsch der Person, 23.12.2026)
// Schon geladene Bilder (Drive-Kennung → data:-Bild), nur im Arbeitsspeicher
const bilder = bildSpeicher('gemeinsam');
const MAX_TITEL = 80;
const MAX_NOTIZ = 1000;
const MAX_LISTE = 40;

const istErreicht = (z) => Boolean(z.erledigt_am);
// Kleine Zahl zuerst; gleiche Zahl nach Titel
const ordne = (a, b) => (a.reihenfolge - b.reihenfolge) || vergleiche(a.titel, b.titel);
const klein = (t) => String(t || '').trim().toLocaleLowerCase('de');
const inListe = (z) => klein(z.liste) === klein(listeWahl);
const offene = () => (daten ? daten.ziele.filter((z) => inListe(z) && !istErreicht(z)).sort(ordne) : []);
const erreichte = () => (daten ? daten.ziele.filter((z) => inListe(z) && istErreicht(z)).sort(ordne) : []);
// Namen aller weiteren Listen (ohne Hauptliste), A–Z, jeder Name nur einmal
function listenNamen() {
    const namen = [];
    (daten ? daten.ziele : []).forEach((z) => {
        const n = String(z.liste || '').trim();
        if (n && !namen.some((x) => klein(x) === klein(n))) namen.push(n);
    });
    return namen.sort(vergleiche);
}

// listenGeaendert(namen): nach jedem Zeichnen die Namen der weiteren Listen (ohne Hauptliste)
export function bucketTeil({ listenGeaendert }) {
    const dialog = el('dialog', { class: 'besitz-dialog', attrs: { 'aria-labelledby': 'bucket-dialog-titel' } });
    let sendet = false; // gegen doppeltes Senden durch mehrfaches Tippen
    // Ändern dürfen Person und Partner*in (ab 16.4, Wunsch der Person, 23.11.2026); das Skript prüft es auch
    const darfAendern = () => Boolean(daten) && (daten.rolle === 'person' || daten.rolle === 'partner');

    function oeffneDialog(titel, inhalt) {
        leeren(dialog);
        dialog.append(el('div', { class: 'besitz-dialog-inhalt' }, [
            el('div', { class: 'form-kopf' }, [
                el('h2', { text: titel, attrs: { id: 'bucket-dialog-titel' } }),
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
            const antwort = await api('gemeinsam', action, werte);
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

    // Gespeichertes Ziel in die Liste übernehmen
    function merke(z) {
        const i = daten.ziele.findIndex((x) => x.id === z.id);
        if (i >= 0) daten.ziele[i] = z; else daten.ziele.push(z);
    }

    // --- Formular: neu oder ändern ---
    function zeigeForm(z) {
        const status = el('p', { class: 'meldung', attrs: { role: 'status', 'aria-live': 'polite' } });
        const titel = el('input', { attrs: { id: 'bucket-f-titel', type: 'text', maxlength: MAX_TITEL, autocomplete: 'off', value: z ? z.titel : '' } });
        const notiz = el('textarea', { attrs: { id: 'bucket-f-notiz', maxlength: MAX_NOTIZ, rows: 5, placeholder: 'freiwillig' } });
        notiz.value = z ? z.notiz : '';
        const datum = kalenderBeiKlick(el('input', { attrs: { id: 'bucket-f-datum', type: 'date', max: heute(), autocomplete: 'off', value: z ? z.erledigt_am : '' } }));
        const liste = auswahlFeld({ id: 'bucket-f-liste', maxlength: MAX_LISTE, placeholder: 'leer = ' + HAUPTLISTE });
        liste.feld.value = z ? z.liste : listeWahl;
        liste.setzeEintraege(listenNamen());
        // Projekt (ab 1.13.56, Verbund mit Projekt und Bingo-Karte)
        const projekte = (daten.projekte || []).slice().sort((a, b) => (a.reihenfolge - b.reihenfolge) || vergleiche(a.titel, b.titel));
        const projektWahl = el('select', { attrs: { id: 'bucket-f-projekt' } }, [
            el('option', { text: 'kein Projekt', attrs: { value: '' } }),
            ...projekte.map((p) => el('option', { text: p.titel, attrs: { value: p.id } }))
        ]);
        projektWahl.value = z && projekte.some((p) => p.id === z.projekt) ? z.projekt : '';
        const bild = bildFeld({ id: 'bucket-f-bild', alt: 'Bild zum Ziel', bilder });
        bild.setze(z ? z.bild : '');

        const speichern = el('button', { class: 'knopf knopf-bereich', text: 'Speichern', attrs: { type: 'submit' } });
        const loeschen = z ? el('button', { class: 'knopf knopf-zweit', text: 'Löschen', attrs: { type: 'button' }, on: { click: () => entfernen() } }) : null;
        const abbrechen = el('button', { class: 'knopf knopf-zweit', text: 'Abbrechen', attrs: { type: 'button' }, on: { click: () => dialog.close() } });
        const knoepfe = [speichern, loeschen, abbrechen].filter(Boolean);

        async function absenden(ev) {
            ev.preventDefault();
            const t = titel.value.trim();
            if (!t) { status.textContent = 'Bitte einen Titel eingeben.'; titel.focus(); return; }
            if (datum.value && datum.value > heute()) { status.textContent = '„Erreicht am“ darf nicht in der Zukunft liegen.'; datum.focus(); return; }
            // Ein neues Bild (Datei oder Link) geht nach dem Speichern einzeln über bucket_bild hoch
            const alt = z ? z.bild : '';
            const b = bild.werte();
            const neuesBild = b.bild_daten ? b : (b.bild && b.bild !== alt ? b : null);
            // Gleicher Name wie eine schon vorhandene Liste (anders geschrieben): deren Schreibweise nehmen
            const l = liste.feld.value.trim();
            const name = listenNamen().find((x) => klein(x) === klein(l)) || l;
            const werte = { titel: t, notiz: notiz.value, liste: name, projekt: projektWahl.value, erledigt_am: datum.value, bild: neuesBild ? alt : (b.bild || '') };
            if (z) { werte.id = z.id; werte.geaendert_am = z.geaendert_am; }
            const warNeu = !z;
            const antwort = await senden(status, knoepfe, 'bucket_speichern', werte);
            if (!antwort || !antwort.ziel) return;
            z = antwort.ziel;
            merke(z);
            if (neuesBild) {
                const mitBild = await senden(status, knoepfe, 'bucket_bild', { id: z.id, geaendert_am: z.geaendert_am, ...neuesBild });
                if (!mitBild || !mitBild.ziel) {
                    // Das Ziel ist gespeichert, nur das Bild nicht: Fenster bleibt offen, nochmal „Speichern“ versucht nur das Bild
                    status.textContent = 'Ziel gespeichert, Bild ' + status.textContent;
                    zeigeListe();
                    return;
                }
                z = mitBild.ziel;
                merke(z);
                bild.merke(z.bild);
            }
            offenId = z.id;
            listeWahl = z.liste;
            dialog.close();
            zeigeGespeichert(warNeu ? 'Gespeichert' : 'Geändert', z.titel);
            zeigeListe();
        }

        // Löschen ist weich: Im Sheet steht dann geloescht = TRUE, die Person kann es dort zurückholen.
        async function entfernen() {
            if (!confirm('„' + z.titel + '“ löschen?')) return;
            const antwort = await senden(status, knoepfe, 'bucket_loeschen', { id: z.id, geaendert_am: z.geaendert_am });
            if (!antwort) return;
            daten.ziele = daten.ziele.filter((x) => x.id !== z.id);
            dialog.close();
            zeigeGespeichert('Gelöscht', z.titel);
            zeigeListe();
        }

        oeffneDialog(z ? 'Ziel ändern' : 'Neues Ziel', [
            el('form', { class: 'formular', attrs: { novalidate: true }, on: { submit: absenden, input: () => { if (!sendet) status.textContent = ''; } } }, [
                el('label', { text: 'Titel', attrs: { for: 'bucket-f-titel' } }), titel,
                el('label', { text: 'Notiz', attrs: { for: 'bucket-f-notiz' } }), notiz,
                el('label', { text: 'Liste', attrs: { for: 'bucket-f-liste' } }), liste.box,
                el('p', { class: 'leise besitz-hinweis', text: 'Leer = „' + HAUPTLISTE + '“. Ein neuer Name legt eine neue Liste an.' }),
                el('label', { text: 'Projekt', attrs: { for: 'bucket-f-projekt' } }), projektWahl,
                el('p', { class: 'leise besitz-hinweis', text: 'Gehören zusammen: Ist das Ziel erreicht, wird das Projekt fertig und die Bingo-Karte dieses Jahres abgehakt, und umgekehrt.' }),
                ...bild.elemente,
                el('label', { text: 'Erreicht am (leer = noch offen)', attrs: { for: 'bucket-f-datum' } }), datum,
                el('div', { class: 'besitz-form-knoepfe' }, knoepfe),
                status
            ])
        ]);
        titel.focus();
    }

    // --- Haken setzen oder abnehmen ---
    const listeStatus = el('p', { class: 'meldung bucket-status', attrs: { role: 'status', 'aria-live': 'polite' } });
    async function haken(z, knopf) {
        const antwort = await senden(listeStatus, [knopf], 'bucket_haken', { id: z.id, geaendert_am: z.geaendert_am, erledigt: !istErreicht(z) });
        if (!antwort || !antwort.ziel) return;
        merke(antwort.ziel);
        zeigeListe();
        if (istErreicht(antwort.ziel)) zeigeGespeichert('Erreicht', antwort.ziel.titel);
    }

    // --- Reihenfolge: Pfeile ^ und v. Verschieben wirkt sofort, gespeichert wird kurz nach dem letzten Tippen. ---
    const reiheText = el('span');
    const reiheNochmal = el('button', { class: 'knopf knopf-zweit', text: 'Nochmal speichern', attrs: { type: 'button', hidden: true }, on: { click: () => speichereReihe() } });
    const reiheStatus = el('p', { class: 'meldung einkauf-reihe-status bucket-reihe', attrs: { role: 'status', 'aria-live': 'polite' } }, [reiheText, reiheNochmal]);
    let reiheTimer = 0;
    let reiheFertigTimer = 0;

    function schiebe(z, d) {
        const gruppe = istErreicht(z) ? erreichte() : offene();
        const i = gruppe.findIndex((x) => x.id === z.id);
        const nachbar = gruppe[i + d];
        if (i < 0 || !nachbar) return;
        // In der Folge aller Ziele (alle Listen) die beiden tauschen, dann wie das Skript der Reihe nach 1, 2, 3 …
        const alle = daten.ziele.slice().sort(ordne);
        const a = alle.indexOf(z), b = alle.indexOf(nachbar);
        [alle[a], alle[b]] = [alle[b], alle[a]];
        alle.forEach((x, k) => { x.reihenfolge = k + 1; });
        zeigeListe();
        // Den Finger am gleichen Pfeil lassen; ist er jetzt aus (ganz oben oder unten), den anderen nehmen
        const knoepfe = [...listeBox.querySelectorAll('.einkauf-reihe-pfeil')].filter((k) => k.dataset.id === z.id);
        const ziel = knoepfe.find((k) => k.dataset.d === String(d) && !k.disabled) || knoepfe.find((k) => !k.disabled);
        if (ziel) ziel.focus();
        clearTimeout(reiheTimer);
        clearTimeout(reiheFertigTimer);
        reiheNochmal.hidden = true;
        reiheText.textContent = 'Wird gleich gespeichert …';
        reiheTimer = setTimeout(speichereReihe, 900);
    }
    async function speichereReihe() {
        clearTimeout(reiheTimer);
        if (sendet) { reiheTimer = setTimeout(speichereReihe, 600); return; }
        const ids = daten.ziele.slice().sort(ordne).map((x) => x.id);
        reiheNochmal.hidden = true;
        const antwort = await senden(reiheText, [], 'bucket_reihenfolge', { ids });
        if (!antwort) { reiheNochmal.hidden = false; return; }
        // Inzwischen weiter geschoben? Dann gilt die neue Reihenfolge, sie wird gleich gespeichert.
        const jetzt = daten.ziele.slice().sort(ordne).map((x) => x.id);
        if (jetzt.join('\n') === ids.join('\n') && Array.isArray(antwort.ziele)) {
            daten.ziele = antwort.ziele;
            zeigeListe();
        }
        if (reiheText.textContent === '') reiheText.textContent = 'Reihenfolge gespeichert.';
        reiheFertigTimer = setTimeout(() => { if (reiheText.textContent === 'Reihenfolge gespeichert.') reiheText.textContent = ''; }, 3000);
    }

    // Ziel wird Projekt (ab 1.13.56, Wunsch der Person, 25.12.2026): legt ein Projekt mit gleichem Titel an und verknüpft es.
    // Aus dem Projekt kann danach eine Bingo-Karte werden (Knopf „Als Bingo-Karte“ unter Projekte).
    async function alsProjekt(z, knopf, status) {
        const neu = await senden(status, [knopf], 'projekt_speichern', { titel: z.titel, notiz: '', status: z.erledigt_am ? 'fertig' : 'idee' });
        if (!neu || !neu.projekt) return;
        daten.projekte = [...(daten.projekte || []), neu.projekt];
        const antwort = await senden(status, [knopf], 'bucket_speichern', { id: z.id, geaendert_am: z.geaendert_am, titel: z.titel, notiz: z.notiz, liste: z.liste, erledigt_am: z.erledigt_am, bild: z.bild, projekt: neu.projekt.id });
        if (!antwort || !antwort.ziel) { status.textContent = 'Projekt angelegt, Verknüpfung ' + status.textContent; return; }
        merke(antwort.ziel);
        zeigeGespeichert('Projekt angelegt', z.titel);
        zeigeListe();
    }

    // --- Ein aufgeklapptes Ziel: Bild, Notiz, „erreicht am“, „Bearbeiten“ ---
    function inhalt(z) {
        const teile = [];
        if (z.bild) {
            const bild = el('img', { class: 'besitz-dialog-bild bucket-bild', attrs: { alt: 'Bild zu ' + z.titel, hidden: true } });
            const hinweis = el('p', { class: 'leise', text: 'Bild lädt …' });
            bilder.hole(z.bild)
                .then((a) => { bild.src = a; bild.hidden = false; hinweis.remove(); })
                .catch((e) => { hinweis.textContent = 'Bild nicht geladen: ' + e.message; });
            teile.push(bild, hinweis);
        }
        if (z.notiz) teile.push(el('p', { class: 'einkauf-notiz', text: z.notiz }));
        if (z.erledigt_am) teile.push(el('p', { class: 'leise', text: 'Erreicht am ' + datumText(z.erledigt_am) }));
        const projekt = z.projekt && daten.projekte ? daten.projekte.find((p) => p.id === z.projekt) : null;
        if (projekt) teile.push(el('p', { class: 'leise', text: 'Projekt: ' + projekt.titel }));
        if (!z.bild && !z.notiz && !z.erledigt_am && !projekt) teile.push(el('p', { class: 'leise', text: 'Keine Notiz.' }));
        if (darfAendern()) {
            const status = el('p', { class: 'meldung', attrs: { role: 'status', 'aria-live': 'polite' } });
            const projektKnopf = projekt ? null : el('button', { class: 'knopf knopf-zweit', text: 'Als Projekt anlegen', attrs: { type: 'button' } });
            if (projektKnopf) projektKnopf.addEventListener('click', () => alsProjekt(z, projektKnopf, status));
            teile.push(el('div', { class: 'besitz-form-knoepfe' }, [
                projektKnopf,
                el('button', { class: 'knopf knopf-zweit', text: 'Bearbeiten', attrs: { type: 'button' }, on: { click: () => zeigeForm(z) } })
            ].filter(Boolean)), status);
        }
        return el('div', { class: 'einkauf-rezept-inhalt' }, teile);
    }

    // Eine Zeile: Haken, Titel (Tipp klappt auf), Pfeile
    function zeile(z, i, anzahl) {
        const erreicht = istErreicht(z);
        const istOffen = offenId === z.id;
        const aendern = darfAendern();
        const knopf = el('button', {
            class: 'einkauf-haken' + (erreicht ? ' ist-an' : ''),
            attrs: { type: 'button', 'aria-pressed': erreicht ? 'true' : 'false', 'aria-label': z.titel + ' erreicht', disabled: !aendern },
            on: { click: () => haken(z, knopf) }
        });
        const pfeile = aendern && anzahl > 1 ? el('span', { class: 'einkauf-reihe-pfeile' }, [-1, 1].map((d) => el('button', {
            class: 'einkauf-reihe-pfeil ' + (d < 0 ? 'ist-hoch' : 'ist-runter'),
            attrs: { type: 'button', 'aria-label': z.titel + (d < 0 ? ' nach oben' : ' nach unten'), disabled: d < 0 ? i === 0 : i === anzahl - 1, 'data-id': z.id, 'data-d': String(d) },
            on: { click: () => schiebe(z, d) }
        }))) : null;
        const klein = [erreicht ? datumText(z.erledigt_am) : '', z.bild ? '📷' : ''].filter(Boolean).join(' · ');
        return el('li', { class: 'einkauf-zeile einkauf-lm einkauf-rezept bucket-zeile' + (istOffen ? ' ist-offen' : '') + (erreicht ? ' ist-erreicht' : '') }, [
            knopf,
            el('button', {
                class: 'einkauf-lm-wahl', attrs: { type: 'button', 'aria-expanded': istOffen ? 'true' : 'false' },
                on: { click: () => { offenId = istOffen ? null : z.id; zeigeListe(); } }
            }, [
                el('span', { class: 'einkauf-lm-name' }, [
                    el('span', { class: 'einkauf-pfeil', text: istOffen ? '▾ ' : '▸ ', attrs: { 'aria-hidden': 'true' } }),
                    el('span', { text: z.titel })
                ]),
                klein ? el('span', { class: 'leise einkauf-klein', text: klein }) : null
            ]),
            pfeile,
            istOffen ? inhalt(z) : null
        ]);
    }

    // --- Liste: offen oben, „Erreicht“ unten ---
    const listeBox = el('div', { class: 'bucket-liste' });
    function zeigeListen() {
        const namen = listenNamen();
        // Gewählte Liste gibt es nicht mehr (zum Beispiel letztes Ziel verschoben): zurück zur Hauptliste
        if (listeWahl && !namen.some((n) => klein(n) === klein(listeWahl))) listeWahl = '';
        listenGeaendert(namen);
    }
    // Liste wählen (vom Unterreiter in projekte.js): '' = Hauptliste
    function waehle(n) {
        listeWahl = n;
        offenId = null;
        zeigeListe();
    }
    function zeigeListe() {
        leeren(listeBox);
        if (!daten) return;
        zeigeListen();
        neuKnopf.hidden = !darfAendern();
        const of = offene(), er = erreichte();
        if (offenId && !daten.ziele.some((z) => z.id === offenId)) offenId = null;
        const gruppe = (titel, liste, leer) => [
            el('h2', { class: 'besitz-ort' }, [el('span', { text: titel }), el('span', { class: 'besitz-zahl', text: String(liste.length) })]),
            liste.length
                ? el('ul', { class: 'einkauf-liste' }, liste.map((z, i) => zeile(z, i, liste.length)))
                : el('p', { class: 'leise', text: leer })
        ];
        listeBox.append(
            ...gruppe('Noch offen', of, darfAendern() ? 'Noch keine offenen Ziele. Tippe auf „+ Neues Ziel“.' : 'Keine offenen Ziele.'),
            ...gruppe('Erreicht', er, 'Noch nichts erreicht.')
        );
    }

    // --- Laden ---
    const ladeStatus = el('p', { class: 'meldung besitz-lade', attrs: { role: 'status', 'aria-live': 'polite' } });
    async function laden() {
        ladeStatus.textContent = daten ? 'Aktualisiere …' : 'Lädt …';
        try {
            const d = await api('gemeinsam', 'bucket');
            daten = { ziele: Array.isArray(d.ziele) ? d.ziele : [], projekte: Array.isArray(d.projekte) ? d.projekte : [], rolle: d.rolle || '' };
            ladeStatus.textContent = '';
            zeigeListe();
        } catch (e) {
            ladeStatus.textContent = 'Laden fehlgeschlagen: ' + e.message
                + (e.code === 'aktion' ? ' Bitte im Sheet „Gemeinsam“ die neue Fassung des Skripts einfügen, „einrichten“ ausführen und bereitstellen (Schritt 14.1).' : '');
        }
    }

    const neuKnopf = el('button', { class: 'knopf knopf-bereich', text: '+ Neues Ziel', attrs: { type: 'button', hidden: true }, on: { click: () => zeigeForm(null) } });
    // Rosé der Bucket List bleibt (Wunsch der Person, 23.12.2026): data-bereich setzt --bereich für diesen Teil
    const box = el('div', { class: 'bucket', attrs: { id: 'projekte-teil-bucket', 'data-bereich': 'bucketlist' } }, [
        el('div', { class: 'bucket-kopf' }, [neuKnopf]),
        ladeStatus,
        listeStatus,
        reiheStatus,
        listeBox,
        dialog
    ]);
    zeigeListe();
    return { box, laden, waehle, liste: () => listeWahl };
}
