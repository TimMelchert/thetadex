// Finanzen → Auswertung: Monats- oder Jahresbilanz mit Einnahmen und Ausgaben, Budget-Balken mit festen Ausgaben und Einnahmen,
// Kacheln mit Rückzahlungen, Vergleich (Vormonat, Durchschnitt, Vorjahr), Fazit (finanzen-fazit.js), Listen mit Balken für Ausgaben
// und Einnahmen, Säulen nach Rückzahlungen, Kategorien gegen Vorjahr, Kacheln der größten Kategorien,
// größte Ausgaben und letzte Buchungen (Aktion „buchungen“, nur bei Bedarf geladen), Vermögensverlauf, mit Haken für Rückzahlungen,
// Jahresverlauf (Säulen und Linie), Jahrestabelle mit Summe, Durchschnitt, Budget und Sparquote, Bafög (aufgeklappt, zum Zuklappen).
// Die Kategorien kommen allgemein vom Skript (Aktion „analyse“, Feld „kategorien“), keine Namen im Code.
// Chart.js liegt als lokale Datei in vendor/ und wird erst hier geladen (docs/STAND.md, Abschnitt 4).

import { el, leeren, euro, MONATE } from '../ui/dom.js';
import { api } from '../api.js';
import { zeigeFazit, festePosten, zuschussGebucht, fixGebucht, budgetTeile, verrechne } from './finanzen-fazit.js';
import { zumMonat } from './finanzen-preise.js';
import { abosDialog, abosVon } from './finanzen-abos.js';

// Farben der Diagramme, in Hell und Dunkel gut zu unterscheiden
const FARBEN = ['#E07A5F', '#8DB580', '#E2A23B', '#B5838D', '#7FA7A0', '#C9784A', '#D4B483', '#6D9DC5', '#A5668B',
    '#5B8E7D', '#F2CC8F', '#9C6644', '#81B29A', '#BC4749', '#8E9AAF', '#C08497', '#6A994E', '#DDA15E'];

const norm = (t) => String(t == null ? '' : t).trim().toLowerCase();
const monatNr = (name) => MONATE.findIndex((m) => m.slice(0, 3).toLowerCase() === norm(name).slice(0, 3)) + 1;
// Fortlaufende Nummer eines Monats (Januar 2026 kommt direkt nach Dezember 2025)
const zeitIndex = (m) => Number(m.jahr) * 12 + monatNr(m.monat) - 1;
const hatDaten = (m) => Math.abs(Number(m.ausgabenGesamt) || 0) + Math.abs(Number(m.einnahmenGesamt) || 0) > 0.005;
// Anteil der Einnahmen, der übrig bleibt (Bilanz geteilt durch Einnahmen)
const sparquote = (bilanz, einnahmen) => (Number(einnahmen) > 0.005 ? Math.round((Number(bilanz) / Number(einnahmen)) * 100) + ' %' : '–');
const plusMinus = (v) => (v >= 1 ? 'finanz-plus' : v <= -1 ? 'finanz-minus' : '');

// Ausgaben je Kategorie: nach Rückzahlungen, wo es eine Netto-Spalte gibt, sonst brutto (gleich für Säulen und Vorjahr).
// Wie „Monatsnetto“ im Sheet: Ein Plus in einer Netto-Spalte (mehr zurück als ausgegeben) zählt als 0, nicht als Ausgabe.
function ausgabenJeKategorie(kat) {
    const netto = (kat && kat.netto) || {};
    const aus = {};
    for (const [n, v] of Object.entries((kat && kat.aus) || {})) {
        const nettoName = Object.keys(netto).find((x) => norm(x) === norm(n));
        aus[n] = nettoName !== undefined ? Math.max(0, -(Number(netto[nettoName]) || 0)) : Math.abs(Number(v) || 0);
    }
    return aus;
}

// Chart.js einmal nachladen (klassisches Skript aus vendor/, setzt window.Chart)
let chartLaden = null;
function ladeChart() {
    if (window.Chart) return Promise.resolve(window.Chart);
    if (!chartLaden) {
        chartLaden = new Promise((ok, fehler) => {
            const s = document.createElement('script');
            s.src = 'vendor/chart.umd.js';
            s.onload = () => ok(window.Chart);
            s.onerror = () => { chartLaden = null; fehler(new Error('Diagramme konnten nicht geladen werden.')); };
            document.head.append(s);
        });
    }
    return chartLaden;
}

// Chart.js laden und die Farben des Aussehens (hell oder dunkel) übernehmen
async function chartBereit() {
    const Chart = await ladeChart();
    const stil = getComputedStyle(document.documentElement);
    Chart.defaults.color = stil.getPropertyValue('--schrift-leise').trim() || '#5C5853';
    Chart.defaults.borderColor = stil.getPropertyValue('--linie').trim() || '#D9D6D0';
    Chart.defaults.font.family = getComputedStyle(document.body).fontFamily;
    Chart.defaults.locale = 'de-DE';  // Zahlen an den Achsen mit Punkt und Komma wie im Deutschen
    return { Chart, farbe: (name, ersatz) => stil.getPropertyValue(name).trim() || ersatz };
}

// Summe aller Monate eines Jahres, auch in den Kategorien
function jahresSumme(liste, jahr) {
    const summe = { jahr, monat: 'Ganzes Jahr', istJahr: true, kategorien: { aus: {}, ein: {}, netto: {} } };
    for (const m of liste) {
        for (const [k, v] of Object.entries(m)) {
            if (typeof v === 'number' && k !== 'jahr') summe[k] = (summe[k] || 0) + v;
        }
        for (const art of ['aus', 'ein', 'netto']) {
            for (const [name, v] of Object.entries((m.kategorien || {})[art] || {})) {
                summe.kategorien[art][name] = (summe.kategorien[art][name] || 0) + v;
            }
        }
    }
    return summe;
}

// box: Behälter der Ansicht. einstellungen(): liefert die zuletzt geladenen Einstellungen (Rückzahlungen, Eigenanteile).
export function auswertung(box, einstellungen) {
    let daten = null;
    let wahl = null;        // „M|2026|Oktober“ oder „J|2026“
    let tabellenJahr = null;
    let buchCache = {};       // geladene Buchungen je Monat oder Jahr (nur im Speicher, nie im Gerät)
    let buchSchluessel = null;
    let buchListe = [];
    let buchIstJahr = false;
    let alleZeigen = false;
    const charts = {};

    const status = el('p', { class: 'meldung', attrs: { role: 'status', 'aria-live': 'polite' } });
    const monatWahl = el('select', { attrs: { id: 'finanz-monat', 'aria-label': 'Monat wählen' }, on: { change: () => { wahl = monatWahl.value; zeige(); } } });
    const bilanzTitel = el('span', { class: 'leise' });
    const bilanzWert = el('span', { class: 'finanz-gesamt-wert' });
    const kopfEin = el('dd');
    const kopfAus = el('dd');
    const fazitBox = el('div', { class: 'finanz-fazit' });
    const fixBox = el('div');  // feste Ausgaben und feste Einnahmen, je zum Aufklappen
    const listeAus = el('ul', { class: 'finanz-anteile' });
    const listeEin = el('ul', { class: 'finanz-anteile' });
    const saeulen = el('canvas', { attrs: { 'aria-label': 'Ausgaben nach Rückzahlungen je Kategorie', role: 'img' } });
    const saeulenHinweis = el('p', { class: 'leise klein' });
    const budgetText = el('span');
    const budgetTitel = el('span');
    const budgetBalken = el('div', { class: 'finanz-budget', attrs: { 'aria-hidden': 'true' } });
    const budgetLegende = el('ul', { class: 'finanz-budget-legende' });
    const budgetRest = el('p', { class: 'leise klein finanz-budget-rest' });
    const kacheln = el('div', { class: 'finanz-netto' });         // Kategorien mit Rückzahlungen
    const katKacheln = el('div', { class: 'finanz-netto finanz-netto-vier' });  // größte Kategorien mit Durchschnitt
    const groessteTitel = el('figcaption', { text: 'Größte Ausgaben' });
    const groessteListe = el('ul', { class: 'finanz-buchliste' });
    const buchHinweis = el('p', { class: 'leise klein' });
    const letzteListe = el('ul', { class: 'finanz-buchliste' });
    const alleKnopf = el('button', { class: 'knopf knopf-zweit finanz-alle', attrs: { type: 'button' }, on: { click: () => { alleZeigen = true; zeigeBuchungenListe(); } } });
    const letzteFigur = el('figure', { class: 'karte finanz-ring' }, [el('figcaption', { text: 'Letzte Buchungen' }), letzteListe, alleKnopf]);
    const jahrWahl = el('select', { attrs: { id: 'finanz-tabellenjahr', 'aria-label': 'Jahr der Tabelle' }, on: { change: () => { tabellenJahr = Number(jahrWahl.value); zeigeTabelle(); } } });
    const tabelle = el('tbody');
    const tabelleFuss = el('tfoot');
    const bafoeg = el('dl', { class: 'finanz-konten finanz-bafoeg' });
    const bafoegMonate = el('div');
    const vergleichTitel = el('figcaption', { text: 'Vergleich' });
    const vergleichBox = el('div', { class: 'finanz-tabelle-box' });
    const vorjahrCanvas = el('canvas', { attrs: { 'aria-label': 'Ausgaben je Kategorie gegen Vorjahr', role: 'img' } });
    const vorjahrTitel = el('figcaption', { text: 'Kategorien gegen Vorjahr' });
    const vorjahrHinweis = el('p', { class: 'leise klein' });
    const vorjahrFigur = el('figure', { class: 'karte finanz-ring' }, [
        vorjahrTitel, el('div', { class: 'finanz-diagramm finanz-diagramm-breit' }, [vorjahrCanvas]), vorjahrHinweis
    ]);
    const jahrCanvas = el('canvas', { attrs: { 'aria-label': 'Einnahmen und Ausgaben je Monat mit Bilanz seit Januar', role: 'img' } });
    const jahrHinweis = el('p', { class: 'leise klein' });
    const vermoegenCanvas = el('canvas', { attrs: { 'aria-label': 'Vermögen am Ende jedes Monats', role: 'img' } });
    const vermoegenHinweis = el('p', { class: 'leise klein' });
    const vermoegenFigur = el('figure', { class: 'karte finanz-ring' }, [
        el('figcaption', { text: 'Vermögen am Monatsende' }), el('div', { class: 'finanz-diagramm finanz-diagramm-breit' }, [vermoegenCanvas]), vermoegenHinweis
    ]);
    const jahrFigur = el('figure', { class: 'karte finanz-ring' }, [
        el('figcaption', { text: 'Verlauf im Jahr' }), el('div', { class: 'finanz-diagramm finanz-diagramm-breit' }, [jahrCanvas]), jahrHinweis
    ]);

    // Einstellungen mit den Beträgen, die im gewählten Monat galten; beim Jahr die von heute
    const einstVon = (w) => zumMonat(einstellungen(), zeitIndex(w.istJahr ? daten : w));

    // Overlay „Abos: wer schuldet was?“: öffnet sich über die Kacheln mit Rückzahlungen
    const abos = abosDialog(async (jahr) => {
        const key = 'J|' + jahr;
        if (!buchCache[key]) {
            const antwort = await api('finanzen', 'buchungen', { jahr });
            buchCache[key] = Array.isArray(antwort.buchungen) ? antwort.buchungen : [];
        }
        return buchCache[key];
    });
    const oeffneAbos = () => abos.oeffne(festePosten(einstVon(daten), daten), Number(daten.jahr), monatNr(daten.monat));

    leeren(box);
    box.append(
        abos.dialog,
        el('div', { class: 'karte finanz-staende' }, [
            el('div', { class: 'finanz-monat-zeile finanz-monat-oben' }, [monatWahl]),
            el('p', { class: 'finanz-gesamt' }, [bilanzWert, bilanzTitel]),
            el('dl', { class: 'finanz-konten finanz-kopfzahlen' }, [
                el('div', {}, [el('dt', { text: 'Eingenommen' }), kopfEin]),
                el('div', {}, [el('dt', { text: 'Ausgegeben' }), kopfAus])
            ])
        ]),
        el('div', { class: 'karte' }, [
            el('p', { class: 'finanz-budget-kopf' }, [budgetTitel, budgetText]),
            budgetBalken,
            budgetRest,
            budgetLegende,
            fixBox
        ]),
        kacheln,
        el('figure', { class: 'karte finanz-ring' }, [vergleichTitel, vergleichBox]),
        el('section', { class: 'karte finanz-fazit-karte' }, [el('h2', { text: 'Fazit' }), fazitBox]),
        el('div', { class: 'finanz-ringe' }, [
            el('figure', { class: 'karte finanz-ring' }, [el('figcaption', { text: 'Ausgaben' }), listeAus]),
            el('figure', { class: 'karte finanz-ring' }, [el('figcaption', { text: 'Einnahmen' }), listeEin])
        ]),
        el('figure', { class: 'karte finanz-ring' }, [
            el('figcaption', { text: 'Ausgaben netto' }), el('div', { class: 'finanz-diagramm finanz-diagramm-breit' }, [saeulen]), saeulenHinweis
        ]),
        vorjahrFigur,
        katKacheln,
        el('div', { class: 'finanz-ringe' }, [el('figure', { class: 'karte finanz-ring' }, [groessteTitel, groessteListe, buchHinweis]), letzteFigur]),
        el('div', { class: 'finanz-tabelle-kopf' }, [el('h2', { text: 'Jahresübersicht' }), jahrWahl]),
        jahrFigur,
        vermoegenFigur,
        el('div', { class: 'finanz-tabelle-box' }, [el('table', { class: 'finanz-tabelle' }, [
            el('thead', {}, [el('tr', {}, ['Monat', 'Ausgaben', 'Einnahmen', 'Bilanz', 'Budget', 'Sparquote'].map((t) => el('th', { text: t, attrs: { scope: 'col' } })))]),
            tabelle,
            tabelleFuss
        ])]),
        el('details', { class: 'karte finanz-aufklapp', attrs: { open: true } }, [el('summary', { text: 'Bafög' }), bafoeg, bafoegMonate]),
        el('button', { class: 'knopf knopf-zweit finanz-neu', text: 'Neu laden', attrs: { type: 'button' }, on: { click: () => laden(true) } }),
        status
    );

    const istAktuell = (m) => Number(m.jahr) === Number(daten.jahr) && norm(m.monat) === norm(daten.monat);
    const schluessel = (m) => 'M|' + m.jahr + '|' + m.monat;

    function werte() {
        const monate = daten.monate || [];
        if (wahl && wahl.startsWith('J|')) {
            const jahr = Number(wahl.slice(2));
            return jahresSumme(monate.filter((m) => m.jahr === jahr && (hatDaten(m) || istAktuell(m))), jahr);
        }
        return monate.find((m) => schluessel(m) === wahl) || daten;
    }

    function baueAuswahl() {
        const sichtbar = (daten.monate || []).filter((m) => istAktuell(m) || Math.abs(m.ausgabenGesamt) + Math.abs(m.einnahmenGesamt) > 0.005);
        const jahre = [...new Set(sichtbar.map((m) => m.jahr))].sort((a, b) => b - a);
        leeren(monatWahl);
        for (const j of jahre) {
            const gruppe = el('optgroup', { attrs: { label: String(j) } }, [el('option', { text: 'Ganzes Jahr ' + j, attrs: { value: 'J|' + j } })]);
            sichtbar.filter((m) => m.jahr === j).sort((a, b) => monatNr(b.monat) - monatNr(a.monat)).forEach((m) => {
                gruppe.append(el('option', { text: m.monat + ' ' + j + (istAktuell(m) ? ' (aktuell)' : ''), attrs: { value: schluessel(m) } }));
            });
            monatWahl.append(gruppe);
        }
        const werteListe = [...monatWahl.options].map((o) => o.value);
        const aktuell = (daten.monate || []).filter(istAktuell).map(schluessel)[0];
        if (!werteListe.includes(wahl)) wahl = aktuell || werteListe[0] || null;
        if (wahl) monatWahl.value = wahl;

        leeren(jahrWahl);
        jahre.forEach((j) => jahrWahl.append(el('option', { text: String(j), attrs: { value: String(j) } })));
        if (!jahre.includes(tabellenJahr)) tabellenJahr = jahre.includes(Number(daten.tabellenJahr)) ? Number(daten.tabellenJahr) : (jahre[0] || null);
        if (tabellenJahr != null) jahrWahl.value = String(tabellenJahr);
    }

    function zeigeTabelle() {
        leeren(tabelle);
        leeren(tabelleFuss);
        const imJahr = (daten.monate || []).filter((x) => x.jahr === tabellenJahr);
        for (const m of imJahr) {
            const s = schluessel(m);
            const waehlbar = [...monatWahl.options].some((o) => o.value === s);
            const zeile = el('tr', { class: (waehlbar ? 'klickbar' : '') + (s === wahl ? ' gewaehlt' : '') }, [
                el('th', { text: m.monat, attrs: { scope: 'row' } }),
                el('td', { text: euro(m.ausgabenGesamt) }),
                el('td', { text: euro(m.einnahmenGesamt) }),
                el('td', { class: plusMinus(m.bilanz), text: euro(m.bilanz) }),
                el('td', { text: euro(m.budgetMonat) }),
                el('td', { text: hatDaten(m) ? sparquote(m.bilanz, m.einnahmenGesamt) : '–' })
            ]);
            if (waehlbar) {
                zeile.tabIndex = 0;
                const waehle = () => { wahl = s; monatWahl.value = s; zeige(); };
                zeile.addEventListener('click', waehle);
                zeile.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); waehle(); } });
            }
            tabelle.append(zeile);
        }

        // Summe und Durchschnitt nur über Monate mit Buchungen (und den aktuellen Monat)
        const mitDaten = imJahr.filter((m) => hatDaten(m) || istAktuell(m));
        if (mitDaten.length) {
            const s = jahresSumme(mitDaten, tabellenJahr);
            const n = mitDaten.length;
            const fussZeile = (titel, teiler) => el('tr', { class: 'finanz-summe' }, [
                el('th', { text: titel, attrs: { scope: 'row' } }),
                el('td', { text: euro((s.ausgabenGesamt || 0) / teiler) }),
                el('td', { text: euro((s.einnahmenGesamt || 0) / teiler) }),
                el('td', { class: plusMinus((s.bilanz || 0) / teiler), text: euro((s.bilanz || 0) / teiler) }),
                el('td', { text: euro((s.budgetMonat || 0) / teiler) }),
                el('td', { text: sparquote(s.bilanz, s.einnahmenGesamt) })
            ]);
            tabelleFuss.append(fussZeile('Summe', 1), fussZeile('Ø pro Monat', n));
        }
        zeigeJahrDiagramm(mitDaten.slice().sort((a, b) => monatNr(a.monat) - monatNr(b.monat)));
    }

    // Verlauf im Jahr: Säulen für Einnahmen und Ausgaben je Monat, Linie für die Bilanz seit Januar (aufsummiert)
    async function zeigeJahrDiagramm(liste) {
        let c;
        try {
            c = await chartBereit();
        } catch (e) {
            status.textContent = e.message;
            return;
        }
        if (charts.jahr) charts.jahr.destroy();
        let summe = 0;
        const kumuliert = liste.map((m) => Math.round((summe += Number(m.bilanz) || 0) * 100) / 100);
        charts.jahr = new c.Chart(jahrCanvas, {
            data: {
                labels: liste.map((m) => String(m.monat).slice(0, 3)),
                datasets: [
                    { type: 'line', label: 'Bilanz seit Januar', data: kumuliert, borderColor: c.farbe('--schrift', '#1C1B19'), backgroundColor: c.farbe('--schrift', '#1C1B19'), borderWidth: 2, pointRadius: 3, fill: false },
                    { type: 'bar', label: 'Einnahmen', data: liste.map((m) => Number(m.einnahmenGesamt) || 0), backgroundColor: c.farbe('--knopf-gruen', '#2E7D32'), borderWidth: 0 },
                    { type: 'bar', label: 'Ausgaben', data: liste.map((m) => Math.abs(Number(m.ausgabenGesamt) || 0)), backgroundColor: c.farbe('--knopf-rot', '#B3261E'), borderWidth: 0 }
                ]
            },
            options: {
                responsive: true, maintainAspectRatio: false,
                plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 11 }, padding: 8 } } },
                scales: { x: { grid: { display: false } } }
            }
        });
        jahrHinweis.textContent = liste.length
            ? 'So liest du es: Grün ist, was im Monat reinkam, rot, was rausging. Die Linie zählt seit Januar zusammen, was übrig blieb. Steigt sie, war der Monat im Plus, fällt sie, im Minus. Stand: ' + euro(kumuliert[kumuliert.length - 1]) + ' (Ende ' + liste[liste.length - 1].monat + ').'
            : 'Für dieses Jahr gibt es noch keine Buchungen.';
    }

    // Vermögensverlauf: Stand aller Konten am Ende jedes Monats (vom Skript rückwärts vom heutigen Stand gerechnet)
    async function zeigeVermoegen() {
        const v = daten.vermoegen;
        const verlauf = v && Array.isArray(v.verlauf) ? v.verlauf : [];
        vermoegenFigur.hidden = !v;
        if (!v) return;
        if (charts.vermoegen) { charts.vermoegen.destroy(); charts.vermoegen = null; }
        if (!verlauf.length) {
            vermoegenHinweis.textContent = 'Noch keine Werte.';
            return;
        }
        let c;
        try {
            c = await chartBereit();
        } catch (e) {
            status.textContent = e.message;
            return;
        }
        if (charts.vermoegen) charts.vermoegen.destroy();
        charts.vermoegen = new c.Chart(vermoegenCanvas, {
            type: 'line',
            data: {
                labels: verlauf.map((p) => MONATE[p.monat - 1].slice(0, 3) + ' ' + String(p.jahr).slice(2)),
                datasets: [{ label: 'Vermögen', data: verlauf.map((p) => p.wert), borderColor: c.farbe('--farbe-finanzen', '#8DB580'),
                    backgroundColor: c.farbe('--farbe-finanzen', '#8DB580'), borderWidth: 2, pointRadius: verlauf.length > 36 ? 0 : 2, fill: false, tension: 0.2 }]
            },
            options: {
                responsive: true, maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: { x: { ticks: { font: { size: 10 }, maxRotation: 0, autoSkip: true, maxTicksLimit: 8 }, grid: { display: false } } }
            }
        });
        const letzter = verlauf[verlauf.length - 1];
        vermoegenHinweis.textContent = 'Heute: ' + euro(letzter.wert) + '.'
            + (v.fehlend && v.fehlend.length ? ' Nicht gefunden: Spalte „Haben aktuell“ in ' + v.fehlend.join(', ') + '.' : '');
    }

    // Vergleichswerte: beim Monat Vormonat, Durchschnitt der 12 Monate davor und Vorjahresmonat;
    // beim Jahr dasselbe Stück des Vorjahres (zum Beispiel Januar bis November).
    function vergleichsWerte(w) {
        const monate = daten.monate || [];
        if (w.istJahr) {
            const eigene = monate.filter((m) => m.jahr === w.jahr && (hatDaten(m) || istAktuell(m)));
            const bis = Math.max(0, ...eigene.map((m) => monatNr(m.monat)));
            const teil = bis >= 1 && bis < 12 ? ' (Jan–' + MONATE[bis - 1].slice(0, 3) + ')' : '';
            const vor = monate.filter((m) => m.jahr === w.jahr - 1 && monatNr(m.monat) <= (bis || 12) && hatDaten(m));
            const vorjahr = vor.length ? [String(w.jahr - 1), jahresSumme(vor, w.jahr - 1)] : null;
            const n = eigene.length || 1;
            const schnitt = { ausgabenGesamt: (w.ausgabenGesamt || 0) / n, einnahmenGesamt: (w.einnahmenGesamt || 0) / n, bilanz: (w.bilanz || 0) / n };
            return { spalten: [[String(w.jahr), w], ...(vorjahr ? [vorjahr] : []), ['Ø Monat', schnitt]], vorjahr, teil };
        }
        const i = zeitIndex(w);
        const finde = (k) => monate.find((m) => zeitIndex(m) === k && hatDaten(m));
        const vormonat = finde(i - 1);
        const davor = monate.filter((m) => hatDaten(m) && zeitIndex(m) < i && zeitIndex(m) >= i - 12);
        const spalten = [[String(w.monat), w]];
        if (vormonat) spalten.push([String(vormonat.monat), vormonat]);
        if (davor.length) {
            const s = jahresSumme(davor, 0);
            spalten.push(['Ø ' + davor.length + ' Mon.', { ausgabenGesamt: s.ausgabenGesamt / davor.length, einnahmenGesamt: s.einnahmenGesamt / davor.length, bilanz: s.bilanz / davor.length }]);
        }
        const vj = finde(i - 12);
        return { spalten, vorjahr: vj ? [vj.monat + ' ' + vj.jahr, vj] : null, teil: '' };
    }

    function zeigeVergleich(v, w) {
        leeren(vergleichBox);
        vergleichTitel.textContent = w.istJahr ? 'Vergleich mit dem Vorjahr' + v.teil : 'Vergleich mit den Monaten davor';
        if (v.spalten.length < 2) {
            vergleichBox.append(el('p', { class: 'leise klein', text: 'Noch keine Werte zum Vergleichen.' }));
            return;
        }
        const zeilen = [['Ausgaben', 'ausgabenGesamt'], ['Einnahmen', 'einnahmenGesamt'], ['Bilanz', 'bilanz']];
        vergleichBox.append(el('table', { class: 'finanz-tabelle finanz-vergleich' }, [
            el('thead', {}, [el('tr', {}, [el('th', { text: '', attrs: { scope: 'col' } }), ...v.spalten.map(([t]) => el('th', { text: t, attrs: { scope: 'col' } }))])]),
            el('tbody', {}, zeilen.map(([titel, feld]) => el('tr', {}, [
                el('th', { text: titel, attrs: { scope: 'row' } }),
                ...v.spalten.map(([, werte]) => {
                    const zahl = Number(werte[feld]) || 0;
                    return el('td', { class: feld === 'bilanz' ? plusMinus(zahl) : '', text: euro(feld === 'ausgabenGesamt' ? Math.abs(zahl) : zahl) });
                })
            ])))
        ]));
    }

    // Kategorien gegen Vorjahr: Ausgaben je Kategorie jetzt und im selben Zeitraum ein Jahr davor
    async function zeigeVorjahr(v, w) {
        vorjahrFigur.hidden = !v.vorjahr;
        if (charts.vorjahr) { charts.vorjahr.destroy(); charts.vorjahr = null; }
        if (!v.vorjahr) return;
        let c;
        try {
            c = await chartBereit();
        } catch (e) {
            status.textContent = e.message;
            return;
        }
        const jetzt = ausgabenJeKategorie(w.kategorien);
        const vorher = ausgabenJeKategorie(v.vorjahr[1].kategorien);
        const namen = [...new Set([...Object.keys(jetzt), ...Object.keys(vorher)])]
            .filter((n) => (jetzt[n] || 0) > 0.1 || (vorher[n] || 0) > 0.1)
            .sort((a, b) => (jetzt[b] || 0) - (jetzt[a] || 0));
        const titelJetzt = w.istJahr ? v.spalten[0][0] : w.monat + ' ' + w.jahr;
        vorjahrTitel.textContent = 'Kategorien: ' + titelJetzt + ' gegen ' + v.vorjahr[0] + v.teil;
        if (charts.vorjahr) charts.vorjahr.destroy();
        charts.vorjahr = new c.Chart(vorjahrCanvas, {
            type: 'bar',
            data: {
                labels: namen,
                datasets: [
                    { label: titelJetzt, data: namen.map((n) => jetzt[n] || 0), backgroundColor: c.farbe('--farbe-finanzen', '#8DB580'), borderWidth: 0 },
                    { label: v.vorjahr[0], data: namen.map((n) => vorher[n] || 0), backgroundColor: c.farbe('--schrift-leise', '#5C5853'), borderWidth: 0 }
                ]
            },
            options: {
                responsive: true, maintainAspectRatio: false,
                plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 11 }, padding: 8 } } },
                scales: { x: { ticks: { font: { size: 10 }, maxRotation: 60 }, grid: { display: false } }, y: { beginAtZero: true } }
            }
        });
        vorjahrHinweis.textContent = 'Ausgaben netto, größte Kategorie zuerst.';
    }

    // Feste Ausgaben und feste Einnahmen: Zwecke mit Betrag im Blatt „Einstellungen“ (Spalte „betrag“).
    // Was Einnahme und was Ausgabe ist, entscheidet festePosten (finanzen-fazit.js).
    // Bezahlt bzw. eingegangen = im Monat gibt es eine Buchung mit diesem Zweck.
    function zeigeFixkosten(w) {
        leeren(fixBox);
        // Beim Jahr zählt in jedem Monat der Betrag, der dort galt
        const monate = w.istJahr ? (daten.monate || []).filter((m) => m.jahr === w.jahr && (hatDaten(m) || istAktuell(m))) : [w];
        const jeMonat = monate.map((m) => festePosten(einstVon(m), daten)
            // Spalte „monate“: nur in diesen Monaten fällig (zum Beispiel einmal im Jahr im September). Leer = jeden Monat.
            .filter((z) => !Array.isArray(z.monate) || !z.monate.length || z.monate.includes(monatNr(m.monat))));
        const soll = new Map();
        jeMonat.flat().forEach((z) => soll.set(norm(z.zweck), (soll.get(norm(z.zweck)) || 0) + z.betrag));
        const fest = [...new Map(jeMonat.flat().map((z) => [norm(z.zweck), z])).values()];
        fixBox.hidden = !fest.length;
        if (!fest.length) return;
        if (!daten.zweckAusgaben || !daten.zweckEinnahmen) {
            fixBox.append(el('details', { class: 'finanz-aufklapp finanz-fix' }, [el('summary', { text: 'Fixkosten und Fix-Einnahmen' }),
                el('p', { class: 'leise klein', text: 'Dafür bitte die neue Code.gs im Finanz-Skript bereitstellen (Neue Version).' })]));
            return;
        }
        const summe = (quelle, name) => monate.reduce((s, m) => s + (Number((quelle[m.jahr + '-' + monatNr(m.monat)] || {})[norm(name)]) || 0), 0);

        const gruppe = (titel, wort, liste, quelle) => {
            if (!liste.length) return;
            const zeilen = liste.map((z) => ({ name: z.name, soll: soll.get(norm(z.zweck)), ist: (!w.istJahr && !z.einnahme
                ? fixGebucht(z, daten, w.jahr + '-' + monatNr(w.monat), buchCache['M|' + w.jahr + '|' + MONATE[monatNr(w.monat) - 1]]) : summe(quelle, z.zweck))
                + (z.zuschuss ? monate.reduce((s, m) => s + zuschussGebucht(z, daten, m.jahr + '-' + monatNr(m.monat)), 0) : 0) }));
            const summeIst = zeilen.reduce((s, z) => s + z.ist, 0);
            const summeSoll = zeilen.reduce((s, z) => s + z.soll, 0);
            const anzahl = zeilen.filter((z) => z.ist > 0.005).length;
            const ul = el('ul', { class: 'finanz-haken' });
            for (const z of zeilen) {
                const ok = z.ist > 0.005;
                ul.append(el('li', { class: ok ? 'ok' : '' }, [
                    el('span', { class: 'finanz-haken-box', text: ok ? '✓' : '', attrs: { 'aria-hidden': 'true' } }),
                    el('span', { text: z.name + (ok ? '' : ' (offen)') }),
                    el('span', { class: 'finanz-haken-betrag', text: euro(z.ist) + ' / ' + euro(z.soll) })
                ]));
            }
            fixBox.append(el('details', { class: 'finanz-aufklapp finanz-fix' }, [
                el('summary', { text: titel + ': ' + (w.istJahr ? '' : anzahl + ' von ' + zeilen.length + ' ' + wort + ', ') + euro(summeIst) + ' von ' + euro(summeSoll) }),
                ul
            ]));
        };
        gruppe('Fixkosten', 'bezahlt', fest.filter((z) => !z.einnahme), daten.zweckAusgaben);
        gruppe('Fix-Einnahmen', 'eingegangen', fest.filter((z) => z.einnahme), daten.zweckEinnahmen);
    }

    // Größte Ausgaben und letzte Buchungen: erst laden, wenn ein Monat oder Jahr gezeigt wird
    async function zeigeBuchungen(w) {
        const jahr = Number(w.jahr);
        const monat = MONATE[monatNr(w.monat) - 1];
        const key = w.istJahr ? 'J|' + jahr : 'M|' + jahr + '|' + monat;
        buchSchluessel = key;
        buchIstJahr = !!w.istJahr;
        alleZeigen = false;
        letzteFigur.hidden = buchIstJahr;
        groessteTitel.textContent = buchIstJahr ? 'Größte Ausgaben im Jahr' : 'Größte Ausgaben im Monat';
        const neu = !buchCache[key];
        if (neu) {
            leeren(groessteListe);
            leeren(letzteListe);
            alleKnopf.hidden = true;
            buchHinweis.textContent = 'Buchungen werden geladen …';
            try {
                const antwort = await api('finanzen', 'buchungen', buchIstJahr ? { jahr } : { jahr, monat });
                buchCache[key] = Array.isArray(antwort.buchungen) ? antwort.buchungen : [];
            } catch (e) {
                if (buchSchluessel === key) {
                    buchHinweis.textContent = e.code === 'aktion'
                        ? 'Für die Buchungen bitte die neue Code.gs im Finanz-Skript bereitstellen (Neue Version).'
                        : 'Buchungen: ' + e.message;
                }
                return;
            }
        }
        if (buchSchluessel !== key) return;
        buchListe = buchCache[key];
        if (neu && !buchIstJahr) zeigeBudget(w);  // mit den Buchungen stimmt „bezahlt“ genauer
        zeigeBuchungenListe();
    }

    function buchZeile(b) {
        const betrag = b.aus > 0 ? -b.aus : b.ein;
        const teile = String(b.datum).split('-');
        return el('li', {}, [
            el('span', { class: 'finanz-buch-datum', text: teile.length === 3 ? teile[2] + '.' + teile[1] + '.' : String(b.datum) }),
            el('span', { class: 'finanz-buch-text' }, [
                el('span', { class: 'finanz-buch-zweck', text: b.zweck || b.kategorie || '–' }),
                el('span', { class: 'leise klein', text: [b.kategorie, b.konto, b.geteilt ? 'geteilt (halb)' : ''].filter(Boolean).join(' · ') })
            ]),
            el('span', { class: 'finanz-buch-betrag ' + (betrag < 0 ? 'finanz-minus' : 'finanz-plus'), text: euro(betrag) })
        ]);
    }

    function zeigeBuchungenListe() {
        leeren(groessteListe);
        leeren(letzteListe);
        const groesste = buchListe.filter((b) => b.aus > 0).sort((a, b) => b.aus - a.aus).slice(0, buchIstJahr ? 10 : 5);
        groesste.forEach((b) => groessteListe.append(buchZeile(b)));
        buchHinweis.textContent = groesste.length ? '' : 'Keine Ausgaben.';
        const neueste = buchListe.slice().sort((a, b) => String(b.datum).localeCompare(String(a.datum)));
        (alleZeigen ? neueste : neueste.slice(0, 10)).forEach((b) => letzteListe.append(buchZeile(b)));
        if (!neueste.length) letzteListe.append(el('li', { class: 'leise', text: 'Keine Buchungen.' }));
        alleKnopf.hidden = alleZeigen || neueste.length <= 10;
        alleKnopf.textContent = 'Alle ' + neueste.length + ' zeigen';
    }

    const kachel = (name, betrag, inhalt, klasse) => el('div', { class: 'finanz-kachel' + (klasse ? ' ' + klasse : '') }, [
        el('p', { class: 'finanz-kachel-name', text: name }), el('p', { class: 'finanz-kachel-wert', text: euro(betrag) }), ...inhalt
    ]);

    // Kategorien mit Rückzahlungen (Blatt „Einstellungen“): Haken je Person und Rest.
    // Wer keinen Soll-Betrag hat, erscheint nur, wenn im Monat etwas gekommen ist.
    function zeigeKacheln(w) {
        leeren(kacheln);
        const e = einstVon(w);
        const rueck = Array.isArray(e.rueckzahlungen) ? e.rueckzahlungen : [];
        const monatsDaten = (daten.rueckzahlungen || {})[w.jahr + '-' + monatNr(w.monat)] || {};
        const mitAbo = new Set(abosVon(festePosten(e, daten)).map((p) => p.kategorie));
        // Kachel mit Abo: ein Tippen irgendwo öffnet das Overlay, der Knopf macht es auch mit der Tastatur erreichbar
        const zeigeKachel = (name, betrag, inhalt, klasse) => {
            const hatAbo = mitAbo.has(norm(name));
            const k = kachel(name, betrag, hatAbo ? [...inhalt, el('button', { class: 'finanz-kachel-knopf', text: 'Wer schuldet was?', attrs: { type: 'button' } })] : inhalt,
                [klasse, hatAbo ? 'finanz-kachel-offen' : ''].filter(Boolean).join(' '));
            if (hatAbo) k.addEventListener('click', oeffneAbos);
            kacheln.append(k);
        };
        for (const [name, netto] of Object.entries((w.kategorien || {}).netto || {})) {
            const alleHier = rueck.filter((p) => norm(p.kategorie) === norm(name));
            if (!alleHier.length) continue;
            if (w.istJahr) {
                zeigeKachel(name, netto, []);
                continue;
            }
            const gezahlt = (p) => monatsDaten[norm(p.zweck) + '|' + norm(name)] || 0;
            const personen = alleHier.filter((p) => Number(p.betrag) > 0 || gezahlt(p) > 0);
            const eigenAnteil = Number(Object.entries(e.eigenanteile || {}).find(([k]) => norm(k) === norm(name))?.[1]) || 0;
            let rest = Math.round(Math.max(0, Math.abs(netto) - eigenAnteil) * 100) / 100;
            if (netto < 0) rest = -rest;
            const zeile = (ok, text, betrag) => el('li', { class: ok ? 'ok' : '' }, [
                el('span', { class: 'finanz-haken-box', text: ok ? '✓' : '', attrs: { 'aria-hidden': 'true' } }),
                el('span', { text }), el('span', { class: 'finanz-haken-betrag', text: betrag })
            ]);
            // Zahlt dieselbe Person in der Kategorie für mehrere Zwecke (ab 1.13.28), steht der Zweck statt des Namens da
            const liste = el('ul', { class: 'finanz-haken' }, personen.map((p) => zeile(gezahlt(p) > 0,
                (personen.filter((x) => norm(x.name) === norm(p.name)).length > 1 ? p.zweck : p.name) + (gezahlt(p) > 0 ? '' : ' (offen)'),
                gezahlt(p) > 0 ? euro(gezahlt(p)) : '')));
            if (eigenAnteil > 0) liste.append(zeile(true, 'Ich', euro(eigenAnteil)));
            zeigeKachel(name, rest, [liste], rest === 0 && personen.every((p) => gezahlt(p) > 0) ? 'erledigt' : '');
        }
        kacheln.hidden = !kacheln.childElementCount;
    }

    // Die vier Kategorien, für die im Schnitt am meisten ausgegeben wird (ohne die mit Rückzahlungen oben), gegen den Durchschnitt.
    // Monat: die 12 Monate davor. Jahr: Summe und Schnitt im Monat.
    function zeigeKategorieKacheln(w, info) {
        leeren(katKacheln);
        const rueck = einstVon(w).rueckzahlungen;
        const oben = new Set(Object.keys((w.kategorien || {}).netto || {}).map(norm).filter((n) => rueck.some((p) => norm(p.kategorie) === n)));
        const jetzt = new Map(verrechne(w.kategorien).aus);
        const eigene = (daten.monate || []).filter((m) => m.jahr === w.jahr && hatDaten(m)).length || 1;
        const basis = w.istJahr ? { w, anzahl: eigene } : info.davor && info.davor.anzahl ? info.davor : null;
        const schnitt = basis ? verrechne(basis.w.kategorien).aus.map(([n, v]) => [n, v / basis.anzahl]) : [...jetzt].map(([n]) => [n, null]);
        for (const [name, mittel] of schnitt.filter(([n]) => !oben.has(norm(n))).slice(0, 4)) {
            const betrag = jetzt.get(name) || 0;
            const ganz = (v) => Math.round(v).toLocaleString('de-DE') + '\u00A0€';
            const zeilen = [];
            let klasse = '';
            if (mittel !== null) zeilen.push('Ø im Monat ' + ganz(mittel));
            if (mittel !== null && !w.istJahr) {
                const mehr = Math.round(betrag - mittel);
                klasse = mehr > 0 ? 'mehr' : 'erledigt';
                zeilen.push(mehr > 0 ? ganz(mehr) + ' mehr als sonst' : info.aktuell ? 'noch ' + ganz(-mehr) + ' bis zum Schnitt' : ganz(-mehr) + ' weniger als sonst');
            }
            katKacheln.append(kachel(name, betrag, zeilen.map((t) => el('p', { class: 'leise klein finanz-kachel-text', text: t })), klasse));
        }
        katKacheln.hidden = !katKacheln.childElementCount;
    }

    // Anteile als Liste mit Balken, größter Betrag zuerst: Name, Betrag, Anteil in Prozent
    function zeigeAnteile(ul, liste) {
        leeren(ul);
        const sortiert = liste.slice().sort((a, b) => b[1] - a[1]);
        const gesamt = sortiert.reduce((s, x) => s + x[1], 0);
        for (const [name, betrag, farbe] of sortiert) {
            const balken = el('span', { class: 'finanz-anteil-balken', attrs: { 'aria-hidden': 'true' } });
            balken.style.width = (betrag / sortiert[0][1]) * 100 + '%';
            balken.style.background = farbe;
            ul.append(el('li', {}, [
                el('span', { text: name }),
                el('span', { class: 'finanz-anteil-zahl', text: euro(betrag) }),
                el('span', { class: 'finanz-anteil-zahl leise', text: Math.round((betrag / gesamt) * 100) + ' %' }),
                balken
            ]));
        }
        if (!sortiert.length) ul.append(el('li', { class: 'leise', text: 'Keine Buchungen.' }));
    }

    async function zeigeDiagramme(w) {
        const kat = w.kategorien || { aus: {}, ein: {}, netto: {} };
        // Farbe je Kategorie fest nach ihrer Stelle in der Ausgaben-Liste, damit Liste und Säulen gleich aussehen
        const ausNamen = Object.keys(kat.aus || {});
        const farbe = (name, i) => FARBEN[(ausNamen.includes(name) ? ausNamen.indexOf(name) : i) % FARBEN.length];
        const anteile = (obj, farbeVon) => Object.entries(obj || {}).filter(([, v]) => Math.abs(v) > 0.1).map(([n, v], i) => [n, Math.abs(v), farbeVon(n, i)]);
        zeigeAnteile(listeAus, anteile(kat.aus, farbe));
        // Einnahmen: eigene Farbreihe ab der Mitte, damit sie sich von den Ausgaben abheben
        zeigeAnteile(listeEin, anteile(kat.ein, (n, i) => FARBEN[(i + 7) % FARBEN.length]));

        let Chart;
        try {
            ({ Chart } = await chartBereit());
        } catch (e) {
            status.textContent = e.message;
            return;
        }

        // Säulen: netto, wo es eine Netto-Spalte gibt, sonst brutto
        const ausgaben = ausgabenJeKategorie(kat);
        const saeulenDaten = ausNamen.map((n, i) => [n, ausgaben[n] || 0, farbe(n, i)]).filter((x) => x[1] > 0.1);
        if (charts.saeulen) charts.saeulen.destroy();
        const datasets = [{ type: 'bar', label: 'Ausgaben', data: saeulenDaten.map((x) => x[1]), backgroundColor: saeulenDaten.map((x) => x[2]), borderWidth: 0 }];
        charts.saeulen = new Chart(saeulen, {
            data: { labels: saeulenDaten.map((x) => x[0]), datasets },
            options: {
                responsive: true, maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: { x: { ticks: { font: { size: 10 }, maxRotation: 60 }, grid: { display: false } }, y: { beginAtZero: true } }
            }
        });
        saeulenHinweis.textContent = 'Ausgaben nach Rückzahlungen.';
    }

    // Was das Fazit außer den Summen braucht: Stand, Monate davor, letzte volle Monate
    function fazitInfo(w) {
        const monate = (daten.monate || []).filter(hatDaten);
        const jetzt = (daten.monate || []).find(istAktuell);
        const jetztIndex = jetzt ? zeitIndex(jetzt) : Infinity;
        const buendel = (liste) => (liste.length
            ? { w: jahresSumme(liste, 0), anzahl: liste.length, schluessel: liste.map((m) => m.jahr + '-' + monatNr(m.monat)) } : null);
        const zwischen = (von, bis) => buendel(monate.filter((m) => zeitIndex(m) >= von && zeitIndex(m) < bis));
        const aktuell = w.istJahr ? Number(w.jahr) === Number(daten.jahr) : istAktuell(w);
        const verlauf = (daten.vermoegen && Array.isArray(daten.vermoegen.verlauf)) ? daten.vermoegen.verlauf : [];
        return {
            aktuell,
            schluessel: w.istJahr ? null : w.jahr + '-' + monatNr(w.monat),
            stand: verlauf.length ? verlauf[verlauf.length - 1].wert : null,
            davor: w.istJahr ? null : zwischen(zeitIndex(w) - 12, zeitIndex(w)),
            letzte: zwischen(jetztIndex - 3, jetztIndex),
            vorher: zwischen(jetztIndex - 12, jetztIndex - 3),
            monate: monate.filter((m) => m.jahr === Number(w.jahr))
        };
    }

    // Balken aus Teilen: [Klasse, Betrag]. Die Breite richtet sich nach dem Budget oder, wenn mehr ausgegeben ist, nach allem zusammen.
    function zeigeBalken(teile, breite) {
        leeren(budgetBalken);
        for (const [klasse, betrag] of teile) {
            if (!(betrag > 0) || !(breite > 0)) continue;
            const teil = el('div', { class: 'finanz-budget-teil ' + klasse });
            teil.style.width = Math.min(100, (betrag / breite) * 100) + '%';
            budgetBalken.append(teil);
        }
    }

    // Budget, Fixkosten und Fazit hängen an denselben Teilen. Sind die Buchungen des Monats geladen, wird alles noch einmal gezeigt.
    function zeigeBudget(w) {
        const budget = Number(w.budgetMonat) || 0;
        const info = fazitInfo(w);
        leeren(budgetLegende);
        budgetRest.classList.remove('finanz-budget-frei');
        budgetTitel.textContent = w.istJahr ? 'Budget (Summe Jahr)' : 'Monatsbudget';
        if (w.istJahr) {
            // Jahr: verbraucht = Ausgaben nach Rückzahlungen (Spalte „Monatsnetto“), nicht Einnahmen minus Ausgaben
            const netto = Number(w.nettoGesamt) || 0;
            zeigeBalken([['uebrige', Math.min(netto, budget)], ['drueber', netto - budget]], Math.max(budget, netto));
            budgetText.textContent = budget > 0 ? euro(netto) + ' von ' + euro(budget) : euro(netto) + ' verbraucht';
            budgetRest.textContent = budget > 0
                ? (budget >= netto ? euro(budget - netto) + ' übrig' : euro(netto - budget) + ' über dem Budget')
                : 'Kein Budget eingetragen (Spalte „Budget-Monat“).';
        } else {
            const t = budgetTeile(w, festePosten(einstVon(w), daten), daten, info.schluessel, buchCache['M|' + w.jahr + '|' + MONATE[monatNr(w.monat) - 1]], info.aktuell);
            info.budget = t;
            const drueber = budget > 0 ? Math.max(0, -t.frei) : 0;
            const fix = t.bezahlt + t.offen;
            zeigeBalken([['fix', t.bezahlt], ['fix-offen', t.offen], ['uebrige', Math.max(0, t.uebrige - drueber)], ['drueber', Math.min(drueber, t.uebrige)]],
                Math.max(budget, t.zusammen));
            budgetText.textContent = budget > 0 ? euro(t.zusammen) + ' von ' + euro(budget) : euro(t.zusammen) + ' verbraucht';
            budgetRest.classList.add('finanz-budget-frei');
            budgetRest.textContent = !(budget > 0) ? 'Kein Budget eingetragen (Spalte „Budget-Monat“).'
                : t.frei < 0 ? euro(-t.frei) + ' über dem Budget' + (budget < fix ? ' (schon die Fixkosten sind höher als das Budget)' : '')
                    : info.aktuell ? 'Noch ' + euro(t.frei) + ' frei für Essen und Co.' : euro(t.frei) + ' übrig geblieben';
            [['fix', 'Fixkosten bezahlt (dein Anteil)', t.bezahlt], ['fix-offen', 'Fixkosten noch offen (dein Anteil)', t.offen], ['uebrige', 'Übrige Ausgaben (Essen und Co.)', t.uebrige]]
                .filter(([k, , v]) => v > 0 || k === 'uebrige')
                .forEach(([k, name, v]) => budgetLegende.append(el('li', {}, [
                    el('span', { class: 'finanz-budget-punkt ' + k, attrs: { 'aria-hidden': 'true' } }), el('span', { text: name }),
                    el('span', { class: 'finanz-haken-betrag', text: euro(v) })
                ])));
        }
        zeigeFixkosten(w);
        zeigeFazit(fazitBox, w, info, einstVon(w), daten);
        zeigeKategorieKacheln(w, info);
    }

    // Alle ausgezahlten Monate, je Jahr zum Aufklappen, das neueste Jahr oben und offen
    function zeigeBafoegMonate(liste) {
        leeren(bafoegMonate);
        if (!Array.isArray(liste)) {
            bafoegMonate.append(el('p', { class: 'leise klein', text: 'Für die einzelnen Monate bitte die neue Code.gs im Finanz-Skript bereitstellen (Neue Version).' }));
            return;
        }
        if (liste.length) bafoegMonate.append(el('p', { class: 'leise klein', text: 'Der Monat ist der, für den das Bafög gilt. Das Geld kommt jeweils Ende des Monats davor.' }));
        const jahre = [...new Set(liste.map((m) => m.jahr))].sort((a, b) => b - a);
        jahre.forEach((jahr, i) => {
            const monate = liste.filter((m) => m.jahr === jahr).sort((a, b) => monatNr(b.monat) - monatNr(a.monat));
            bafoegMonate.append(el('details', { class: 'finanz-aufklapp', attrs: i === 0 ? { open: true } : {} }, [
                el('summary', { text: jahr + ': ' + euro(monate.reduce((s, m) => s + m.betrag, 0)) }),
                el('ul', { class: 'finanz-haken' }, monate.map((m) => el('li', {}, [
                    el('span', { text: m.monat }), el('span', { class: 'finanz-haken-betrag', text: euro(m.betrag) })
                ])))
            ]));
        });
    }

    function zeige() {
        const w = werte();
        bilanzTitel.textContent = w.istJahr ? 'Jahresbilanz' : 'Monatsbilanz';
        bilanzWert.textContent = euro(w.bilanz);
        bilanzWert.classList.toggle('finanz-plus', plusMinus(Number(w.bilanz)) === 'finanz-plus');
        bilanzWert.classList.toggle('finanz-minus', plusMinus(Number(w.bilanz)) === 'finanz-minus');
        kopfEin.textContent = euro(w.einnahmenGesamt);
        kopfAus.textContent = euro(Math.abs(Number(w.ausgabenGesamt) || 0));

        zeigeBudget(w);

        zeigeKacheln(w);
        zeigeBuchungen(w);
        const vergleich = vergleichsWerte(w);
        zeigeVergleich(vergleich, w);
        zeigeVorjahr(vergleich, w);
        zeigeTabelle();

        leeren(bafoeg);
        const b = daten.bafoeg || {};
        [['Gesamt erhalten', b.zahlung], ['Darlehen', b.darlehen], ['Rückzahlung', b.rueckzahlung]].forEach(([t, v]) => {
            bafoeg.append(el('div', {}, [el('dt', { text: t }), el('dd', { text: euro(v) })]));
        });
        zeigeBafoegMonate(b.monate);

        status.textContent = (daten.fehlendeSpalten && daten.fehlendeSpalten.length)
            ? 'Hinweis: Diese Spalten fehlen in „Analyse Monate“, Zeile 7: ' + daten.fehlendeSpalten.join(', ')
            : '';
        zeigeDiagramme(w);
    }

    // frisch = am Skript vorbei am Zwischenspeicher (Knopf „Neu laden“)
    async function laden(frisch) {
        status.textContent = 'Auswertung wird geladen …';
        if (!daten) bilanzTitel.textContent = 'Wird geladen …';
        try {
            daten = await api('finanzen', 'analyse', frisch ? { frisch: true } : {});
            buchCache = {};
            if (!daten.monate) daten.monate = [];
            baueAuswahl();
            zeige();
            zeigeVermoegen();
            if (!daten.kategorien) status.textContent = 'Das Finanz-Skript ist noch die alte Fassung: Bitte die neue Code.gs bereitstellen, dann erscheinen die Kategorien.';
        } catch (e) {
            status.textContent = 'Laden fehlgeschlagen: ' + e.message;
        }
    }

    laden();
    return { neuLaden: laden };
}
