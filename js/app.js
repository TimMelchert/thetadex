// Thetadex – Start, Reiterleiste, Routing (#/<bereich>) und Hinweis auf neue Version.

import { VERSION, features, BEREICHE } from './config.js';
import { el, leeren } from './ui/dom.js';
import { istEingerichtet, lesen } from './store.js';
import * as start from './views/start.js';
import * as einstellungen from './views/einstellungen.js';
import { wendeAussehenAn } from './ui/aussehen.js';
import { wischenEinrichten } from './ui/wischen.js';
import * as info from './views/info.js';
import * as nichtgefunden from './views/nichtgefunden.js';
import * as doener from './views/doener.js';
import * as tracking from './views/tracking.js';
import * as finanzen from './views/finanzen.js';
import * as besitz from './views/besitz.js';
import * as einkauf from './views/einkauf.js';
import * as uni from './views/uni.js';
import * as dsa from './views/dsa.js';
import * as karte from './views/karte.js';
import * as visitenkarte from './views/visitenkarte.js';
import * as herbarium from './views/herbarium.js';
import * as packlisten from './views/packlisten.js';
import * as traumtagebuch from './views/traumtagebuch.js';
import * as urlaube from './views/urlaube.js';
import * as amrumFamilie from './views/amrum-familie.js';
import * as projekte from './views/projekte.js';
import * as aktivismus from './views/aktivismus.js';

const aktiv = BEREICHE.filter((b) => features[b.id]);

// Öffentliche Reiter immer, die anderen nur mit Passwort und eingetragener Adresse ihres Skripts.
function sichtbareBereiche() {
    if (!istEingerichtet()) return aktiv.filter((b) => b.oeffentlich);
    const skripte = lesen('skripte', {}) || {};
    return aktiv.filter((b) => b.oeffentlich || (b.skript && skripte[b.skript]));
}

// Adresse → Ansicht. Jeder Reiter hat eine eigene Ansicht.
const ANSICHTEN = {
    '': start,
    einstellungen,
    info
};
ANSICHTEN.doener = doener;
ANSICHTEN.tracking = tracking;
ANSICHTEN.finanzen = finanzen;
ANSICHTEN.besitz = besitz;
ANSICHTEN.einkauf = einkauf;
ANSICHTEN.uni = uni;
ANSICHTEN.dsa = dsa;
// Geteilter Bogen (6.6): #/bogen/<skript>/<schluessel>, ohne Einrichtung, nur lesen
ANSICHTEN.bogen = dsa;
// Gruppen-Link (1.13.8): #/pnp/<skript>, ohne Einrichtung. Bögen nur lesen, Abenteuer schreiben
ANSICHTEN.pnp = dsa;
// Visitenkarte (10.2): #/karte/<skript>/<schluessel>, ohne Einrichtung, nur lesen. Ohne Reiterleiste und Kopf-Links (CSS über data-seite).
ANSICHTEN.karte = karte;
ANSICHTEN.visitenkarte = visitenkarte;
ANSICHTEN.herbarium = herbarium;
// Karteikarten (ab 1.13.68): eigener Reiter, dieselbe Datei wie das Herbarium (gleiche Daten und Formulare)
ANSICHTEN.karteikarten = herbarium;
// Bucket List ab 1.13.53 im Reiter „Projekte & Bucket“: alte Adresse (Lesezeichen) weiterleiten
ANSICHTEN.bucketlist = { render: () => location.replace('#/projekte/bucket') };
ANSICHTEN.packlisten = packlisten;
ANSICHTEN.traumtagebuch = traumtagebuch;
ANSICHTEN.urlaube = urlaube;
// Familien-Link (22.3): #/amrum/<skript>, ohne Einrichtung, mit eigenem Familien-Passwort. Zeigt nur die Amrum-Karte
ANSICHTEN.amrum = amrumFamilie;
ANSICHTEN.projekte = projekte;
ANSICHTEN.aktivismus = aktivismus;

// Baut die Leiste nur neu, wenn sich die sichtbaren Reiter geändert haben (z. B. nach der Einrichtung).
let leisteFuer = '';
function baueReiter(sichtbar) {
    // Bereiche mit nurBreit (Visitenkarte) stehen am PC in der Seitenleiste, am Handy nur auf der Startseite (CSS .reiter-nur-breit)
    const schluessel = sichtbar.map((b) => b.id).join(',');
    // Ab 1.13.16 (Wunsch der Person, 6.12.2026): Ohne einen Reiter für die Leiste unten (Besucher eines geteilten Links)
    // stünde dort nur der Knopf „Start“ allein am linken Rand. Dann zeigt das Handy die Leiste gar nicht (CSS body[data-nur-start]).
    document.body.toggleAttribute('data-nur-start', !sichtbar.some((b) => !b.nurBreit));
    if (schluessel === leisteFuer) return;
    leisteFuer = schluessel;
    const leiste = document.getElementById('reiter');
    leeren(leiste);
    // Knopf „Start“ (16.3, Wunsch der Person, 23.11.2026): Thetadex-Icon in der Mitte der Leiste unten, führt zur Startseite.
    // Mitte = nach der Hälfte der Reiter ohne nurBreit (bei der Person nach Projekte). Ab 1.8.4 nur am Handy (am PC zeigt die Kopfzeile das Icon).
    const mitte = Math.floor(sichtbar.filter((b) => !b.nurBreit).length / 2);
    const start = el('a', { class: 'reiter-link reiter-start', attrs: { href: '#/', 'data-route': '' } }, [
        el('span', { class: 'reiter-start-kreis', attrs: { 'aria-hidden': 'true' } }, [
            el('img', { class: 'reiter-start-icon', attrs: { src: 'icons/thetadex-karte.svg', alt: '', width: '34', height: '38' } })
        ]),
        el('span', { class: 'reiter-name', text: 'Start' })
    ]);
    if (mitte === 0) leiste.append(start);
    let schmal = 0;
    sichtbar.forEach((b) => {
        leiste.append(el('a', {
            class: b.nurBreit ? 'reiter-link reiter-nur-breit' : 'reiter-link',
            attrs: { href: '#/' + b.id, 'data-route': b.id, 'data-bereich': b.id }
        }, [
            el('span', { class: 'reiter-symbol', attrs: { 'data-symbol': b.id, 'aria-hidden': 'true' } }),
            b.zusatzSymbol ? el('span', { class: 'reiter-symbol reiter-zusatz', attrs: { 'data-symbol': b.zusatzSymbol, 'aria-hidden': 'true' } }) : null,
            el('span', { class: 'reiter-name', text: b.titel })
        ]));
        if (!b.nurBreit && ++schmal === mitte) leiste.append(start);
    });
}

function aktuelleRoute() {
    return location.hash.replace(/^#\/?/, '').split('/')[0];
}

function zeigeAnsicht() {
    const sichtbar = sichtbareBereiche();
    baueReiter(sichtbar);
    let route = aktuelleRoute();
    // Private Reiter ohne Einrichtung: zur Startseite
    if (aktiv.some((b) => b.id === route) && !sichtbar.some((b) => b.id === route)) route = '';
    const ansicht = ANSICHTEN[route] || nichtgefunden;
    const container = document.getElementById('inhalt');
    const bereich = sichtbar.find((b) => b.id === route) || null;

    leeren(container);
    // Auf der Startseite steht das Logo groß in der Mitte, oben links braucht es dann nicht
    document.body.setAttribute('data-seite', route || 'start');
    if (bereich) container.setAttribute('data-bereich', bereich.id);
    else container.removeAttribute('data-bereich');

    const teile = location.hash.replace(/^#\/?/, '').split('/').slice(1);
    ansicht.render(container, { route, teile, bereich, sichtbar, version: VERSION });

    document.querySelectorAll('[data-route]').forEach((a) => {
        if (a.getAttribute('data-route') === route) a.setAttribute('aria-current', 'page');
        else a.removeAttribute('aria-current');
    });
    container.focus({ preventScroll: true });
}

// Neue Version: Hinweis zeigen, auf Tipp neu laden.
function beobachteUpdates(reg) {
    const hinweis = document.getElementById('update-hinweis');
    const knopf = document.getElementById('update-knopf');
    let wartend = null;

    const zeige = (sw) => { wartend = sw; hinweis.hidden = false; };

    if (reg.waiting && navigator.serviceWorker.controller) zeige(reg.waiting);
    reg.addEventListener('updatefound', () => {
        const neu = reg.installing;
        if (!neu) return;
        neu.addEventListener('statechange', () => {
            if (neu.state === 'installed' && navigator.serviceWorker.controller) zeige(neu);
        });
    });

    // Neu laden nur, wenn auf dieser Seite „Jetzt neu laden“ getippt wurde.
    // Sonst würde die Seite beim ersten Besuch (Service Worker übernimmt) oder durch ein anderes Fenster
    // von selbst neu laden, und halb ausgefüllte Formulare wären weg.
    let gewuenscht = false;
    knopf.addEventListener('click', () => {
        if (!wartend) return;
        // Schon von einem anderen Fenster übernommen: einfach neu laden
        if (wartend.state === 'activated') { location.reload(); return; }
        gewuenscht = true;
        wartend.postMessage('skipWaiting');
    });

    navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (!gewuenscht) return;
        gewuenscht = false;
        location.reload();
    });
}

// Schutz vor fremden Rahmen (Prüfung Sicherheit, Etappe 8): Bettet eine andere Seite Thetadex ein,
// zeigt die App nur einen Hinweis. Der Server-Kopf „frame-ancestors“ geht auf GitHub Pages nicht.
let imRahmen = true;
try { imRahmen = window.top !== window.self; } catch (e) { /* fremder Rahmen */ }

if (imRahmen) {
    wendeAussehenAn();
    const inhalt = document.getElementById('inhalt');
    leeren(inhalt);
    leeren(document.getElementById('reiter'));
    inhalt.append(el('p', { class: 'meldung', text: 'Thetadex bitte direkt öffnen, nicht eingebettet in einer anderen Seite.' }));
} else {
    wendeAussehenAn();
    // Die Kopfzeile bleibt oben angeheftet (Wunsch der Person, 16.11.2026). Ihre Höhe steht in --kopf-hoehe,
    // damit feste Leisten in den Reitern (zum Beispiel bei Einkauf und Pen & Paper) direkt darunter kleben.
    const kopf = document.querySelector('.kopf');
    if (kopf && window.ResizeObserver) {
        new ResizeObserver(() => document.documentElement.style.setProperty('--kopf-hoehe', kopf.offsetHeight + 'px')).observe(kopf);
    }
    window.addEventListener('hashchange', zeigeAnsicht);
    // Wischen nach links oder rechts wechselt den Unterreiter der ersten Ebene (Wunsch der Person, 20.12.2026)
    wischenEinrichten(document.getElementById('inhalt'));
    // Nach dem Speichern in den Einstellungen: Reiterleiste gleich anpassen, ohne die Seite neu zu zeichnen
    window.addEventListener('thetadex-skripte', () => baueReiter(sichtbareBereiche()));
    zeigeAnsicht();
    // Tracking-Felder schon im Hintergrund holen, damit das Formular schneller da ist (nur im Arbeitsspeicher)
    if (istEingerichtet()) tracking.vorladen();

    // Besucher einer Visitenkarte (#/karte/…) brauchen die App nicht: kein Service Worker, der im Hintergrund alles lädt
    if ('serviceWorker' in navigator && aktuelleRoute() !== 'karte') {
        window.addEventListener('load', () => {
            navigator.serviceWorker.register('sw.js')
                .then((reg) => { beobachteUpdates(reg); reg.update(); })
                .catch(() => {});
        });
    }
}
