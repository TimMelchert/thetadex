// Wischen nach links oder rechts wechselt den Unterreiter der ersten Ebene (Wunsch der Person, 20.12.2026).
// Jede Ansicht markiert ihre oberste Leiste mit Unterreitern mit data-unterreiter. Die Knöpfe darin zeigen
// mit aria-pressed, welcher gewählt ist. Wischen tippt einfach den Nachbarknopf an, die Ansicht macht den Rest.
// Nach links wischen = nächster Unterreiter (rechts daneben), nach rechts wischen = vorheriger. Am Ende geht es nicht weiter.
// Kein Wechsel, wenn das Wischen in einem Eingabefeld, einem offenen Fenster, einer Leinwand (3D, Diagramm),
// einem Bereich, der selbst zur Seite blättert, oder einem Bereich mit eigenem Wischen (data-eigenes-wischen) beginnt.

const MIN_WEG = 60;      // so viele Pixel zur Seite mindestens
const MAX_SCHRAEG = 0.6; // höchstens so viel nach oben oder unten, gemessen am Weg zur Seite
const MAX_ZEIT = 800;    // Millisekunden; langsames Ziehen (zum Beispiel Text markieren) zählt nicht

const sichtbar = (k) => k.getClientRects().length > 0;

function eigenesWischen(ziel, bis) {
    for (let k = ziel; k && k !== bis; k = k.parentElement) {
        if (k.matches('input, textarea, select, canvas, dialog, [contenteditable], [data-eigenes-wischen]')) return true;
        // Ein Bereich, der selbst zur Seite blättert (zum Beispiel eine breite Tabelle), behält sein Wischen
        if (k.scrollWidth > k.clientWidth + 1) {
            const x = getComputedStyle(k).overflowX;
            if (x === 'auto' || x === 'scroll') return true;
        }
    }
    return false;
}

export function wischenEinrichten(container) {
    let start = null;
    container.addEventListener('touchstart', (ev) => {
        start = null;
        if (ev.touches.length !== 1 || eigenesWischen(ev.target, container)) return;
        start = { x: ev.touches[0].clientX, y: ev.touches[0].clientY, zeit: Date.now() };
    }, { passive: true });
    container.addEventListener('touchcancel', () => { start = null; }, { passive: true });
    container.addEventListener('touchend', (ev) => {
        const s = start;
        start = null;
        if (!s || !ev.changedTouches.length || Date.now() - s.zeit > MAX_ZEIT) return;
        const dx = ev.changedTouches[0].clientX - s.x;
        const dy = ev.changedTouches[0].clientY - s.y;
        if (Math.abs(dx) < MIN_WEG || Math.abs(dy) > Math.abs(dx) * MAX_SCHRAEG) return;
        // Markierter Text: Die Person wollte markieren, nicht wechseln
        const markiert = window.getSelection ? String(window.getSelection()) : '';
        if (markiert) return;

        const leiste = [...container.querySelectorAll('[data-unterreiter]')].find(sichtbar);
        if (!leiste) return;
        // Dropdown statt Knöpfe (Packlisten, ab 1.13.54): die nächste oder vorige Auswahl nehmen, geschlossene Listen auslassen
        const auswahl = leiste.querySelector('select');
        if (auswahl) {
            const wahlen = [...auswahl.options].filter((o) => !o.hasAttribute('data-nicht-wischen'));
            const j = wahlen.findIndex((o) => o.selected);
            const ziel = j < 0 ? null : wahlen[j + (dx < 0 ? 1 : -1)];
            if (!ziel) return;
            auswahl.value = ziel.value;
            auswahl.dispatchEvent(new Event('change'));
            const hoch = leiste.getBoundingClientRect().top;
            if (hoch < 0 || hoch > window.innerHeight) leiste.scrollIntoView({ block: 'start' });
            return;
        }
        const knoepfe = [...leiste.querySelectorAll('button[aria-pressed]')].filter((k) => sichtbar(k) && !k.disabled);
        const i = knoepfe.findIndex((k) => k.getAttribute('aria-pressed') === 'true');
        if (i < 0) return;
        const neu = knoepfe[i + (dx < 0 ? 1 : -1)];
        if (!neu) return;
        neu.click();
        // Liegt die Leiste nicht mehr im Bild (weit nach unten geblättert), wieder hoch zu ihr
        const oben = leiste.getBoundingClientRect().top;
        if (oben < 0 || oben > window.innerHeight) leiste.scrollIntoView({ block: 'start' });
    }, { passive: true });
}
