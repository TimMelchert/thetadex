// Preise mit „gilt ab“ (Wunsch der Person, 22.12.2026): Zwecke und Rückzahlungen aus dem Blatt „Einstellungen“ haben den neuesten
// Betrag und unter „frueher“ die alten: [{ bis: '2026-12', betrag: 23.98 }]. Das Skript legt sie beim Speichern an.
// Monate sind hier fortlaufende Nummern (Jahr * 12 + Monat ab 0).

const text = (m) => Math.floor(m / 12) + '-' + String((m % 12) + 1).padStart(2, '0');

// Betrag eines Postens oder einer Rückzahlung in einem Monat (null = keiner), wie einstBetragAm_ im Skript
export function betragAm(x, m) {
    const frueher = (Array.isArray(x.frueher) ? x.frueher : []).filter((f) => f.bis >= text(m)).sort((a, b) => (a.bis < b.bis ? -1 : 1))[0];
    if (frueher) return Number(frueher.betrag) || null;
    return x.neuester !== undefined ? x.neuester : x.betrag;
}

// Einstellungen mit den Beträgen, die in diesem Monat galten. „neuester“ bleibt dabei, damit betragAm weiter für jeden Monat geht.
export function zumMonat(e, m) {
    const setze = (liste) => (Array.isArray(liste) ? liste : []).map((x) => ({ ...x, neuester: x.neuester !== undefined ? x.neuester : x.betrag, betrag: betragAm(x, m) }));
    return { ...(e || {}), zwecke: setze((e || {}).zwecke), rueckzahlungen: setze((e || {}).rueckzahlungen) };
}

// Gab oder gibt es überhaupt einen Betrag?
export const hatBetrag = (x) => Number(x.neuester !== undefined ? x.neuester : x.betrag) > 0 || (Array.isArray(x.frueher) && x.frueher.some((f) => Number(f.betrag) > 0));
