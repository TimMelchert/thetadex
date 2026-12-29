// Thetadex – Einstellungen im Code
// Hier stehen KEINE Script-Adressen und KEIN Passwort. Die gibt die Person in der Ersteinrichtung ein.

// Muss exakt gleich sein wie VERSION in sw.js.
export const VERSION = '1.14.12';

// Welche Reiter sichtbar sind. false = Reiter wird ausgeblendet.
export const features = {
    tracking: true,
    finanzen: true,
    dsa: true,
    einkauf: true,
    besitz: true,
    uni: true,
    doener: true,
    visitenkarte: true,
    herbarium: true,
    karteikarten: true,
    projekte: true,
    packlisten: true,
    traumtagebuch: true,
    urlaube: true,
    aktivismus: true
};

// Reihenfolge = Reiterleiste (Wunsch der Person, 23.11.2026, Schritt 16.3): zuerst die Reiter der Leiste unten am Handy,
// dann die übrigen mit nurBreit (am Handy nur als Kachel, am PC in der Seitenleiste, CSS .reiter-nur-breit).
// In die Mitte der Leiste setzt js/app.js den Knopf „Start“ (Thetadex-Icon). Die Kacheln der Startseite ordnet START.
// oeffentlich = immer sichtbar, auch ohne Einrichtung. Symbol: icons/reiter/<id>.svg
// skript = der Reiter erscheint nur, wenn die Adresse dieses Skripts eingetragen ist (Schritt 4.5).
// So sieht die Partnerin oder der Partner mit nur `gemeinsam` nur Projekte & Bucket, Einkauf, Uni und Döner. Die Rechte prüft trotzdem das Skript.
export const BEREICHE = [
    { id: 'tracking', titel: 'Tracking', oeffentlich: false, skript: 'tracking' },
    { id: 'finanzen', titel: 'Finanzen', oeffentlich: false, skript: 'finanzen' },
    // Projekte (16.2): Daten im Sheet „Gemeinsam“, Partner*in darf alles. Ab 16.3 in der Leiste unten.
    // Ab 1.13.53 „Projekte & Bucket“ mit der Bucket List als Unterreiter (Wunsch der Person, 23.12.2026). zusatzSymbol: zweites Symbol
    // auf der Kachel und am PC in der Seitenleiste; in der Leiste unten am Handy nur der Hammer.
    { id: 'projekte', titel: 'Projekte & Bucket', oeffentlich: false, skript: 'gemeinsam', zusatzSymbol: 'bucketlist' },
    { id: 'einkauf',  titel: 'Einkauf',  oeffentlich: false, skript: 'gemeinsam' },
    { id: 'besitz',   titel: 'Besitz',   oeffentlich: false, skript: 'leben' },
    { id: 'uni',      titel: 'Uni',      oeffentlich: false, skript: 'gemeinsam' },
    // Visitenkarte (10.3): nur Kachel auf der Startseite, kein Reiter in der Leiste (Wunsch der Person, 4.11.2026)
    { id: 'visitenkarte', titel: 'Visitenkarte', oeffentlich: false, skript: 'karte', nurBreit: true },
    // Pen & Paper und Döner: ab 16.3 am Handy nur als Kachel (Wunsch der Person, 23.11.2026)
    { id: 'dsa',      titel: 'Pen & Paper', oeffentlich: false, skript: 'dsa', nurBreit: true },
    { id: 'doener',   titel: 'Döner',    oeffentlich: true, nurBreit: true },
    // Herbarium (13.2): wie die Visitenkarte am Handy nur als Kachel (Entscheidung der Person, 22.11.2026). Daten im Sheet „Leben“.
    { id: 'herbarium', titel: 'Herbarium', oeffentlich: false, skript: 'leben', nurBreit: true },
    // Karteikarten (ab 1.13.68, Wunsch der Person, 28.12.2026): vorher Unterreiter „Karten“ im Herbarium. Dieselben Daten im Sheet „Leben“.
    { id: 'karteikarten', titel: 'Karteikarten', oeffentlich: false, skript: 'leben', nurBreit: true },
    // Bucket List (14.2): ab 1.13.53 kein eigener Reiter mehr, sondern Unterreiter von „Projekte & Bucket“. #/bucketlist führt dorthin.
    // Packlisten (15.2): am Handy nur als Kachel (Wunsch der Person, 23.11.2026). Daten im Sheet „Leben“, nur die Person.
    { id: 'packlisten', titel: 'Packlisten', oeffentlich: false, skript: 'leben', nurBreit: true },
    // Traumtagebuch (21.2): am Handy nur als Kachel, ganz hinten nach Packlisten (Wunsch der Person, 4.12.2026). Daten im Sheet „Leben“, nur die Person.
    { id: 'traumtagebuch', titel: 'Traumtagebuch', oeffentlich: false, skript: 'leben', nurBreit: true },
    // Urlaube (Etappe 22, Wunsch der Person, 28.12.2026): Länder und Kontinente. Am Handy nur als Kachel. Daten im Sheet „Leben“, nur die Person.
    { id: 'urlaube', titel: 'Urlaube', oeffentlich: false, skript: 'leben', nurBreit: true },
    // Aktivismus (20.2): am Handy nicht in der Leiste (Plan Etappe 20). Eigenes Sheet „Aktivismus“, nur die Person.
    // Ab 1.12.8 auf der Startseite ein eigener Bereich unter den Kacheln (Wunsch der Person, 4.12.2026) mit einer Kachel je Unterreiter.
    { id: 'aktivismus', titel: 'Aktivismus', oeffentlich: false, skript: 'aktivismus', nurBreit: true, emoji: '✊',
        startBereich: [{ titel: 'Uploadplan', adresse: '#/aktivismus' }] }
];

// Kacheln der Startseite (16.3, Wunsch der Person, 23.11.2026): zuerst diese, dann der Rest in der Reihenfolge von BEREICHE.
export const START = ['tracking', 'finanzen', 'projekte', 'einkauf', 'uni', 'besitz', 'visitenkarte'];

// Skripte, deren Adresse in der Ersteinrichtung eingetragen wird.
// test = Aktion, die nur liest und zum Prüfen der Verbindung dient.
export const SKRIPTE = [
    { id: 'tracking', titel: 'Tracking', test: 'einstellungen' },
    { id: 'finanzen', titel: 'Finanzen', test: 'einstellungen' },
    { id: 'doener',   titel: 'Döner',    test: 'liste' },
    { id: 'leben',    titel: 'Besitz',   test: 'liste' },
    { id: 'gemeinsam', titel: 'Einkauf, Uni, Bucket List und Projekte', test: 'ping' },
    { id: 'dsa',      titel: 'Pen & Paper', test: 'ping' },
    // Visitenkarte (ab 10.1): eigenes Passwort KARTE_PIN, die App schickt diesem Skript nie das Hauptpasswort
    { id: 'karte',    titel: 'Visitenkarte', test: 'ping', eigenesPasswort: 'karte_passwort' },
    // Aktivismus (ab 20.2): nur die Person, Hauptpasswort
    { id: 'aktivismus', titel: 'Aktivismus', test: 'ping' },
    { id: 'amrum',    titel: 'Amrum (Spaziergänge)', test: 'ping' }
];
