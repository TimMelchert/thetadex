// =====================================================
// GEMEINSAM – Apps Script (Person und Partner*in, mit Passwort)
// Einkauf und Essen (Etappe 4), Uni (Etappe 5), Bucket List (Etappe 14), Projekte (Etappe 16) und Bingo (Etappe 17).
// Blätter: lebensmittel, einkaufsliste, gerichte, zutaten, vorrat;
// Uni: semester, module, kurse, termine, uni_einstellungen; Bucket List: bucketlist; Projekte: projekte; Bingo: bingo.
// Zwei Passwörter in den Skripteigenschaften: APP_PIN (Person) und PARTNER_PIN (Partner*in).
// Kein Passwort steht hier. Über die Partnerin oder den Partner wird nichts gespeichert.
// Rezepte (ab 1.3.4): Das Blatt „gerichte“ hält die Rezepte (Name bleibt, Blätter werden nie umbenannt),
// neu mit Rezepttext, Personen, „ergibt“ und Bildern. Hochgeladene Bilder liegen im privaten Drive-Ordner
// „Thetadex Rezepte“ der Person (Kennung in der Skripteigenschaft BILD_ORDNER). Nichts wird geteilt.
// Bucket List (ab 1.6.0): ein Bild je Ziel im privaten Ordner „Thetadex Bucket List“ (Skripteigenschaft BUCKET_ORDNER).
// Siehe docs/STAND.md 4 „Einkauf, Sheet ‚Gemeinsam‘“ und „Uni, Sheet ‚Gemeinsam‘“.
// =====================================================

var STANDARD_ = ["id", "erstellt_am", "geaendert_am", "geloescht"];
var BLAETTER_ = {
  // packung (ab 1.3.10): Inhalt einer Packung als Text, zum Beispiel „1000 g“ oder „500 ml“
  lebensmittel: ["id", "name", "abteilung", "einheit", "notiz", "erstellt_am", "geaendert_am", "geloescht", "packung"],
  einkaufsliste: ["id", "lebensmittel_id", "anzahl", "gericht_id", "notiz", "abgehakt_am", "erstellt_am", "geaendert_am", "geloescht"],
  // gerichte = Rezepte. bilder: JSON-Liste von Drive-Kennungen (ab 1.3.4)
  gerichte: ["id", "name", "notiz", "link", "erstellt_am", "geaendert_am", "geloescht", "text", "personen", "ergibt", "bilder"],
  // menge = Packungen (oder Einheit des Lebensmittels) für die Einkaufsliste; rezept_menge (ab 1.3.10) = g oder ml im Rezept
  zutaten: ["id", "gericht_id", "lebensmittel_id", "menge", "erstellt_am", "geaendert_am", "geloescht", "rezept_menge"],
  vorrat: ["id", "lebensmittel_id", "ort", "menge", "erstellt_am", "geaendert_am", "geloescht"],
  semester: ["id", "name", "beginn", "ende", "vorlesung_beginn", "vorlesung_ende", "erstellt_am", "geaendert_am", "geloescht"],
  // termine: einmalig, mehrtägig, jede Woche an „tage“ (zum Beispiel 1,3 = Mo und Mi) von beginn bis ende,
  // oder „einmal anders“ (stunde_id = Kurs oder wiederkehrender Termin). Prüfungen mit kurs_id, bestanden und leistung (Art der Prüfung, seit 0.5.7).
  termine: ["id", "titel", "art", "beginn", "ende", "von", "bis", "ort", "modul_id", "stunde_id", "notiz", "erstellt_am", "geaendert_am", "geloescht", "tage", "kurs_id", "bestanden", "leistung"],
  module: ["id", "name", "kuerzel", "bereich", "ects", "status", "semester_id", "notiz", "erstellt_am", "geaendert_am", "geloescht", "pflicht"],
  kurse: ["id", "modul_id", "name", "ects", "semester_id", "tag", "von", "bis", "ort", "dozent", "pruefungsleistung", "notiz", "erstellt_am", "geaendert_am", "geloescht"],
  uni_einstellungen: ["name", "wert"],  // ohne Standardspalten, eine Zeile je Wert (ects_ziel)
  // Reihenfolge der Abteilungen im Laden (ab 1.3.17): ohne Standardspalten, eine Zeile je Abteilung, oben = zuerst
  laden_reihenfolge: ["abteilung"],
  // Bucket List (ab 1.6.0): erledigt_am leer = offen, sonst „erreicht am“ (JJJJ-MM-TT).
  // reihenfolge: kleine Zahl = weiter oben, offene und erreichte Ziele je für sich. bild: eine Drive-Kennung oder leer.
  // liste (ab 1.6.2): leer = die Hauptliste, sonst der Name einer weiteren Liste (eigener Unterreiter in der App)
  // projekt (ab 1.13.56): leer oder die id eines Projekts (Verbund Projekt, Bucket-Ziel und Bingo-Karte, siehe verbundErledigt_)
  bucketlist: ["id", "titel", "notiz", "erledigt_am", "reihenfolge", "bild", "erstellt_am", "geaendert_am", "geloescht", "liste", "projekt"],
  // Projekte (ab 1.8.0): projekt leer = ein Projekt, sonst die id des Projekts, zu dem dieser Abschnitt gehört.
  // status: idee, laeuft, pausiert oder fertig. reihenfolge: kleine Zahl = weiter oben (Projekte für sich, Abschnitte je Projekt).
  projekte: ["id", "projekt", "titel", "notiz", "status", "reihenfolge", "erstellt_am", "geaendert_am", "geloescht"],
  // Bingo (ab 1.9.0): ein Feld je Zeile. jahr vierstellig, feld 0 bis 24 (Zeile für Zeile von links oben).
  // bild: leer oder ein kleines JPEG als Text (data:image/jpeg;base64,…), kein Drive. projekt: leer oder die id eines Projekts.
  // erledigt: TRUE oder leer. Wird ein verknüpftes Projekt „fertig“, setzt projektSpeichern_ den Haken; abhaken geht immer auch von Hand.
  // bucket (ab 1.13.56): leer oder die id eines Ziels der Bucket List
  bingo: ["id", "jahr", "feld", "text", "bild", "projekt", "erledigt", "erstellt_am", "geaendert_am", "geloescht", "bucket"]
};
// Spalten, die im Sheet reiner Text bleiben (kein Datum, keine Zahl)
var TEXT_SPALTEN_ = ["id", "name", "abteilung", "einheit", "notiz", "lebensmittel_id", "gericht_id", "link", "ort",
  "semester_id", "modul_id", "stunde_id", "titel", "art", "kuerzel", "bereich", "status",
  "beginn", "ende", "vorlesung_beginn", "vorlesung_ende", "von", "bis",
  "tage", "kurs_id", "dozent", "pruefungsleistung", "pflicht", "leistung", "text", "ergibt", "bilder", "packung",
  "erledigt_am", "bild", "liste", "projekt"];
var MAX_ = { name: 60, abteilung: 40, einheit: 20, notiz_lm: 200, notiz_liste: 100, notiz_gericht: 300, link: 300, ort: 40,
  text_rezept: 20000, ergibt: 40 };
var MAX_ZAHL_ = 9999;
var MAX_PACKUNG_ = 100000;      // höchstens 100 kg oder 100 l je Packung, auch Grenze für rezept_menge (g oder ml)
var MIN_MENGE_ = 0.01;          // kleinste Menge oder Anzahl (ab 1.3.8, vorher 0,5)
var MAX_AUF_EINMAL_ = 100;     // höchstens so viele Einträge je Anfrage (auf_liste, abhaken)
var MAX_ZUTATEN_ = 50;
var MAX_REZEPTE_ = 500;        // höchstens so viele Rezepte insgesamt
var MAX_PERSONEN_ = 99;
var MAX_REZEPT_BILDER_ = 10;   // Bilder je Rezept
var BILD_ORDNER_NAME_ = "Thetadex Rezepte";   // privater Ordner im Drive für hochgeladene Bilder
var MAX_BILD_TEXT_ = 4000000;  // Höchstlänge eines hochgeladenen Bildes als Text (etwa 3 MB)
var MAX_BILD_SENDEN_ = 1500000;   // größere Bilder schickt das Skript als Vorschau (Bytes)
var MIN_PIN_ = 12;             // ein kürzeres Passwort wird nicht angenommen
// Uni (Etappe 5)
var UNI_MAX_ = { semester: 40, titel: 80, ort: 60, notiz: 200, modul: 80, kuerzel: 20, bereich: 40, kurs: 80, dozent: 60, leistung: 80 };
var UNI_ARTEN_TERMIN_ = ["vorlesung", "pruefung", "arbeit", "zug", "urlaub", "hobby", "sonstiges"];
var UNI_STATUS_ = ["offen", "laeuft", "bestanden"];
var UNI_PFLICHT_ = ["pflicht", "wahlpflicht", "auflage"];
var UNI_MAX_KURSE_ = 300;      // höchstens so viele Kurse insgesamt
var UNI_MAX_TERMINE_ = 3000;   // höchstens so viele Termine insgesamt
var ECTS_ZIEL_ = 120;          // Vorgabe für uni_einstellungen, ändern im Sheet
// Bucket List (Etappe 14)
var BUCKET_MAX_ = { titel: 80, notiz: 1000, liste: 40 };
var BUCKET_MAX_ZIELE_ = 500;   // höchstens so viele Ziele insgesamt
var BUCKET_ORDNER_NAME_ = "Thetadex Bucket List";
// Projekte (Etappe 16)
var PROJEKT_MAX_ = { titel: 80, notiz: 1000 };
var PROJEKT_MAX_ANZAHL_ = 500;  // höchstens so viele Projekte und Abschnitte zusammen
var PROJEKT_STATUS_ = ["idee", "laeuft", "pausiert", "fertig"];
// Bingo (Etappe 17)
var BINGO_FELDER_ = 25;          // 5 x 5
var BINGO_MAX_TEXT_ = 40;
var BINGO_MAX_BILD_ = 50000;     // so viele Zeichen fasst eine Zelle im Sheet
var BINGO_MAX_JAHRE_ = 50;

// Was jede Rolle darf. Das Skript prüft das bei jeder Aktion, nicht die App.
// Partner*in darf überall lesen und ändern: Einkauf, Projekte (Etappe 16) mit Bingo (Etappe 17) und ab 1.8.3 auch Uni und Bucket List
// (vorher nur lesen; Wunsch der Person, 23.11.2026).
var LESEN_ = ["ping", "alles", "uni", "bild", "bucket", "projekte", "bingo"];
var UNI_SCHREIBEN_ = ["uni_speichern", "uni_loeschen"];
var BUCKET_SCHREIBEN_ = ["bucket_speichern", "bucket_haken", "bucket_bild", "bucket_loeschen", "bucket_reihenfolge"];
var PROJEKT_SCHREIBEN_ = ["projekt_speichern", "projekt_loeschen", "projekt_reihenfolge", "bingo_speichern", "bingo_haken", "bingo_loeschen"];
var EINKAUF_SCHREIBEN_ = ["lebensmittel_speichern", "lebensmittel_loeschen", "auf_liste", "liste_aendern", "abhaken",
  "gericht_speichern", "gericht_loeschen", "rezept_bild", "vorrat_speichern", "vorrat_loeschen", "reihenfolge_speichern"];
var ERLAUBT_ = {
  person: LESEN_.concat(EINKAUF_SCHREIBEN_, UNI_SCHREIBEN_, BUCKET_SCHREIBEN_, PROJEKT_SCHREIBEN_),
  partner: LESEN_.concat(EINKAUF_SCHREIBEN_, UNI_SCHREIBEN_, BUCKET_SCHREIBEN_, PROJEKT_SCHREIBEN_)
};

// --- 1. EINRICHTEN (im Editor ausführen, auch nach einem Update) ---

// Legt die Blätter an und ergänzt fehlende Spalten am Ende. Vorhandene Daten bleiben unverändert.
function einrichten() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(BLAETTER_).forEach(function (name) {
    var kopf = BLAETTER_[name];
    var sheet = ss.getSheetByName(name) || ss.insertSheet(name);
    if (sheet.getLastRow() === 0) {
      sheet.getRange(1, 1, 1, kopf.length).setValues([kopf]).setFontWeight("bold");
      sheet.setFrozenRows(1);
      Logger.log("Blatt '" + name + "' angelegt.");
    } else {
      var sp = spalten_(sheet);
      var fehlen = kopf.filter(function (k) { return sp[k] == null; });
      if (fehlen.length) {
        sheet.getRange(1, sheet.getLastColumn() + 1, 1, fehlen.length).setValues([fehlen]).setFontWeight("bold");
        Logger.log("Blatt '" + name + "': Spalten ergänzt: " + fehlen.join(", "));
      } else {
        Logger.log("Blatt '" + name + "' ist vollständig.");
      }
    }
    var karte = spalten_(sheet);
    TEXT_SPALTEN_.forEach(function (k) {
      if (karte[k] != null) sheet.getRange(2, karte[k] + 1, sheet.getMaxRows() - 1, 1).setNumberFormat("@");
    });
  });
  // Uni: Ziel in ECTS anlegen, wenn die Zeile fehlt (der Wert wird im Sheet geändert)
  var ue = ss.getSheetByName("uni_einstellungen");
  var hatZiel = ue.getLastRow() > 1 && ue.getRange(2, 1, ue.getLastRow() - 1, 1).getValues()
    .some(function (z) { return String(z[0]).trim() === "ects_ziel"; });
  if (!hatZiel) {
    ue.appendRow(["ects_ziel", ECTS_ZIEL_]);
    Logger.log("Blatt 'uni_einstellungen': ects_ziel = " + ECTS_ZIEL_ + " angelegt.");
  }
  // Drive-Ordner für Bilder der Rezepte (beim ersten Mal fragt Google nach der Erlaubnis für Drive)
  var ordner = bildOrdner_();
  Logger.log("Ordner für Bilder der Rezepte: '" + ordner.getName() + "'.");
  Logger.log("Ordner für Bilder der Bucket List: '" + bildOrdner_("bucket").getName() + "'.");

  var props = PropertiesService.getScriptProperties();
  if (!props.getProperty("APP_PIN")) Logger.log("ACHTUNG: Skripteigenschaft APP_PIN fehlt.");
  var partner = props.getProperty("PARTNER_PIN");
  if (!partner) Logger.log("Hinweis: PARTNER_PIN fehlt noch. Ohne geht nur der Zugang der Person.");
  else if (partner.length < MIN_PIN_) Logger.log("ACHTUNG: PARTNER_PIN ist kürzer als " + MIN_PIN_ + " Zeichen und wird nicht angenommen.");
  else if (partner === props.getProperty("APP_PIN")) Logger.log("ACHTUNG: PARTNER_PIN ist gleich APP_PIN. Bitte ein anderes Passwort wählen.");
  Logger.log("Fertig.");
}

// Der private Ordner für hochgeladene Bilder. Seine Kennung steht in den Skripteigenschaften:
// BILD_ORDNER (Rezepte) oder, mit art = "bucket", BUCKET_ORDNER (Bucket List, ab 1.6.0).
function bildOrdner_(art) {
  var eigenschaft = art === "bucket" ? "BUCKET_ORDNER" : "BILD_ORDNER";
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty(eigenschaft);
  if (id) {
    try { return DriveApp.getFolderById(id); } catch (e) { /* gelöscht: neu anlegen */ }
  }
  var ordner = DriveApp.createFolder(art === "bucket" ? BUCKET_ORDNER_NAME_ : BILD_ORDNER_NAME_);
  props.setProperty(eigenschaft, ordner.getId());
  return ordner;
}

// --- 2. HILFSFUNKTIONEN ---

function jsonOut_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

// Prüft das Passwort und liefert die Rolle ("person" oder "partner"), "falsch" oder "gesperrt".
// Gemeinsame Sperre nach 5 Fehlversuchen für 15 Minuten.
function pruefePin_(pin) {
  var cache = CacheService.getScriptCache();
  var fehler = Number(cache.get('pin_fehler') || 0);
  if (fehler >= 5) return 'gesperrt';

  var props = PropertiesService.getScriptProperties();
  var person = props.getProperty('APP_PIN');
  var partner = props.getProperty('PARTNER_PIN');
  var p = String(pin == null ? "" : pin);
  var rolle = null;
  if (person && p === person) rolle = 'person';
  else if (partner && partner.length >= MIN_PIN_ && partner !== person && p === partner) rolle = 'partner';
  if (!rolle) {
    cache.put('pin_fehler', String(fehler + 1), 900);
    return 'falsch';
  }
  cache.remove('pin_fehler');
  return rolle;
}

// Macht aus Freitext einen sicheren Zellinhalt:
// Zeilenumbrüche weg, Länge begrenzt, keine Formeln (=, +, -, @ am Anfang)
function bereinigeText_(text, maxLaenge) {
  var t = String(text == null ? "" : text).replace(/[\r\n\t]+/g, " ").trim();
  if (t.length > maxLaenge) t = t.substring(0, maxLaenge);
  if (/^[=+\-@]/.test(t)) t = "'" + t;
  return t;
}

// Wie bereinigeText_, aber Zeilenumbrüche bleiben (für den Rezepttext).
// Tabulatoren werden Leerzeichen, höchstens zwei Leerzeilen hintereinander.
function bereinigeLang_(text, maxLaenge) {
  var t = String(text == null ? "" : text).replace(/\r\n?/g, "\n").replace(/\t/g, " ").replace(/\n{3,}/g, "\n\n").trim();
  if (t.length > maxLaenge) t = t.substring(0, maxLaenge);
  if (/^[=+\-@]/.test(t)) t = "'" + t;
  return t;
}

// Gegenstück zu bereinigeText_ beim Lesen: Das Hochkomma vor =, +, -, @ zeigt die App nicht
function ohneSchutz_(v) {
  var t = String(v == null ? "" : v);
  return /^'[=+\-@]/.test(t) ? t.substring(1) : t;
}

// Spaltennummer (ab 0) je Name aus der Kopfzeile
function spalten_(sheet) {
  var lastCol = sheet.getLastColumn();
  var kopf = lastCol ? sheet.getRange(1, 1, 1, lastCol).getValues()[0] : [];
  var karte = {};
  kopf.forEach(function (h, i) { karte[String(h).trim().toLowerCase()] = i; });
  return karte;
}

// Je Anfrage wird jedes Blatt nur einmal gelesen (ab 1.3.30). neu_ und aendere_ ändern die Kopie im Speicher gleich mit,
// darum bleibt sie richtig. Wer anders ins Blatt schreibt, ruft danach vergiss_(name) auf.
var TABELLEN_ = {};
function vergiss_(name) {
  delete TABELLEN_[name];
}

// Ein Blatt mit Spalten und allen Zeilen. Fehlt das Blatt oder eine Spalte, kommt eine klare Meldung.
function tabelle_(name) {
  if (!TABELLEN_[name]) TABELLEN_[name] = tabelleLesen_(name);
  return TABELLEN_[name];
}

function tabelleLesen_(name) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
  if (!sheet) throw new Error("Blatt '" + name + "' fehlt. Bitte im Editor einmal 'einrichten' ausführen.");
  var sp = spalten_(sheet);
  var fehlen = BLAETTER_[name].filter(function (k) { return sp[k] == null; });
  if (fehlen.length) throw new Error("Im Blatt '" + name + "' fehlen Spalten: " + fehlen.join(", ") + ". Bitte im Editor 'einrichten' ausführen.");
  var breite = sheet.getLastColumn();
  var zeilen = sheet.getLastRow() > 1 ? sheet.getRange(2, 1, sheet.getLastRow() - 1, breite).getValues() : [];
  return { sheet: sheet, sp: sp, breite: breite, zeilen: zeilen };
}

function zelle_(z, sp, name) {
  return sp[name] != null && z[sp[name]] != null ? z[sp[name]] : "";
}

function text_(z, sp, name) {
  return ohneSchutz_(zelle_(z, sp, name));
}

function istWahr_(v) {
  return v === true || /^(true|wahr|ja|x)$/i.test(String(v).trim());
}

// Zeile ist nicht gelöscht und hat eine id
function aktiv_(t, z) {
  return String(zelle_(z, t.sp, "id")) !== "" && !istWahr_(zelle_(z, t.sp, "geloescht"));
}

// Zeitstempel aus dem Sheet als Text auf die Sekunde. Dient beim Ändern als Schutz vor Überschreiben.
function stempel_(v) {
  if (v instanceof Date && !isNaN(v)) return Utilities.formatDate(v, Session.getScriptTimeZone(), "yyyy-MM-dd'T'HH:mm:ss");
  return String(v == null ? "" : v).trim();
}

// Jetzt, auf ganze Sekunden gekürzt, mindestens eine Sekunde nach dem alten Stempel
function jetzt_(alt) {
  var t = Math.floor(Date.now() / 1000) * 1000;
  if (alt instanceof Date && !isNaN(alt) && t <= alt.getTime()) t = Math.floor(alt.getTime() / 1000) * 1000 + 1000;
  return new Date(t);
}

// Sucht eine nicht gelöschte Zeile nach id. Liefert den Index in t.zeilen oder -1.
function index_(t, id) {
  if (!id) return -1;
  for (var i = 0; i < t.zeilen.length; i++) {
    if (String(t.zeilen[i][t.sp.id]) === String(id) && aktiv_(t, t.zeilen[i])) return i;
  }
  return -1;
}

// Schreibt eine geänderte Zeile zurück (i = Index in t.zeilen)
function schreibe_(t, i) {
  t.sheet.getRange(i + 2, 1, 1, t.breite).setValues([t.zeilen[i]]);
}

// Legt eine neue Zeile an und liefert ihren Index in t.zeilen
function neu_(t, werte) {
  var z = new Array(t.breite).fill("");
  var jetzt = jetzt_();
  z[t.sp.id] = Utilities.getUuid();
  z[t.sp.erstellt_am] = jetzt;
  z[t.sp.geaendert_am] = jetzt;
  z[t.sp.geloescht] = false;
  Object.keys(werte).forEach(function (k) { z[t.sp[k]] = werte[k]; });
  t.zeilen.push(z);
  var i = t.zeilen.length - 1;
  schreibe_(t, i);
  return i;
}

// Setzt Werte in einer vorhandenen Zeile und schreibt sie
function aendere_(t, i, werte) {
  var z = t.zeilen[i];
  Object.keys(werte).forEach(function (k) { z[t.sp[k]] = werte[k]; });
  z[t.sp.geaendert_am] = jetzt_(z[t.sp.geaendert_am]);
  schreibe_(t, i);
}

// Weich löschen
function weg_(t, i) {
  aendere_(t, i, { geloescht: true });
}

// Prüft den Schutz vor Überschreiben: die App schickt das geaendert_am, das sie kennt
function veraltet_(t, i, data) {
  return stempel_(t.zeilen[i][t.sp.geaendert_am]) !== String(data.geaendert_am || "");
}

// Text prüfen: Pflicht, Länge, Schutz vor Formeln. Liefert { wert } oder { fehler }.
function pruefeText_(roh, max, titel, pflicht) {
  var t = String(roh == null ? "" : roh).replace(/\s+/g, " ").trim();
  if (!t && pflicht) return { fehler: "Bitte " + titel + " angeben." };
  if (t.length > max) return { fehler: titel + " ist zu lang (höchstens " + max + " Zeichen)." };
  return { wert: bereinigeText_(t, max) };
}

// Menge oder Anzahl: Zahl von min bis 9999 mit bis zu zwei Stellen nach dem Komma
// (ab 1.3.8, vorher nur halbe; Wunsch der Person, 8.11.2026, für Gewürze und Esslöffel)
function pruefeZahl_(roh, min, titel) {
  var n = Number(String(roh == null ? "" : roh).replace(",", "."));
  if (String(roh == null ? "" : roh).trim() === "" || !isFinite(n) || n < min || n > MAX_ZAHL_ || Math.abs(Math.round(n * 100) - n * 100) > 1e-6) {
    return { fehler: titel + " bitte als Zahl von " + String(min).replace(".", ",") + " bis " + MAX_ZAHL_ + " (bis zu zwei Stellen nach dem Komma)." };
  }
  return { wert: zweiStellen_(n) };
}

function zweiStellen_(n) {
  return Math.round(n * 100) / 100;
}

// Packung: leer oder Zahl mit g, kg, ml oder l (zum Beispiel „1 kg“, „500 g“, „0,75 l“).
// Gespeichert wird immer in g oder ml: „1000 g“, „750 ml“. Liefert { wert } oder { fehler }.
function pruefePackung_(roh) {
  var t = String(roh == null ? "" : roh).trim().toLowerCase().replace(",", ".");
  if (!t) return { wert: "" };
  var m = /^(\d+(?:\.\d+)?)\s*(g|kg|ml|l)$/.exec(t);
  var fehler = { fehler: "Packung bitte als Zahl mit g, kg, ml oder l, zum Beispiel 1 kg oder 500 g." };
  if (!m) return fehler;
  var n = Number(m[1]) * (m[2] === "kg" || m[2] === "l" ? 1000 : 1);
  n = zweiStellen_(n);
  if (!isFinite(n) || n < MIN_MENGE_ || n > MAX_PACKUNG_) return fehler;
  return { wert: String(n) + " " + (m[2] === "kg" || m[2] === "g" ? "g" : "ml") };
}

function zahl_(v) {
  var n = Number(v);
  return isFinite(n) ? n : 0;
}

// --- 3. EINSTIEGSPUNKTE ---

// Direkter Aufruf der URL liefert keine Daten
function doGet() {
  return jsonOut_({ status: "Gemeinsam API" });
}

// Alle Anfragen laufen über POST und brauchen ein Passwort
function doPost(e) {
  var data;
  try {
    data = JSON.parse(e.postData.contents);
  } catch (err) {
    return jsonOut_({ error: "anfrage", message: "Ungültige Anfrage" });
  }

  var rolle = pruefePin_(data.pin);
  if (rolle === 'gesperrt') {
    return jsonOut_({ error: "gesperrt", message: "Zu viele Fehlversuche. Bitte in 15 Minuten erneut versuchen." });
  }
  if (rolle === 'falsch') {
    return jsonOut_({ error: "pin", message: "Passwort falsch" });
  }

  var aktion = String(data.action || "");
  if ((ERLAUBT_[rolle] || []).indexOf(aktion) < 0) {
    var bekannt = Object.keys(ERLAUBT_).some(function (r) { return ERLAUBT_[r].indexOf(aktion) >= 0; });
    return jsonOut_(bekannt
      ? { error: "recht", message: "Das darfst du mit diesem Zugang nicht." }
      : { error: "aktion", message: "Unbekannte Aktion" });
  }

  try {
    if (aktion === "ping") return jsonOut_({ ok: true, rolle: rolle });
    if (aktion === "bild") return jsonOut_(bildLesen_(data));
    if (aktion === "bucket") return jsonOut_({ ziele: bucketZiele_(), projekte: projekteAuswahl_(), rolle: rolle });
    if (aktion === "projekte") return jsonOut_({ projekte: projekteListe_(), rolle: rolle });
    if (aktion === "bingo") {
      var b = bingo_(data);
      if (!b.error) b.rolle = rolle;
      return jsonOut_(b);
    }
    if (aktion === "alles" || aktion === "uni") {
      var d = aktion === "uni" ? uni_() : alles_();
      d.rolle = rolle;
      return jsonOut_(d);
    }

    // Schreiben: Es kann immer nur ein Schreibzugriff gleichzeitig laufen
    var lock = LockService.getScriptLock();
    if (!lock.tryLock(20000)) {
      return jsonOut_({ error: "ausgelastet", message: "Script ausgelastet. Bitte gleich nochmal versuchen." });
    }
    try {
      var f = {
        lebensmittel_speichern: lebensmittelSpeichern_,
        lebensmittel_loeschen: lebensmittelLoeschen_,
        auf_liste: aufListe_,
        liste_aendern: listeAendern_,
        abhaken: abhaken_,
        gericht_speichern: gerichtSpeichern_,
        gericht_loeschen: gerichtLoeschen_,
        rezept_bild: rezeptBild_,
        vorrat_speichern: vorratSpeichern_,
        vorrat_loeschen: vorratLoeschen_,
        reihenfolge_speichern: reihenfolgeSpeichern_,
        uni_speichern: uniSpeichern_,
        uni_loeschen: uniLoeschen_,
        bucket_speichern: bucketSpeichern_,
        bucket_haken: bucketHaken_,
        bucket_bild: bucketBild_,
        bucket_loeschen: bucketLoeschen_,
        bucket_reihenfolge: bucketReihenfolge_,
        projekt_speichern: projektSpeichern_,
        projekt_loeschen: projektLoeschen_,
        projekt_reihenfolge: projektReihenfolge_,
        bingo_speichern: bingoSpeichern_,
        bingo_haken: bingoHaken_,
        bingo_loeschen: bingoLoeschen_
      }[aktion];
      return jsonOut_(f(data));
    } finally {
      lock.releaseLock();
    }
  } catch (err) {
    return jsonOut_({ error: "server", message: String(err && err.message || err) });
  }
}

// --- 4. LESEN ---

function lebensmittelAus_(t, z) {
  return {
    id: String(zelle_(z, t.sp, "id")),
    name: text_(z, t.sp, "name"),
    abteilung: text_(z, t.sp, "abteilung"),
    einheit: text_(z, t.sp, "einheit"),
    notiz: text_(z, t.sp, "notiz"),
    packung: text_(z, t.sp, "packung"),
    geaendert_am: stempel_(zelle_(z, t.sp, "geaendert_am"))
  };
}

function eintragAus_(t, z) {
  return {
    id: String(zelle_(z, t.sp, "id")),
    lebensmittel_id: String(zelle_(z, t.sp, "lebensmittel_id")),
    anzahl: zahl_(zelle_(z, t.sp, "anzahl")),
    gericht_id: String(zelle_(z, t.sp, "gericht_id")),
    notiz: text_(z, t.sp, "notiz")
  };
}

function vorratAus_(t, z) {
  return {
    id: String(zelle_(z, t.sp, "id")),
    lebensmittel_id: String(zelle_(z, t.sp, "lebensmittel_id")),
    ort: text_(z, t.sp, "ort"),
    menge: zahl_(zelle_(z, t.sp, "menge"))
  };
}

// Offene Einträge der Einkaufsliste (nicht gelöscht, nicht abgehakt)
function offeneListe_(t) {
  t = t || tabelle_("einkaufsliste");
  return t.zeilen.filter(function (z) {
    return aktiv_(t, z) && String(zelle_(z, t.sp, "abgehakt_am")) === "";
  }).map(function (z) { return eintragAus_(t, z); });
}

function alleVorraete_(t) {
  t = t || tabelle_("vorrat");
  return t.zeilen.filter(function (z) { return aktiv_(t, z); }).map(function (z) { return vorratAus_(t, z); });
}

function alleGerichte_() {
  var g = tabelle_("gerichte");
  var zt = tabelle_("zutaten");
  var zutaten = {};
  zt.zeilen.forEach(function (z) {
    if (!aktiv_(zt, z)) return;
    var gid = String(zelle_(z, zt.sp, "gericht_id"));
    var rm = zelle_(z, zt.sp, "rezept_menge");
    (zutaten[gid] = zutaten[gid] || []).push({
      lebensmittel_id: String(zelle_(z, zt.sp, "lebensmittel_id")),
      menge: zahl_(zelle_(z, zt.sp, "menge")),
      rezept_menge: String(rm).trim() === "" ? "" : zahl_(rm)
    });
  });
  return g.zeilen.filter(function (z) { return aktiv_(g, z); }).map(function (z) {
    var id = String(zelle_(z, g.sp, "id"));
    return {
      id: id,
      name: text_(z, g.sp, "name"),
      notiz: text_(z, g.sp, "notiz"),
      link: text_(z, g.sp, "link"),
      text: text_(z, g.sp, "text"),
      personen: personenAus_(zelle_(z, g.sp, "personen")),
      ergibt: text_(z, g.sp, "ergibt"),
      bilder: bilderListe_(zelle_(z, g.sp, "bilder")),
      zutaten: zutaten[id] || [],
      geaendert_am: stempel_(zelle_(z, g.sp, "geaendert_am"))
    };
  });
}

// Alles für den Reiter Einkauf in einer Antwort
function alles_() {
  var lm = tabelle_("lebensmittel");
  return {
    lebensmittel: lm.zeilen.filter(function (z) { return aktiv_(lm, z); }).map(function (z) { return lebensmittelAus_(lm, z); }),
    liste: offeneListe_(),
    gerichte: alleGerichte_(),
    vorrat: alleVorraete_(),
    reihenfolge: ladenReihenfolge_()   // Abteilungen in der Reihenfolge im Laden (ab 1.3.17)
  };
}

// Reihenfolge der Abteilungen im Laden: Liste der Namen, oben im Blatt = zuerst
function ladenReihenfolge_() {
  var t = tabelle_("laden_reihenfolge");
  return t.zeilen.map(function (z) { return text_(z, t.sp, "abteilung").trim(); }).filter(Boolean);
}

// Ersetzt die ganze Reihenfolge (die App schickt immer die vollständige Liste). Gleiche Namen nur einmal.
var MAX_ABTEILUNGEN_ = 100;
function reihenfolgeSpeichern_(data) {
  var roh = Array.isArray(data.abteilungen) ? data.abteilungen : null;
  if (!roh) return { error: "eingabe", message: "Ungültige Reihenfolge." };
  if (roh.length > MAX_ABTEILUNGEN_) return { error: "eingabe", message: "Höchstens " + MAX_ABTEILUNGEN_ + " Abteilungen." };
  var sauber = [], schon = {};
  for (var k = 0; k < roh.length; k++) {
    var p = pruefeText_(roh[k], MAX_.abteilung, "Abteilung", true);
    if (p.fehler) return { error: "eingabe", message: p.fehler };
    var klein = ohneSchutz_(p.wert).toLowerCase();
    if (schon[klein]) continue;
    schon[klein] = true;
    sauber.push(p.wert);
  }
  var t = tabelle_("laden_reihenfolge");
  if (t.zeilen.length) t.sheet.getRange(2, 1, t.zeilen.length, t.breite).clearContent();
  if (sauber.length) t.sheet.getRange(2, t.sp.abteilung + 1, sauber.length, 1).setValues(sauber.map(function (a) { return [a]; }));
  vergiss_("laden_reihenfolge");
  return { reihenfolge: ladenReihenfolge_() };
}

// --- 5. LEBENSMITTEL ---

// Neu (ohne id) oder ändern (mit id und geaendert_am). Der Name kommt nur einmal vor.
function lebensmittelSpeichern_(data) {
  var name = pruefeText_(data.name, MAX_.name, "einen Namen", true);
  var abt = pruefeText_(data.abteilung, MAX_.abteilung, "Abteilung", false);
  var einheit = pruefeText_(data.einheit, MAX_.einheit, "Einheit", false);
  var notiz = pruefeText_(data.notiz, MAX_.notiz_lm, "Notiz", false);
  var packung = pruefePackung_(data.packung);
  var fehler = [name, abt, einheit, notiz, packung].filter(function (p) { return p.fehler; })[0];
  if (fehler) return { error: "eingabe", message: fehler.fehler };

  var t = tabelle_("lebensmittel");
  var id = String(data.id || "");
  var klein = ohneSchutz_(name.wert).toLowerCase();
  var doppelt = t.zeilen.some(function (z) {
    return aktiv_(t, z) && String(zelle_(z, t.sp, "id")) !== id && text_(z, t.sp, "name").toLowerCase() === klein;
  });
  if (doppelt) return { error: "doppelt", message: "Ein Lebensmittel mit diesem Namen gibt es schon." };

  var werte = { name: name.wert, abteilung: abt.wert, einheit: einheit.wert, notiz: notiz.wert };
  if ("packung" in data) werte.packung = packung.wert;   // eine ältere App schickt keine Packung: dann bleibt sie
  var i;
  if (!id) {
    i = neu_(t, werte);
  } else {
    i = index_(t, id);
    if (i < 0) return { error: "fehlt", message: "Dieses Lebensmittel gibt es nicht mehr. Bitte neu laden." };
    if (veraltet_(t, i, data)) return { error: "geaendert", message: "Wurde inzwischen geändert (zum Beispiel am anderen Handy). Bitte neu laden." };
    aendere_(t, i, werte);
  }
  return { lebensmittel: lebensmittelAus_(t, t.zeilen[i]) };
}

// Weich löschen. Offene Einträge auf der Liste, Zutaten und Vorrat dazu werden mit gelöscht.
function lebensmittelLoeschen_(data) {
  var t = tabelle_("lebensmittel");
  var i = index_(t, data.id);
  if (i < 0) return { error: "fehlt", message: "Dieses Lebensmittel gibt es nicht mehr. Bitte neu laden." };
  if (veraltet_(t, i, data)) return { error: "geaendert", message: "Wurde inzwischen geändert (zum Beispiel am anderen Handy). Bitte neu laden." };
  var id = String(data.id);
  weg_(t, i);
  ["einkaufsliste", "zutaten", "vorrat"].forEach(function (name) {
    var b = tabelle_(name);
    b.zeilen.forEach(function (z, k) {
      if (!aktiv_(b, z) || String(zelle_(z, b.sp, "lebensmittel_id")) !== id) return;
      if (name === "einkaufsliste" && String(zelle_(z, b.sp, "abgehakt_am")) !== "") return;
      weg_(b, k);
    });
  });
  return { ok: true };
}

// Gibt es dieses Lebensmittel (nicht gelöscht)?
function lebensmittelIds_() {
  var t = tabelle_("lebensmittel");
  var ids = {};
  t.zeilen.forEach(function (z) { if (aktiv_(t, z)) ids[String(zelle_(z, t.sp, "id"))] = true; });
  return ids;
}

// --- 6. EINKAUFSLISTE ---

// Setzt Lebensmittel auf die Liste: eintraege = [{ lebensmittel_id, anzahl, gericht_id, notiz }].
// Steht dasselbe Lebensmittel für dasselbe Gericht (oder einzeln) schon offen darauf, steigt die Anzahl.
function aufListe_(data) {
  var liste = Array.isArray(data.eintraege) ? data.eintraege : [];
  if (!liste.length) return { error: "eingabe", message: "Nichts zum Hinzufügen gewählt." };
  if (liste.length > MAX_AUF_EINMAL_) return { error: "eingabe", message: "Zu viele Einträge auf einmal." };
  var lm = lebensmittelIds_();
  var g = tabelle_("gerichte");
  var sauber = [];
  for (var k = 0; k < liste.length; k++) {
    var e = liste[k] || {};
    var lid = String(e.lebensmittel_id || "");
    if (!lm[lid]) return { error: "fehlt", message: "Ein Lebensmittel gibt es nicht mehr. Bitte neu laden." };
    var anzahl = pruefeZahl_(e.anzahl, MIN_MENGE_, "Anzahl");
    if (anzahl.fehler) return { error: "eingabe", message: anzahl.fehler };
    var gid = String(e.gericht_id || "");
    if (gid && index_(g, gid) < 0) return { error: "fehlt", message: "Das Rezept gibt es nicht mehr. Bitte neu laden." };
    var notiz = pruefeText_(e.notiz, MAX_.notiz_liste, "Notiz", false);
    if (notiz.fehler) return { error: "eingabe", message: notiz.fehler };
    sauber.push({ lid: lid, anzahl: anzahl.wert, gid: gid, notiz: notiz.wert });
  }

  var t = tabelle_("einkaufsliste");
  sauber.forEach(function (e) {
    var vorhanden = -1;
    t.zeilen.forEach(function (z, i) {
      if (vorhanden < 0 && aktiv_(t, z) && String(zelle_(z, t.sp, "abgehakt_am")) === ""
        && String(zelle_(z, t.sp, "lebensmittel_id")) === e.lid && String(zelle_(z, t.sp, "gericht_id")) === e.gid) vorhanden = i;
    });
    if (vorhanden >= 0) {
      var werte = { anzahl: Math.min(MAX_ZAHL_, zweiStellen_(zahl_(zelle_(t.zeilen[vorhanden], t.sp, "anzahl")) + e.anzahl)) };
      if (e.notiz) werte.notiz = e.notiz;
      aendere_(t, vorhanden, werte);
    } else {
      neu_(t, { lebensmittel_id: e.lid, anzahl: e.anzahl, gericht_id: e.gid, notiz: e.notiz, abgehakt_am: "" });
    }
  });
  return { liste: offeneListe_(t) };
}

// Anzahl oder Notiz eines offenen Eintrags ändern, oder ihn entfernen (entfernen = true)
function listeAendern_(data) {
  var t = tabelle_("einkaufsliste");
  var i = index_(t, data.id);
  if (i < 0 || String(zelle_(t.zeilen[i], t.sp, "abgehakt_am")) !== "") {
    return { error: "fehlt", message: "Dieser Eintrag ist nicht mehr auf der Liste. Bitte neu laden." };
  }
  if (data.entfernen === true) {
    weg_(t, i);
  } else {
    var anzahl = pruefeZahl_(data.anzahl, MIN_MENGE_, "Anzahl");
    if (anzahl.fehler) return { error: "eingabe", message: anzahl.fehler };
    var notiz = pruefeText_(data.notiz, MAX_.notiz_liste, "Notiz", false);
    if (notiz.fehler) return { error: "eingabe", message: notiz.fehler };
    aendere_(t, i, { anzahl: anzahl.wert, notiz: notiz.wert });
  }
  return { liste: offeneListe_(t) };
}

// Hakt Einträge ab (ids = Liste von ids). Schon abgehakte oder unbekannte bleiben unverändert,
// darum schadet doppeltes Senden nicht. Ist der Vorrat eines Lebensmittels gepflegt, steigt er
// um die Anzahl, und zwar an dem Ort, an dem schon am meisten liegt.
function abhaken_(data) {
  var ids = Array.isArray(data.ids) ? data.ids.map(String) : [];
  if (!ids.length) return { error: "eingabe", message: "Nichts zum Abhaken gewählt." };
  if (ids.length > MAX_AUF_EINMAL_) return { error: "eingabe", message: "Zu viele Einträge auf einmal." };
  var t = tabelle_("einkaufsliste");
  var v = tabelle_("vorrat");
  var abgehakt = 0;
  ids.forEach(function (id) {
    var i = index_(t, id);
    if (i < 0 || String(zelle_(t.zeilen[i], t.sp, "abgehakt_am")) !== "") return;
    aendere_(t, i, { abgehakt_am: jetzt_() });
    abgehakt++;
    var lid = String(zelle_(t.zeilen[i], t.sp, "lebensmittel_id"));
    var bester = -1;
    v.zeilen.forEach(function (z, k) {
      if (!aktiv_(v, z) || String(zelle_(z, v.sp, "lebensmittel_id")) !== lid) return;
      if (bester < 0 || zahl_(zelle_(z, v.sp, "menge")) > zahl_(zelle_(v.zeilen[bester], v.sp, "menge"))) bester = k;
    });
    if (bester >= 0) {
      var neu = zweiStellen_(zahl_(zelle_(v.zeilen[bester], v.sp, "menge")) + zahl_(zelle_(t.zeilen[i], t.sp, "anzahl")));
      aendere_(v, bester, { menge: Math.min(MAX_ZAHL_, neu) });
    }
  });
  return { abgehakt: abgehakt, liste: offeneListe_(t), vorrat: alleVorraete_(v) };
}

// --- 7. REZEPTE (Blatt „gerichte“) ---

// Personen aus dem Sheet: ganze Zahl 1 bis 99, sonst leer (keine Angabe)
function personenAus_(v) {
  var n = Number(v);
  return String(v).trim() !== "" && isFinite(n) && n >= 1 && n <= MAX_PERSONEN_ && Math.round(n) === n ? n : "";
}

// Rezept mit allen Zutaten auf einmal. Beim Ändern werden die alten Zutaten ersetzt.
// Felder, die die Anfrage nicht mitschickt (notiz, text, personen, ergibt, bilder), bleiben unverändert,
// damit eine ältere App nichts überschreibt. „bilder“ ist die Liste der behaltenen Bilder; neue kommen über rezept_bild.
function gerichtSpeichern_(data) {
  var name = pruefeText_(data.name, MAX_.name, "einen Namen", true);
  var notiz = pruefeText_(data.notiz, MAX_.notiz_gericht, "Notiz", false);
  var link = pruefeText_(data.link, MAX_.link, "Link", false);
  var ergibt = pruefeText_(data.ergibt, MAX_.ergibt, "„ergibt“", false);
  var fehler = [name, notiz, link, ergibt].filter(function (p) { return p.fehler; })[0];
  if (fehler) return { error: "eingabe", message: fehler.fehler };
  if (link.wert && !/^https:\/\//i.test(link.wert)) return { error: "eingabe", message: "Der Link muss mit https:// beginnen." };
  var text = bereinigeLang_(data.text, MAX_.text_rezept + 1);
  if (text.replace(/^'/, "").length > MAX_.text_rezept) return { error: "eingabe", message: "Der Rezepttext ist zu lang (höchstens " + MAX_.text_rezept + " Zeichen)." };
  var personen = "";
  var pRoh = String(data.personen == null ? "" : data.personen).trim();
  if (pRoh !== "") {
    personen = Number(pRoh);
    if (!isFinite(personen) || personen < 1 || personen > MAX_PERSONEN_ || Math.round(personen) !== personen) {
      return { error: "eingabe", message: "Personen bitte als ganze Zahl von 1 bis " + MAX_PERSONEN_ + "." };
    }
  }
  if (data.bilder != null && !Array.isArray(data.bilder)) return { error: "eingabe", message: "Ungültige Bilder." };

  var zut = Array.isArray(data.zutaten) ? data.zutaten : [];
  if (zut.length > MAX_ZUTATEN_) return { error: "eingabe", message: "Höchstens " + MAX_ZUTATEN_ + " Zutaten." };
  var lm = lebensmittelIds_();
  var sauber = [];
  var schon = {};
  for (var k = 0; k < zut.length; k++) {
    var lid = String((zut[k] || {}).lebensmittel_id || "");
    if (!lm[lid]) return { error: "fehlt", message: "Eine Zutat gibt es nicht mehr als Lebensmittel. Bitte neu laden." };
    if (schon[lid]) return { error: "eingabe", message: "Eine Zutat steht doppelt da." };
    schon[lid] = true;
    var menge = pruefeZahl_(zut[k].menge, MIN_MENGE_, "Menge");
    if (menge.fehler) return { error: "eingabe", message: menge.fehler };
    // Menge im Rezept in g oder ml (freiwillig) und die Packung des Lebensmittels (freiwillig, ab 1.3.10)
    var rm = "";
    if (zut[k].rezept_menge != null && String(zut[k].rezept_menge).trim() !== "") {
      var r = Number(String(zut[k].rezept_menge).replace(",", "."));
      if (!isFinite(r) || r < MIN_MENGE_ || r > MAX_PACKUNG_ || Math.abs(Math.round(r * 100) - r * 100) > 1e-6) {
        return { error: "eingabe", message: "Menge im Rezept bitte von 0,01 bis " + MAX_PACKUNG_ + " (g oder ml)." };
      }
      rm = zweiStellen_(r);
    }
    var pk = null;
    if ("packung" in (zut[k] || {})) {
      pk = pruefePackung_(zut[k].packung);
      if (pk.fehler) return { error: "eingabe", message: pk.fehler };
    }
    sauber.push({ lebensmittel_id: lid, menge: menge.wert, rezept_menge: rm, packung: pk ? pk.wert : null });
  }

  var g = tabelle_("gerichte");
  var id = String(data.id || "");
  var werte = { name: name.wert, link: link.wert };
  if ("notiz" in data) werte.notiz = notiz.wert;
  if ("text" in data) werte.text = text;
  if ("personen" in data) werte.personen = personen;
  if ("ergibt" in data) werte.ergibt = ergibt.wert;
  var i;
  if (!id) {
    var anzahl = g.zeilen.filter(function (z) { return aktiv_(g, z); }).length;
    if (anzahl >= MAX_REZEPTE_) return { error: "eingabe", message: "Höchstens " + MAX_REZEPTE_ + " Rezepte." };
    i = neu_(g, werte);
    id = String(g.zeilen[i][g.sp.id]);
  } else {
    i = index_(g, id);
    if (i < 0) return { error: "fehlt", message: "Dieses Rezept gibt es nicht mehr. Bitte neu laden." };
    if (veraltet_(g, i, data)) return { error: "geaendert", message: "Wurde inzwischen geändert (zum Beispiel am anderen Handy). Bitte neu laden." };
    if (data.bilder != null) {
      // Nur Bilder behalten, die schon beim Rezept stehen. So kommt keine fremde Datei aus dem Drive dazu.
      var alt = bilderListe_(g.zeilen[i][g.sp.bilder]);
      var behalten = data.bilder.map(function (x) { return String(x); }).filter(function (x, k, liste) {
        return alt.indexOf(x) >= 0 && liste.indexOf(x) === k;
      });
      werte.bilder = behalten.length ? JSON.stringify(behalten) : "";
    }
    aendere_(g, i, werte);
  }
  var zt = tabelle_("zutaten");
  zt.zeilen.forEach(function (z, k) {
    if (aktiv_(zt, z) && String(zelle_(z, zt.sp, "gericht_id")) === id) weg_(zt, k);
  });
  sauber.forEach(function (s) { neu_(zt, { gericht_id: id, lebensmittel_id: s.lebensmittel_id, menge: s.menge, rezept_menge: s.rezept_menge }); });
  // Packung beim Lebensmittel setzen, wenn sie im Rezept geändert wurde. Die App bekommt die geänderten Lebensmittel zurück.
  var lmt = null, geaendert = [];
  sauber.forEach(function (s) {
    if (s.packung === null) return;
    lmt = lmt || tabelle_("lebensmittel");
    var k = index_(lmt, s.lebensmittel_id);
    if (k < 0 || text_(lmt.zeilen[k], lmt.sp, "packung") === s.packung) return;
    aendere_(lmt, k, { packung: s.packung });
    geaendert.push(lebensmittelAus_(lmt, lmt.zeilen[k]));
  });
  var gericht = alleGerichte_().filter(function (x) { return x.id === id; })[0];
  return { gericht: gericht, lebensmittel: geaendert };
}

// Weich löschen mit seinen Zutaten. Lebensmittel bleiben. Offene Einträge auf der Liste bleiben (dann „einzeln“).
function gerichtLoeschen_(data) {
  var g = tabelle_("gerichte");
  var i = index_(g, data.id);
  if (i < 0) return { error: "fehlt", message: "Dieses Rezept gibt es nicht mehr. Bitte neu laden." };
  if (veraltet_(g, i, data)) return { error: "geaendert", message: "Wurde inzwischen geändert (zum Beispiel am anderen Handy). Bitte neu laden." };
  var id = String(data.id);
  weg_(g, i);
  var zt = tabelle_("zutaten");
  zt.zeilen.forEach(function (z, k) {
    if (aktiv_(zt, z) && String(zelle_(z, zt.sp, "gericht_id")) === id) weg_(zt, k);
  });
  return { ok: true };
}

// Bilder eines Rezepts: JSON-Liste von Drive-Kennungen
function bilderListe_(v) {
  var liste;
  try { liste = JSON.parse(String(v == null || v === "" ? "[]" : v)); } catch (e) { liste = []; }
  return Array.isArray(liste) ? liste.map(function (x) { return String(x); }).filter(function (x) { return /^[A-Za-z0-9_-]{20,}$/.test(x); }) : [];
}

// Ein neues Bild beim Rezept hinten anhängen: hochgeladen (bild_daten) oder als Drive-Link (bild).
// Schutz über geaendert_am wie beim Speichern. Liefert das Rezept mit neuem geaendert_am.
function rezeptBild_(data) {
  var g = tabelle_("gerichte");
  var i = index_(g, data.id);
  if (i < 0) return { error: "fehlt", message: "Dieses Rezept gibt es nicht mehr. Bitte neu laden." };
  if (veraltet_(g, i, data)) return { error: "geaendert", message: "Wurde inzwischen geändert (zum Beispiel am anderen Handy). Bitte neu laden." };
  var bilder = bilderListe_(g.zeilen[i][g.sp.bilder]);
  if (bilder.length >= MAX_REZEPT_BILDER_) return { error: "eingabe", message: "Höchstens " + MAX_REZEPT_BILDER_ + " Bilder je Rezept." };
  if (!data.bild_daten && !String(data.bild == null ? "" : data.bild).trim()) return { error: "eingabe", message: "Bitte ein Bild wählen oder einen Drive-Link einfügen." };
  var b = bildAus_({ bild_daten: data.bild_daten, bild: data.bild, name: text_(g.zeilen[i], g.sp, "name") || "Rezept" });
  if (b.fehler) return { error: "eingabe", message: b.fehler };
  if (bilder.indexOf(b.id) >= 0) return { error: "eingabe", message: "Dieses Bild steht schon beim Rezept." };
  bilder.push(b.id);
  aendere_(g, i, { bilder: JSON.stringify(bilder) });
  var id = String(data.id);
  return { gericht: alleGerichte_().filter(function (x) { return x.id === id; })[0] };
}

// --- 7a. BILDER ---

// Kennung einer Drive-Datei aus einem Link („…/file/d/<id>/…“, „…?id=<id>“) oder die Kennung selbst
function driveKennung_(text) {
  var t = String(text == null ? "" : text).trim();
  var m = /\/d\/([A-Za-z0-9_-]{20,})/.exec(t) || /[?&]id=([A-Za-z0-9_-]{20,})/.exec(t) || /^([A-Za-z0-9_-]{20,})$/.exec(t);
  return m ? m[1] : "";
}

// Prüft ein neues Bild und liefert { id } oder { fehler }. Hochgeladene Bilder kommen in den Ordner „Thetadex Rezepte“,
// mit data.ordner = "bucket" in den Ordner „Thetadex Bucket List“.
function bildAus_(data) {
  if (data.bild_daten) {
    var text = String(data.bild_daten);
    if (text.length > MAX_BILD_TEXT_) return { fehler: "Das Bild ist zu groß." };
    var bytes;
    try { bytes = Utilities.base64Decode(text); } catch (e) { return { fehler: "Das Bild ist beschädigt." }; }
    // Nur JPEG oder PNG (an den ersten Bytes erkannt, nicht am Namen)
    var jpeg = bytes.length > 3 && (bytes[0] & 255) === 0xFF && (bytes[1] & 255) === 0xD8;
    var png = bytes.length > 4 && (bytes[0] & 255) === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4E && bytes[3] === 0x47;
    if (!jpeg && !png) return { fehler: "Bitte ein Bild (JPEG oder PNG) wählen." };
    var name = bereinigeText_(data.name, 60) || "Rezept";
    var datei = bildOrdner_(data.ordner).createFile(Utilities.newBlob(bytes, jpeg ? "image/jpeg" : "image/png", name + (jpeg ? ".jpg" : ".png")));
    return { id: datei.getId() };
  }
  var id = driveKennung_(data.bild);
  if (!id) return { fehler: "Der Drive-Link sieht nicht richtig aus. Bitte in Drive „Link kopieren“ nutzen." };
  try {
    var f = DriveApp.getFileById(id);
    if (!/^image\//.test(f.getMimeType())) return { fehler: "Der Drive-Link zeigt nicht auf ein Bild." };
  } catch (e) {
    return { fehler: "Das Bild im Drive wurde nicht gefunden." };
  }
  return { id: id };
}

// Liefert ein Bild als Text. Nur Bilder, die bei einem (nicht gelöschten) Rezept oder Ziel der Bucket List stehen,
// damit niemand über das Skript beliebige Dateien aus dem Drive lesen kann.
function bildLesen_(data) {
  var id = driveKennung_(data.bild);
  if (!id) return { error: "eingabe", message: "Unbekanntes Bild." };
  var g = tabelle_("gerichte");
  var bekannt = g.zeilen.some(function (z) {
    return aktiv_(g, z) && bilderListe_(zelle_(z, g.sp, "bilder")).indexOf(id) >= 0;
  }) || bucketHatBild_(id);
  if (!bekannt) return { error: "eingabe", message: "Unbekanntes Bild." };
  var blob;
  try {
    var f = DriveApp.getFileById(id);
    if (!/^image\//.test(f.getMimeType())) return { error: "eingabe", message: "Die Datei ist kein Bild." };
    blob = f.getSize() > MAX_BILD_SENDEN_ ? f.getThumbnail() : f.getBlob();
  } catch (e) {
    return { error: "fehlt", message: "Das Bild ist nicht mehr im Drive." };
  }
  if (!blob) return { error: "gross", message: "Das Bild ist zu groß für eine Vorschau. Bitte kleiner hochladen." };
  return { typ: blob.getContentType(), daten: Utilities.base64Encode(blob.getBytes()) };
}

// --- 8. VORRAT ---

// Menge an einem Ort setzen. Mit id: diese Zeile ändern. Ohne id: gibt es den Ort beim Lebensmittel schon,
// wird seine Menge gesetzt, sonst kommt eine neue Zeile dazu. Menge 0 heißt „gepflegt, gerade nichts da“.
function vorratSpeichern_(data) {
  var lid = String(data.lebensmittel_id || "");
  if (!lebensmittelIds_()[lid]) return { error: "fehlt", message: "Dieses Lebensmittel gibt es nicht mehr. Bitte neu laden." };
  var ort = pruefeText_(data.ort, MAX_.ort, "einen Ort", true);
  if (ort.fehler) return { error: "eingabe", message: ort.fehler };
  var menge = pruefeZahl_(data.menge, 0, "Menge");
  if (menge.fehler) return { error: "eingabe", message: menge.fehler };

  var v = tabelle_("vorrat");
  var i = -1;
  if (data.id) {
    i = index_(v, data.id);
    if (i < 0) return { error: "fehlt", message: "Diesen Vorrat gibt es nicht mehr. Bitte neu laden." };
  } else {
    var klein = ohneSchutz_(ort.wert).toLowerCase();
    v.zeilen.forEach(function (z, k) {
      if (i < 0 && aktiv_(v, z) && String(zelle_(z, v.sp, "lebensmittel_id")) === lid && text_(z, v.sp, "ort").toLowerCase() === klein) i = k;
    });
  }
  if (i >= 0) aendere_(v, i, { ort: ort.wert, menge: menge.wert, lebensmittel_id: lid });
  else neu_(v, { lebensmittel_id: lid, ort: ort.wert, menge: menge.wert });
  return { vorrat: alleVorraete_(v) };
}

function vorratLoeschen_(data) {
  var v = tabelle_("vorrat");
  var i = index_(v, data.id);
  if (i >= 0) weg_(v, i);
  return { vorrat: alleVorraete_(v) };
}

// --- 9. UNI (Etappe 5) ---
// Semester, Module mit Kursen (jede Woche in der Vorlesungszeit), Termine (einmalig, mehrtägig, jede Woche an
// bestimmten Tagen oder „einmal anders“). Prüfungen sind Termine der Art „pruefung“ mit Kurs und „bestanden“.
// Daten und Uhrzeiten stehen als Text (JJJJ-MM-TT, HH:MM). Hat das Sheet doch ein Datum daraus gemacht, wird es hier zurückgewandelt.

// Datum als JJJJ-MM-TT (leer, wenn keins)
function datum_(v) {
  if (v instanceof Date && !isNaN(v)) return Utilities.formatDate(v, Session.getScriptTimeZone(), "yyyy-MM-dd");
  var t = ohneSchutz_(v).trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(t) ? t : "";
}

// Uhrzeit als HH:MM (leer, wenn keine)
function uhr_(v) {
  if (v instanceof Date && !isNaN(v)) return Utilities.formatDate(v, Session.getScriptTimeZone(), "HH:mm");
  var t = ohneSchutz_(v).trim();
  var m = /^(\d{1,2}):(\d{2})/.exec(t);
  return m ? ("0" + m[1]).slice(-2) + ":" + m[2] : "";
}

// Prüft ein Datum aus der App. Liefert { wert } oder { fehler }; leer nur, wenn nicht Pflicht.
function pruefeDatum_(roh, titel, pflicht) {
  var t = String(roh == null ? "" : roh).trim();
  if (!t) return pflicht ? { fehler: "Bitte " + titel + " angeben." } : { wert: "" };
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t);
  var d = m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
  if (!d || d.getMonth() !== Number(m[2]) - 1 || d.getDate() !== Number(m[3]) || Number(m[1]) < 2000 || Number(m[1]) > 2100) {
    return { fehler: titel + ": bitte ein gültiges Datum." };
  }
  return { wert: t };
}

// Prüft eine Uhrzeit aus der App (HH:MM, 00:00 bis 23:59)
function pruefeUhr_(roh, titel, pflicht) {
  var t = String(roh == null ? "" : roh).trim();
  if (!t) return pflicht ? { fehler: "Bitte " + titel + " angeben." } : { wert: "" };
  var m = /^(\d{2}):(\d{2})$/.exec(t);
  if (!m || Number(m[1]) > 23 || Number(m[2]) > 59) return { fehler: titel + ": bitte als Uhrzeit (zum Beispiel 08:30)." };
  return { wert: t };
}

// Tage zwischen zwei Daten (JJJJ-MM-TT)
function tageZwischen_(a, b) {
  var x = a.split("-"), y = b.split("-");
  return Math.round((Date.UTC(y[0], y[1] - 1, y[2]) - Date.UTC(x[0], x[1] - 1, x[2])) / 86400000);
}

// Ein Wert aus einer festen Liste
function pruefeListe_(roh, liste, titel, vorgabe) {
  var t = String(roh == null ? "" : roh).trim() || vorgabe || "";
  if (liste.indexOf(t) < 0) return { fehler: "Bitte " + titel + " wählen." };
  return { wert: t };
}

// Gibt es diese id (nicht gelöscht) im Blatt? Leer ist erlaubt.
function pruefeVerweis_(t, roh, titel) {
  var id = String(roh == null ? "" : roh).trim();
  if (id && index_(t, id) < 0) return { fehler: titel + " gibt es nicht mehr. Bitte neu laden." };
  return { wert: id };
}

function semesterAus_(t, z) {
  return {
    id: String(zelle_(z, t.sp, "id")),
    name: text_(z, t.sp, "name"),
    beginn: datum_(zelle_(z, t.sp, "beginn")),
    ende: datum_(zelle_(z, t.sp, "ende")),
    vorlesung_beginn: datum_(zelle_(z, t.sp, "vorlesung_beginn")),
    vorlesung_ende: datum_(zelle_(z, t.sp, "vorlesung_ende")),
    geaendert_am: stempel_(zelle_(z, t.sp, "geaendert_am"))
  };
}

// Wochentage als Text „1,3“ (1 = Montag … 7 = Sonntag). Liest nur die Ziffern 1 bis 7,
// so geht es auch, wenn das Sheet aus „1,3“ eine Zahl 1.3 gemacht hat.
function tage_(v) {
  var gesehen = {};
  String(v == null ? "" : v).replace(/[1-7]/g, function (c) { gesehen[c] = true; return c; });
  return Object.keys(gesehen).sort().join(",");
}

function terminAus_(t, z) {
  return {
    id: String(zelle_(z, t.sp, "id")),
    titel: text_(z, t.sp, "titel"),
    art: text_(z, t.sp, "art"),
    beginn: datum_(zelle_(z, t.sp, "beginn")),
    ende: datum_(zelle_(z, t.sp, "ende")),
    von: uhr_(zelle_(z, t.sp, "von")),
    bis: uhr_(zelle_(z, t.sp, "bis")),
    tage: tage_(zelle_(z, t.sp, "tage")),
    ort: text_(z, t.sp, "ort"),
    modul_id: String(zelle_(z, t.sp, "modul_id")),
    kurs_id: String(zelle_(z, t.sp, "kurs_id")),
    stunde_id: String(zelle_(z, t.sp, "stunde_id")),
    bestanden: istWahr_(zelle_(z, t.sp, "bestanden")),
    leistung: text_(z, t.sp, "leistung"),
    notiz: text_(z, t.sp, "notiz"),
    geaendert_am: stempel_(zelle_(z, t.sp, "geaendert_am"))
  };
}

function ectsAus_(v) {
  var t = String(v == null ? "" : v).trim();
  return t === "" ? null : zahl_(t);
}

function modulAus_(t, z) {
  return {
    id: String(zelle_(z, t.sp, "id")),
    name: text_(z, t.sp, "name"),
    kuerzel: text_(z, t.sp, "kuerzel"),
    bereich: text_(z, t.sp, "bereich"),
    pflicht: text_(z, t.sp, "pflicht") || "pflicht",
    ects: ectsAus_(zelle_(z, t.sp, "ects")),
    status: text_(z, t.sp, "status") || "offen",
    semester_id: String(zelle_(z, t.sp, "semester_id")),
    notiz: text_(z, t.sp, "notiz"),
    geaendert_am: stempel_(zelle_(z, t.sp, "geaendert_am"))
  };
}

function kursAus_(t, z) {
  var tag = zahl_(zelle_(z, t.sp, "tag"));
  return {
    id: String(zelle_(z, t.sp, "id")),
    modul_id: String(zelle_(z, t.sp, "modul_id")),
    name: text_(z, t.sp, "name"),
    ects: ectsAus_(zelle_(z, t.sp, "ects")),
    semester_id: String(zelle_(z, t.sp, "semester_id")),
    tag: tag >= 1 && tag <= 7 ? tag : 0,
    von: uhr_(zelle_(z, t.sp, "von")),
    bis: uhr_(zelle_(z, t.sp, "bis")),
    ort: text_(z, t.sp, "ort"),
    dozent: text_(z, t.sp, "dozent"),
    pruefungsleistung: text_(z, t.sp, "pruefungsleistung"),
    notiz: text_(z, t.sp, "notiz"),
    geaendert_am: stempel_(zelle_(z, t.sp, "geaendert_am"))
  };
}

// Blätter, die die App lesen und speichern darf
var UNI_LESEN_ = { semester: semesterAus_, module: modulAus_, kurse: kursAus_, termine: terminAus_ };

// Alles für den Reiter Uni in einer Antwort
function uni_() {
  var d = {};
  Object.keys(UNI_LESEN_).forEach(function (name) {
    var t = tabelle_(name);
    d[name] = t.zeilen.filter(function (z) { return aktiv_(t, z); }).map(function (z) { return UNI_LESEN_[name](t, z); });
  });
  var ue = tabelle_("uni_einstellungen");
  var ziel = ECTS_ZIEL_;
  ue.zeilen.forEach(function (z) {
    if (String(zelle_(z, ue.sp, "name")).trim() === "ects_ziel" && zahl_(zelle_(z, ue.sp, "wert")) > 0) ziel = zahl_(zelle_(z, ue.sp, "wert"));
  });
  d.ects_ziel = ziel;
  return d;
}

// ECTS: leer oder 0 bis 60, halbe erlaubt
function pruefeEcts_(roh) {
  var t = String(roh == null ? "" : roh).trim();
  var n = Number(t.replace(",", "."));
  if (t === "") return { wert: "" };
  return isFinite(n) && n >= 0 && n <= 60 && Math.round(n * 2) === n * 2 ? { wert: n } : { fehler: "ECTS bitte als Zahl von 0 bis 60 (halbe erlaubt)." };
}

// Anzahl aktiver Zeilen eines Blatts
function anzahl_(t) {
  return t.zeilen.filter(function (z) { return aktiv_(t, z); }).length;
}

// Prüft einen Eintrag je Blatt. Liefert { werte } oder { fehler }.
function pruefeUni_(blatt, e, id) {
  var p = {}, fehler;
  var erster = function (liste) { return liste.filter(function (x) { return x.fehler; })[0]; };
  if (blatt === "semester") {
    p.name = pruefeText_(e.name, UNI_MAX_.semester, "einen Namen", true);
    p.beginn = pruefeDatum_(e.beginn, "den Semesterbeginn", true);
    p.ende = pruefeDatum_(e.ende, "das Semesterende", true);
    p.vorlesung_beginn = pruefeDatum_(e.vorlesung_beginn, "den Vorlesungsbeginn", true);
    p.vorlesung_ende = pruefeDatum_(e.vorlesung_ende, "das Vorlesungsende", true);
    fehler = erster([p.name, p.beginn, p.ende, p.vorlesung_beginn, p.vorlesung_ende]);
    if (fehler) return fehler;
    var dauer = tageZwischen_(p.beginn.wert, p.ende.wert);
    if (dauer < 1 || dauer > 366) return { fehler: "Das Semesterende muss nach dem Beginn liegen (höchstens ein Jahr)." };
    if (p.vorlesung_beginn.wert < p.beginn.wert || p.vorlesung_ende.wert > p.ende.wert || p.vorlesung_ende.wert < p.vorlesung_beginn.wert) {
      return { fehler: "Die Vorlesungszeit muss im Semester liegen und darf nicht vor ihrem Beginn enden." };
    }
    var t = tabelle_("semester");
    var klein = ohneSchutz_(p.name.wert).toLowerCase();
    var doppelt = t.zeilen.some(function (z) {
      return aktiv_(t, z) && String(zelle_(z, t.sp, "id")) !== id && text_(z, t.sp, "name").toLowerCase() === klein;
    });
    if (doppelt) return { fehler: "Ein Semester mit diesem Namen gibt es schon." };
  } else if (blatt === "kurse") {
    p.modul_id = pruefeVerweis_(tabelle_("module"), e.modul_id, "Das Modul");
    if (!p.modul_id.fehler && !p.modul_id.wert) p.modul_id = { fehler: "Bitte ein Modul wählen." };
    p.name = pruefeText_(e.name, UNI_MAX_.kurs, "einen Namen", true);
    p.ects = pruefeEcts_(e.ects);
    p.semester_id = pruefeVerweis_(tabelle_("semester"), e.semester_id, "Das Semester");
    var roh = String(e.tag == null ? "" : e.tag).trim();
    var tag = Number(roh);
    p.tag = roh === "" || roh === "0" ? { wert: "" } : (Math.floor(tag) === tag && tag >= 1 && tag <= 7 ? { wert: tag } : { fehler: "Bitte einen Wochentag wählen." });
    p.von = pruefeUhr_(e.von, "die Anfangszeit", false);
    p.bis = pruefeUhr_(e.bis, "die Endzeit", false);
    p.ort = pruefeText_(e.ort, UNI_MAX_.ort, "Raum", false);
    p.dozent = pruefeText_(e.dozent, UNI_MAX_.dozent, "Dozent*in", false);
    p.pruefungsleistung = pruefeText_(e.pruefungsleistung, UNI_MAX_.leistung, "Prüfungsleistung", false);
    p.notiz = pruefeText_(e.notiz, UNI_MAX_.notiz, "Notiz", false);
    fehler = erster([p.modul_id, p.name, p.ects, p.semester_id, p.tag, p.von, p.bis, p.ort, p.dozent, p.pruefungsleistung, p.notiz]);
    if (fehler) return fehler;
    var mitZeit = [p.tag.wert, p.von.wert, p.bis.wert].filter(function (w) { return w !== ""; }).length;
    if (mitZeit !== 0 && mitZeit !== 3) return { fehler: "Bitte Tag, Anfang und Ende angeben oder alle drei leer lassen." };
    if (p.von.wert && p.bis.wert <= p.von.wert) return { fehler: "Die Endzeit muss nach der Anfangszeit liegen." };
    if (!id && anzahl_(tabelle_("kurse")) >= UNI_MAX_KURSE_) return { fehler: "Höchstens " + UNI_MAX_KURSE_ + " Kurse." };
  } else if (blatt === "termine") {
    p.titel = pruefeText_(e.titel, UNI_MAX_.titel, "einen Titel", true);
    p.art = pruefeListe_(e.art, UNI_ARTEN_TERMIN_, "eine Art");
    p.beginn = pruefeDatum_(e.beginn, "den ersten Tag", true);
    p.ende = pruefeDatum_(e.ende, "Bis", false);
    p.von = pruefeUhr_(e.von, "Von", false);
    p.bis = pruefeUhr_(e.bis, "Bis (Uhrzeit)", false);
    p.tage = { wert: tage_(Array.isArray(e.tage) ? e.tage.join(",") : e.tage) };
    p.ort = pruefeText_(e.ort, UNI_MAX_.ort, "Raum oder Strecke", false);
    var kurse = tabelle_("kurse");
    p.kurs_id = pruefeVerweis_(kurse, e.kurs_id, "Der Kurs");
    p.modul_id = pruefeVerweis_(tabelle_("module"), e.modul_id, "Das Modul");
    // „einmal anders“: zeigt auf einen Kurs oder einen wiederkehrenden Termin
    var sid = String(e.stunde_id == null ? "" : e.stunde_id).trim();
    p.stunde_id = sid && index_(kurse, sid) < 0 && index_(tabelle_("termine"), sid) < 0
      ? { fehler: "Den wöchentlichen Eintrag gibt es nicht mehr. Bitte neu laden." } : { wert: sid };
    p.bestanden = { wert: e.bestanden === true || e.bestanden === "true" };
    p.leistung = pruefeText_(e.leistung, UNI_MAX_.leistung, "Art der Prüfung", false);
    p.notiz = pruefeText_(e.notiz, UNI_MAX_.notiz, "Notiz", false);
    fehler = erster([p.titel, p.art, p.beginn, p.ende, p.von, p.bis, p.ort, p.kurs_id, p.modul_id, p.stunde_id, p.leistung, p.notiz]);
    if (fehler) return fehler;
    if (p.art.wert !== "pruefung") { p.bestanden.wert = false; p.leistung.wert = ""; }
    // Der Kurs bestimmt das Modul
    if (p.kurs_id.wert) {
      var kz = kurse.zeilen[index_(kurse, p.kurs_id.wert)];
      p.modul_id.wert = String(zelle_(kz, kurse.sp, "modul_id"));
    }
    if (p.ende.wert === p.beginn.wert) p.ende.wert = "";
    if (p.ende.wert) {
      var tage = tageZwischen_(p.beginn.wert, p.ende.wert);
      if (tage < 0 || tage > 366) return { fehler: "Der letzte Tag darf nicht vor dem ersten liegen (höchstens ein Jahr)." };
    }
    if (Boolean(p.von.wert) !== Boolean(p.bis.wert)) return { fehler: "Bitte beide Uhrzeiten angeben oder keine (ganztägig)." };
    var proTag = !p.ende.wert || p.tage.wert;   // die Uhrzeit gilt an jedem Tag für sich
    if (p.von.wert && proTag && p.bis.wert <= p.von.wert) return { fehler: "Die Endzeit muss nach der Anfangszeit liegen." };
    if (p.tage.wert && !p.ende.wert) return { fehler: "Für „jede Woche“ bitte auch den letzten Tag angeben." };
    if (p.stunde_id.wert && (p.ende.wert || p.tage.wert)) return { fehler: "„Einmal anders“ gilt nur für einen Tag." };
    if (p.stunde_id.wert && p.stunde_id.wert === id) return { fehler: "Ein Termin kann nicht von sich selbst abweichen." };
    if (!id && anzahl_(tabelle_("termine")) >= UNI_MAX_TERMINE_) return { fehler: "Höchstens " + UNI_MAX_TERMINE_ + " Termine." };
  } else if (blatt === "module") {
    p.name = pruefeText_(e.name, UNI_MAX_.modul, "einen Namen", true);
    p.kuerzel = pruefeText_(e.kuerzel, UNI_MAX_.kuerzel, "Kürzel", false);
    p.bereich = pruefeText_(e.bereich, UNI_MAX_.bereich, "Bereich", false);
    p.pflicht = pruefeListe_(e.pflicht, UNI_PFLICHT_, "Pflicht, Wahlpflicht oder Auflage", "pflicht");
    p.ects = pruefeEcts_(e.ects);
    p.status = pruefeListe_(e.status, UNI_STATUS_, "einen Stand", "offen");
    p.semester_id = pruefeVerweis_(tabelle_("semester"), e.semester_id, "Das Semester");
    p.notiz = pruefeText_(e.notiz, UNI_MAX_.notiz, "Notiz", false);
    fehler = erster([p.name, p.kuerzel, p.bereich, p.pflicht, p.ects, p.status, p.semester_id, p.notiz]);
    if (fehler) return fehler;
  } else {
    return { fehler: "Unbekanntes Blatt." };
  }
  var werte = {};
  Object.keys(p).forEach(function (k) { werte[k] = p[k].wert; });
  return { werte: werte };
}

// Neu (ohne id) oder ändern (mit id und geaendert_am). data = { blatt, eintrag }. Antwort: alle Uni-Daten.
function uniSpeichern_(data) {
  var blatt = String(data.blatt || "");
  if (!UNI_LESEN_[blatt]) return { error: "eingabe", message: "Unbekanntes Blatt." };
  var e = data.eintrag || {};
  var id = String(e.id || "");
  var g = pruefeUni_(blatt, e, id);
  if (g.fehler) return { error: "eingabe", message: g.fehler };
  var t = tabelle_(blatt);
  if (!id) {
    neu_(t, g.werte);
  } else {
    var i = index_(t, id);
    if (i < 0) return { error: "fehlt", message: "Diesen Eintrag gibt es nicht mehr. Bitte neu laden." };
    if (veraltet_(t, i, e)) return { error: "geaendert", message: "Wurde inzwischen geändert (zum Beispiel am anderen Gerät). Bitte neu laden." };
    aendere_(t, i, g.werte);
  }
  return uni_();
}

// Weich löschen. Was mitgeht:
// Modul → seine Kurse (und deren „einmal anders“). Kurs oder wiederkehrender Termin → seine Termine „einmal anders“.
// Prüfungen und andere Termine bleiben, sie werden nur vom Modul oder Kurs ausgetragen. Semester → nur ausgetragen.
// data = { blatt, id, geaendert_am }.
function uniLoeschen_(data) {
  var blatt = String(data.blatt || "");
  if (!UNI_LESEN_[blatt]) return { error: "eingabe", message: "Unbekanntes Blatt." };
  var t = tabelle_(blatt);
  var i = index_(t, data.id);
  if (i < 0) return { error: "fehlt", message: "Diesen Eintrag gibt es nicht mehr. Bitte neu laden." };
  if (veraltet_(t, i, data)) return { error: "geaendert", message: "Wurde inzwischen geändert (zum Beispiel am anderen Gerät). Bitte neu laden." };
  var id = String(data.id);
  weg_(t, i);

  // In einem Blatt alle aktiven Zeilen mit spalte in werte: löschen oder die Spalte leeren. Liefert die ids.
  function jeZeile(name, spalte, werte, loeschen) {
    var b = tabelle_(name);
    var ids = [];
    b.zeilen.forEach(function (z, k) {
      if (!aktiv_(b, z) || !werte[String(zelle_(z, b.sp, spalte))]) return;
      ids.push(String(zelle_(z, b.sp, "id")));
      if (loeschen) weg_(b, k);
      else { var w = {}; w[spalte] = ""; aendere_(b, k, w); }
    });
    return ids;
  }
  var eins = {};
  eins[id] = true;
  if (blatt === "semester") {
    jeZeile("module", "semester_id", eins, false);
    jeZeile("kurse", "semester_id", eins, false);
  } else if (blatt === "module") {
    var kurse = {};
    jeZeile("kurse", "modul_id", eins, true).forEach(function (k) { kurse[k] = true; });
    jeZeile("termine", "stunde_id", kurse, true);
    jeZeile("termine", "kurs_id", kurse, false);
    jeZeile("termine", "modul_id", eins, false);
  } else if (blatt === "kurse") {
    jeZeile("termine", "stunde_id", eins, true);
    jeZeile("termine", "kurs_id", eins, false);
  } else if (blatt === "termine") {
    jeZeile("termine", "stunde_id", eins, true);
  }
  return uni_();
}

// --- 10. BUCKET LIST (Etappe 14) ---
// Eine gemeinsame Liste von Zielen. Person und Partner*in dürfen alles (ab 1.8.3, ERLAUBT_).
// Es gibt eine Hauptliste (Spalte liste leer) und weitere Listen mit Namen (ab 1.6.2), je ein Unterreiter in der App.
// Offene Ziele stehen oben, erreichte unten unter „Erreicht“. Beide Gruppen haben ihre eigene Reihenfolge
// (Spalte reihenfolge, kleine Zahl = oben). Ein neues Ziel und ein Ziel, das die Gruppe wechselt, kommt ganz nach oben.

function bucketAus_(t, z) {
  return {
    id: String(zelle_(z, t.sp, "id")),
    titel: text_(z, t.sp, "titel"),
    notiz: text_(z, t.sp, "notiz"),
    erledigt_am: datum_(zelle_(z, t.sp, "erledigt_am")),
    reihenfolge: zahl_(zelle_(z, t.sp, "reihenfolge")),
    bild: driveKennung_(zelle_(z, t.sp, "bild")),
    liste: text_(z, t.sp, "liste").trim(),
    projekt: t.sp.projekt == null ? "" : text_(z, t.sp, "projekt").trim(),
    geaendert_am: stempel_(zelle_(z, t.sp, "geaendert_am"))
  };
}

// Alle Ziele (nicht gelöscht). Die App sortiert sie nach reihenfolge.
function bucketZiele_() {
  var t = tabelle_("bucketlist");
  return t.zeilen.filter(function (z) { return aktiv_(t, z); }).map(function (z) { return bucketAus_(t, z); });
}

// Kleinste Zahl der Gruppe (offen oder erreicht, in derselben Liste) minus 1: so steht das Ziel dort ganz oben
function bucketOben_(t, erreicht, ohneId, liste) {
  var min = null;
  var name = ohneSchutz_(liste).trim().toLowerCase();
  t.zeilen.forEach(function (z) {
    if (!aktiv_(t, z) || String(zelle_(z, t.sp, "id")) === ohneId) return;
    if ((datum_(zelle_(z, t.sp, "erledigt_am")) !== "") !== erreicht) return;
    if (text_(z, t.sp, "liste").trim().toLowerCase() !== name) return;
    var n = zahl_(zelle_(z, t.sp, "reihenfolge"));
    if (min === null || n < min) min = n;
  });
  return min === null ? 0 : min - 1;
}

// Heute als JJJJ-MM-TT
function heute_() {
  return Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd");
}

// Neu (ohne id) oder ändern (mit id und geaendert_am). data = { titel, notiz, erledigt_am, bild, liste }.
// liste: leer = Hauptliste, sonst Name einer Liste (bis 40 Zeichen). Fehlt es in der Anfrage, bleibt es.
// erledigt_am: leer = offen, sonst das Datum „erreicht am“ (von Hand änderbar). Fehlt es in der Anfrage, bleibt es.
// bild: nur die schon gespeicherte Kennung (behalten) oder leer (Bild weg). Neue Bilder kommen über bucket_bild.
function bucketSpeichern_(data) {
  var titel = pruefeText_(data.titel, BUCKET_MAX_.titel, "einen Titel", true);
  if (titel.fehler) return { error: "eingabe", message: titel.fehler };
  var notiz = bereinigeLang_(data.notiz, BUCKET_MAX_.notiz + 1);
  if (notiz.replace(/^'/, "").length > BUCKET_MAX_.notiz) return { error: "eingabe", message: "Die Notiz ist zu lang (höchstens " + BUCKET_MAX_.notiz + " Zeichen)." };
  var liste = null;
  if ("liste" in data) {
    liste = pruefeText_(data.liste, BUCKET_MAX_.liste, "Liste", false);
    if (liste.fehler) return { error: "eingabe", message: liste.fehler };
  }
  var datum = null;
  if ("erledigt_am" in data) {
    datum = pruefeDatum_(data.erledigt_am, "„Erreicht am“", false);
    if (datum.fehler) return { error: "eingabe", message: datum.fehler };
  }
  // projekt (ab 1.13.56): fehlt es in der Anfrage, bleibt es
  var projekt = null;
  if ("projekt" in data) {
    projekt = String(data.projekt == null ? "" : data.projekt).trim();
    if (projekt && !istProjekt_(projekt)) return { error: "fehlt", message: "Dieses Projekt gibt es nicht mehr. Bitte neu laden." };
  }

  var t = tabelle_("bucketlist");
  var id = String(data.id || "");
  var werte = { titel: titel.wert, notiz: notiz };
  if (projekt !== null && t.sp.projekt != null) werte.projekt = projekt;
  var warErreichtVorher = false;
  var i;
  if (!id) {
    var anzahl = t.zeilen.filter(function (z) { return aktiv_(t, z); }).length;
    if (anzahl >= BUCKET_MAX_ZIELE_) return { error: "eingabe", message: "Höchstens " + BUCKET_MAX_ZIELE_ + " Ziele." };
    werte.erledigt_am = datum ? datum.wert : "";
    werte.liste = liste ? liste.wert : "";
    werte.reihenfolge = bucketOben_(t, werte.erledigt_am !== "", "", werte.liste);
    werte.bild = "";
    i = neu_(t, werte);
  } else {
    i = index_(t, id);
    if (i < 0) return { error: "fehlt", message: "Dieses Ziel gibt es nicht mehr. Bitte neu laden." };
    if (veraltet_(t, i, data)) return { error: "geaendert", message: "Wurde inzwischen geändert (zum Beispiel am anderen Gerät). Bitte neu laden." };
    var z = t.zeilen[i];
    var warErreicht = datum_(zelle_(z, t.sp, "erledigt_am")) !== "";
    warErreichtVorher = warErreicht;
    var istErreicht = datum ? datum.wert !== "" : warErreicht;
    var alteListe = text_(z, t.sp, "liste").trim();
    var neueListe = liste ? ohneSchutz_(liste.wert) : alteListe;
    if (datum) werte.erledigt_am = datum.wert;
    if (liste) werte.liste = liste.wert;
    // Wechselt das Ziel die Gruppe oder die Liste, steht es dort ganz oben
    if (istErreicht !== warErreicht || neueListe.toLowerCase() !== alteListe.toLowerCase()) {
      werte.reihenfolge = bucketOben_(t, istErreicht, id, neueListe);
    }
    if ("bild" in data) {
      var alt = driveKennung_(zelle_(z, t.sp, "bild"));
      var neu = String(data.bild == null ? "" : data.bild);
      if (neu && neu !== alt) return { error: "eingabe", message: "Ein neues Bild bitte über „Bild wählen“ hinzufügen." };
      werte.bild = neu;
    }
    aendere_(t, i, werte);
  }
  // Gerade erreicht: Projekt und Bingo-Karte im Verbund mit abhaken
  var ziel = bucketAus_(t, t.zeilen[i]);
  if (!warErreichtVorher && ziel.erledigt_am !== "") verbundErledigt_([], [ziel.id]);
  return { ziel: ziel };
}

// Haken setzen oder abnehmen. data = { id, geaendert_am, erledigt (true oder false) }.
// Mit Haken: „erreicht am“ = heute, das Ziel kommt unter „Erreicht“ ganz nach oben.
// Ohne Haken: das Datum ist weg, das Ziel steht wieder oben bei den offenen.
function bucketHaken_(data) {
  var t = tabelle_("bucketlist");
  var i = index_(t, data.id);
  if (i < 0) return { error: "fehlt", message: "Dieses Ziel gibt es nicht mehr. Bitte neu laden." };
  if (veraltet_(t, i, data)) return { error: "geaendert", message: "Wurde inzwischen geändert (zum Beispiel am anderen Gerät). Bitte neu laden." };
  var erreicht = data.erledigt === true;
  var vorher = datum_(zelle_(t.zeilen[i], t.sp, "erledigt_am")) !== "";
  if (erreicht !== vorher) {
    aendere_(t, i, { erledigt_am: erreicht ? heute_() : "", reihenfolge: bucketOben_(t, erreicht, String(data.id), text_(t.zeilen[i], t.sp, "liste")) });
    // Gerade erreicht: Projekt und Bingo-Karte im Verbund mit abhaken (Haken abnehmen wirkt nur hier)
    if (erreicht) verbundErledigt_([], [String(data.id)]);
  }
  return { ziel: bucketAus_(t, t.zeilen[i]) };
}

// Ein Bild beim Ziel setzen (ersetzt das alte; die alte Datei bleibt im Drive): hochgeladen (bild_daten) oder Drive-Link (bild).
function bucketBild_(data) {
  var t = tabelle_("bucketlist");
  var i = index_(t, data.id);
  if (i < 0) return { error: "fehlt", message: "Dieses Ziel gibt es nicht mehr. Bitte neu laden." };
  if (veraltet_(t, i, data)) return { error: "geaendert", message: "Wurde inzwischen geändert (zum Beispiel am anderen Gerät). Bitte neu laden." };
  if (!data.bild_daten && !String(data.bild == null ? "" : data.bild).trim()) return { error: "eingabe", message: "Bitte ein Bild wählen oder einen Drive-Link einfügen." };
  var b = bildAus_({ bild_daten: data.bild_daten, bild: data.bild, name: text_(t.zeilen[i], t.sp, "titel") || "Ziel", ordner: "bucket" });
  if (b.fehler) return { error: "eingabe", message: b.fehler };
  aendere_(t, i, { bild: b.id });
  return { ziel: bucketAus_(t, t.zeilen[i]) };
}

// Weich löschen. Das Bild bleibt im Drive.
function bucketLoeschen_(data) {
  var t = tabelle_("bucketlist");
  var i = index_(t, data.id);
  if (i < 0) return { error: "fehlt", message: "Dieses Ziel gibt es nicht mehr. Bitte neu laden." };
  if (veraltet_(t, i, data)) return { error: "geaendert", message: "Wurde inzwischen geändert (zum Beispiel am anderen Gerät). Bitte neu laden." };
  weg_(t, i);
  return { ok: true };
}

// Neue Reihenfolge. data.ids = alle Ziele in der gewünschten Reihenfolge (die App schickt offene und erreichte).
// Genannte Ziele bekommen 1, 2, 3 …; nicht genannte (zum Beispiel inzwischen neu) kommen dahinter in ihrer alten Folge.
// Ändert geaendert_am nicht, damit ein offenes Formular am anderen Gerät gültig bleibt. Schreibt nur die eine Spalte.
function bucketReihenfolge_(data) {
  var ids = Array.isArray(data.ids) ? data.ids.map(String) : null;
  if (!ids || ids.length > BUCKET_MAX_ZIELE_) return { error: "eingabe", message: "Ungültige Reihenfolge." };
  var t = tabelle_("bucketlist");
  var platz = {};
  var hat = function (id) { return Object.prototype.hasOwnProperty.call(platz, id); };
  ids.forEach(function (id, k) { if (!hat(id)) platz[id] = k + 1; });
  var rest = [];
  t.zeilen.forEach(function (z, k) {
    if (aktiv_(t, z) && !hat(String(zelle_(z, t.sp, "id")))) rest.push(k);
  });
  rest.sort(function (a, b) { return zahl_(zelle_(t.zeilen[a], t.sp, "reihenfolge")) - zahl_(zelle_(t.zeilen[b], t.sp, "reihenfolge")); });
  var weiter = ids.length;
  rest.forEach(function (k) { t.zeilen[k][t.sp.reihenfolge] = ++weiter; });
  t.zeilen.forEach(function (z) {
    var id = String(zelle_(z, t.sp, "id"));
    if (aktiv_(t, z) && hat(id)) z[t.sp.reihenfolge] = platz[id];
  });
  if (t.zeilen.length) {
    t.sheet.getRange(2, t.sp.reihenfolge + 1, t.zeilen.length, 1).setValues(t.zeilen.map(function (z) { return [z[t.sp.reihenfolge]]; }));
  }
  return { ziele: bucketZiele_() };
}

// Steht dieses Bild bei einem Ziel der Bucket List? Fehlt das Blatt noch, dann nein (Rezeptbilder gehen weiter).
function bucketHatBild_(id) {
  var t;
  try { t = tabelle_("bucketlist"); } catch (e) { return false; }
  return t.zeilen.some(function (z) { return aktiv_(t, z) && driveKennung_(zelle_(z, t.sp, "bild")) === id; });
}

// --- 11. PROJEKTE (Etappe 16) ---
// Eine schlichte Übersicht über Projekte mit Titel, Notiz und Status. Ein Projekt kann Abschnitte haben
// (zweite Ebene, Spalte projekt = id des Projekts), ein Abschnitt hat keine eigenen Abschnitte.
// Person und Partner*in dürfen alles (ERLAUBT_). Neue Einträge stehen ganz oben (Projekte für sich, Abschnitte je Projekt).

function projektAus_(t, z) {
  return {
    id: String(zelle_(z, t.sp, "id")),
    projekt: text_(z, t.sp, "projekt").trim(),
    titel: text_(z, t.sp, "titel"),
    notiz: text_(z, t.sp, "notiz"),
    status: PROJEKT_STATUS_.indexOf(text_(z, t.sp, "status").trim()) >= 0 ? text_(z, t.sp, "status").trim() : "idee",
    reihenfolge: zahl_(zelle_(z, t.sp, "reihenfolge")),
    geaendert_am: stempel_(zelle_(z, t.sp, "geaendert_am"))
  };
}

// Alle Projekte und Abschnitte (nicht gelöscht; Abschnitte nur, wenn ihr Projekt noch da ist). Die App sortiert nach reihenfolge.
function projekteListe_() {
  var t = tabelle_("projekte");
  var alle = t.zeilen.filter(function (z) { return aktiv_(t, z); }).map(function (z) { return projektAus_(t, z); });
  var oben = {};
  alle.forEach(function (p) { if (!p.projekt) oben[p.id] = true; });
  return alle.filter(function (p) { return !p.projekt || oben[p.projekt]; });
}

// Kleinste Zahl auf derselben Ebene (Projekte oder Abschnitte desselben Projekts) minus 1: so steht der Eintrag ganz oben
function projektOben_(t, projekt) {
  var min = null;
  t.zeilen.forEach(function (z) {
    if (!aktiv_(t, z) || text_(z, t.sp, "projekt").trim() !== projekt) return;
    var n = zahl_(zelle_(z, t.sp, "reihenfolge"));
    if (min === null || n < min) min = n;
  });
  return min === null ? 0 : min - 1;
}

// Neu (ohne id) oder ändern (mit id und geaendert_am). data = { titel, notiz, status, projekt }.
// projekt: nur beim Anlegen; leer = neues Projekt, sonst die id eines Projekts (dann ein neuer Abschnitt darin).
function projektSpeichern_(data) {
  var titel = pruefeText_(data.titel, PROJEKT_MAX_.titel, "einen Titel", true);
  if (titel.fehler) return { error: "eingabe", message: titel.fehler };
  var notiz = bereinigeLang_(data.notiz, PROJEKT_MAX_.notiz + 1);
  if (notiz.replace(/^'/, "").length > PROJEKT_MAX_.notiz) return { error: "eingabe", message: "Die Notiz ist zu lang (höchstens " + PROJEKT_MAX_.notiz + " Zeichen)." };
  var status = pruefeListe_(data.status, PROJEKT_STATUS_, "einen Status", "idee");
  if (status.fehler) return { error: "eingabe", message: status.fehler };

  var t = tabelle_("projekte");
  var id = String(data.id || "");
  var werte = { titel: titel.wert, notiz: notiz, status: status.wert };
  var i;
  if (!id) {
    var anzahl = t.zeilen.filter(function (z) { return aktiv_(t, z); }).length;
    if (anzahl >= PROJEKT_MAX_ANZAHL_) return { error: "eingabe", message: "Höchstens " + PROJEKT_MAX_ANZAHL_ + " Projekte und Abschnitte." };
    var projekt = String(data.projekt == null ? "" : data.projekt).trim();
    if (projekt) {
      var k = index_(t, projekt);
      // Nur ein Projekt kann Abschnitte haben, kein Abschnitt (keine dritte Ebene)
      if (k < 0 || text_(t.zeilen[k], t.sp, "projekt").trim() !== "") return { error: "fehlt", message: "Dieses Projekt gibt es nicht mehr. Bitte neu laden." };
    }
    werte.projekt = projekt;
    werte.reihenfolge = projektOben_(t, projekt);
    i = neu_(t, werte);
  } else {
    i = index_(t, id);
    if (i < 0) return { error: "fehlt", message: "Diesen Eintrag gibt es nicht mehr. Bitte neu laden." };
    if (veraltet_(t, i, data)) return { error: "geaendert", message: "Wurde inzwischen geändert (zum Beispiel am anderen Gerät). Bitte neu laden." };
    var warFertig = text_(t.zeilen[i], t.sp, "status").trim() === "fertig";
    aendere_(t, i, werte);
    if (!warFertig && werte.status === "fertig") verbundErledigt_([id], []);
  }
  return { projekt: projektAus_(t, t.zeilen[i]) };
}

// Weich löschen. Ein Projekt nimmt seine Abschnitte mit.
function projektLoeschen_(data) {
  var t = tabelle_("projekte");
  var i = index_(t, data.id);
  if (i < 0) return { error: "fehlt", message: "Diesen Eintrag gibt es nicht mehr. Bitte neu laden." };
  if (veraltet_(t, i, data)) return { error: "geaendert", message: "Wurde inzwischen geändert (zum Beispiel am anderen Gerät). Bitte neu laden." };
  var id = String(data.id);
  t.zeilen.forEach(function (z, k) {
    if (aktiv_(t, z) && text_(z, t.sp, "projekt").trim() === id) weg_(t, k);
  });
  weg_(t, i);
  return { ok: true };
}

// Neue Reihenfolge. data.ids = Projekte und Abschnitte in der gewünschten Reihenfolge (die App schickt alle).
// Genannte bekommen 1, 2, 3 …; nicht genannte (zum Beispiel inzwischen neu) kommen dahinter in ihrer alten Folge.
// Ändert geaendert_am nicht, damit ein offenes Formular am anderen Gerät gültig bleibt. Schreibt nur die eine Spalte.
function projektReihenfolge_(data) {
  var ids = Array.isArray(data.ids) ? data.ids.map(String) : null;
  if (!ids || ids.length > PROJEKT_MAX_ANZAHL_) return { error: "eingabe", message: "Ungültige Reihenfolge." };
  var t = tabelle_("projekte");
  var platz = {};
  var hat = function (id) { return Object.prototype.hasOwnProperty.call(platz, id); };
  ids.forEach(function (id, k) { if (!hat(id)) platz[id] = k + 1; });
  var rest = [];
  t.zeilen.forEach(function (z, k) {
    if (aktiv_(t, z) && !hat(String(zelle_(z, t.sp, "id")))) rest.push(k);
  });
  rest.sort(function (a, b) { return zahl_(zelle_(t.zeilen[a], t.sp, "reihenfolge")) - zahl_(zelle_(t.zeilen[b], t.sp, "reihenfolge")); });
  var weiter = ids.length;
  rest.forEach(function (k) { t.zeilen[k][t.sp.reihenfolge] = ++weiter; });
  t.zeilen.forEach(function (z) {
    var id = String(zelle_(z, t.sp, "id"));
    if (aktiv_(t, z) && hat(id)) z[t.sp.reihenfolge] = platz[id];
  });
  if (t.zeilen.length) {
    t.sheet.getRange(2, t.sp.reihenfolge + 1, t.zeilen.length, 1).setValues(t.zeilen.map(function (z) { return [z[t.sp.reihenfolge]]; }));
  }
  return { projekte: projekteListe_() };
}

// --- 12. BINGO (Etappe 17) ---
// Ein Jahres-Vorsatz-Bingo mit 5 x 5 Feldern je Jahr. Ein Feld hat Text, ein kleines Bild und einen Haken,
// und kann mit einem Projekt verknüpft sein. Die Bilder stehen klein direkt im Sheet, damit ein ganzes Jahr
// mit einer Anfrage kommt (Wunsch der Person: Bilder sofort da). Person und Partner*in dürfen alles (ERLAUBT_).

function bingoAus_(t, z) {
  return {
    id: String(zelle_(z, t.sp, "id")),
    jahr: zahl_(zelle_(z, t.sp, "jahr")),
    feld: zahl_(zelle_(z, t.sp, "feld")),
    text: text_(z, t.sp, "text"),
    bild: String(zelle_(z, t.sp, "bild")).indexOf("data:image/jpeg;base64,") === 0 ? String(zelle_(z, t.sp, "bild")) : "",
    projekt: text_(z, t.sp, "projekt").trim(),
    erledigt: istWahr_(zelle_(z, t.sp, "erledigt")),
    bucket: t.sp.bucket == null ? "" : text_(z, t.sp, "bucket").trim(),
    geaendert_am: stempel_(zelle_(z, t.sp, "geaendert_am"))
  };
}

function diesesJahr_() {
  return Number(Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy"));
}

// Jahr prüfen: leer = dieses Jahr. Liefert die Zahl oder null.
function bingoJahr_(roh) {
  if (roh == null || String(roh).trim() === "") return diesesJahr_();
  var n = Number(roh);
  return Math.floor(n) === n && n >= 2000 && n <= 2100 ? n : null;
}

// Die aktive Zeile für Jahr und Feld, oder -1
function bingoPlatz_(t, jahr, feld) {
  for (var i = 0; i < t.zeilen.length; i++) {
    var z = t.zeilen[i];
    if (aktiv_(t, z) && zahl_(zelle_(z, t.sp, "jahr")) === jahr && zahl_(zelle_(z, t.sp, "feld")) === feld) return i;
  }
  return -1;
}

// Ein Jahr lesen. data.jahr leer = dieses Jahr. Dazu alle Jahre mit Feldern (und dieses Jahr)
// und die Projekte (ohne Abschnitte) mit Titel und Status für die Auswahl im Formular.
function bingo_(data) {
  var jahr = bingoJahr_(data.jahr);
  if (jahr === null) return { error: "eingabe", message: "Ungültiges Jahr." };
  var t = tabelle_("bingo");
  var jahre = {};
  jahre[diesesJahr_()] = true;
  var felder = [];
  t.zeilen.forEach(function (z) {
    if (!aktiv_(t, z)) return;
    var f = bingoAus_(t, z);
    jahre[f.jahr] = true;
    if (f.jahr === jahr && f.feld >= 0 && f.feld < BINGO_FELDER_) felder.push(f);
  });
  // Ziele der Bucket List für die Auswahl im Formular (ab 1.13.56)
  var ziele = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("bucketlist")
    ? bucketZiele_().map(function (z) { return { id: z.id, titel: z.titel, liste: z.liste, erreicht: z.erledigt_am !== "" }; })
    : [];
  return {
    jahr: jahr,
    jahre: Object.keys(jahre).map(Number).sort(function (a, b) { return a - b; }),
    felder: felder,
    projekte: projekteAuswahl_(),
    ziele: ziele
  };
}

// Neu (ohne id: data.jahr und data.feld) oder ändern (mit id und geaendert_am).
// data = { text, projekt, bild }. bild fehlt = bleibt, "" = weg, sonst ein JPEG als data:-Text.
function bingoSpeichern_(data) {
  var text = pruefeText_(data.text, BINGO_MAX_TEXT_, "ein Ziel", true);
  if (text.fehler) return { error: "eingabe", message: text.fehler };
  var projekt = String(data.projekt == null ? "" : data.projekt).trim();
  if (projekt) {
    var tp = tabelle_("projekte");
    var k = index_(tp, projekt);
    if (k < 0 || text_(tp.zeilen[k], tp.sp, "projekt").trim() !== "") return { error: "fehlt", message: "Dieses Projekt gibt es nicht mehr. Bitte neu laden." };
  }
  var werte = { text: text.wert, projekt: projekt };
  // bucket (ab 1.13.56): fehlt es in der Anfrage, bleibt es
  var bucketErreicht = false;
  if ("bucket" in data) {
    var bucket = String(data.bucket == null ? "" : data.bucket).trim();
    if (bucket) {
      var tb = tabelle_("bucketlist");
      var kb = index_(tb, bucket);
      if (kb < 0) return { error: "fehlt", message: "Dieses Ziel der Bucket List gibt es nicht mehr. Bitte neu laden." };
      bucketErreicht = datum_(zelle_(tb.zeilen[kb], tb.sp, "erledigt_am")) !== "";
    }
    werte.bucket = bucket;
  }
  if (data.bild != null) {
    var bild = String(data.bild);
    if (bild && !/^data:image\/jpeg;base64,[A-Za-z0-9+\/]+=*$/.test(bild)) return { error: "eingabe", message: "Das Bild ist ungültig." };
    if (bild.length > BINGO_MAX_BILD_) return { error: "eingabe", message: "Das Bild ist zu groß. Bitte ein anderes wählen." };
    werte.bild = bild;
  }

  var t = tabelle_("bingo");
  var id = String(data.id || "");
  var i;
  if (!id) {
    var jahr = bingoJahr_(data.jahr);
    var feld = Number(data.feld);
    if (jahr === null || Math.floor(feld) !== feld || feld < 0 || feld >= BINGO_FELDER_) return { error: "eingabe", message: "Ungültiges Feld." };
    if (bingoPlatz_(t, jahr, feld) >= 0) return { error: "geaendert", message: "Dieses Feld ist inzwischen belegt (zum Beispiel am anderen Gerät). Bitte neu laden." };
    var jahre = {};
    t.zeilen.forEach(function (z) { if (aktiv_(t, z)) jahre[zahl_(zelle_(z, t.sp, "jahr"))] = true; });
    if (!jahre[jahr] && Object.keys(jahre).length >= BINGO_MAX_JAHRE_) return { error: "eingabe", message: "Höchstens " + BINGO_MAX_JAHRE_ + " Jahre." };
    werte.jahr = jahr;
    werte.feld = feld;
    // Ist das verknüpfte Projekt schon fertig, hat das neue Feld gleich den Haken
    werte.erledigt = (projekt ? text_(tp.zeilen[k], tp.sp, "status").trim() === "fertig" : false) || bucketErreicht;
    i = neu_(t, werte);
  } else {
    i = index_(t, id);
    if (i < 0) return { error: "fehlt", message: "Dieses Feld gibt es nicht mehr. Bitte neu laden." };
    if (veraltet_(t, i, data)) return { error: "geaendert", message: "Wurde inzwischen geändert (zum Beispiel am anderen Gerät). Bitte neu laden." };
    aendere_(t, i, werte);
  }
  return { feld: bingoAus_(t, t.zeilen[i]) };
}

// Verbund (ab 1.13.56, Wunsch der Person, 25.12.2026): Projekt, Ziel der Bucket List und Bingo-Karte können zusammengehören.
// Wird einer davon erledigt (Projekt „fertig“, Ziel erreicht, Karte abgehakt), werden die anderen mit erledigt.
// Bingo: nur Karten des laufenden Jahres; eine alte, nicht geschaffte Karte bleibt offen (Wunsch der Person, 25.12.2026).
// Haken abnehmen oder ein Projekt zurücksetzen wirkt nur dort, wo es passiert. Fehlt ein Blatt, wird es übersprungen.
function verbundErledigt_(projektIds, bucketIds) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var P = {}, B = {};
  projektIds.forEach(function (id) { if (id) P[id] = true; });
  bucketIds.forEach(function (id) { if (id) B[id] = true; });
  var tb = ss.getSheetByName("bucketlist") ? tabelle_("bucketlist") : null;
  var tg = ss.getSheetByName("bingo") ? tabelle_("bingo") : null;
  var jahr = diesesJahr_();
  // Zweimal durchgehen, dann sind auch Ketten wie Karte → Ziel → Projekt → andere Karte erfasst
  for (var runde = 0; runde < 2; runde++) {
    if (tb && tb.sp.projekt != null) tb.zeilen.forEach(function (z) {
      if (!aktiv_(tb, z)) return;
      var id = String(zelle_(z, tb.sp, "id")), p = text_(z, tb.sp, "projekt").trim();
      if (B[id] && p) P[p] = true;
      if (p && P[p]) B[id] = true;
    });
    if (tg) tg.zeilen.forEach(function (z) {
      if (!aktiv_(tg, z) || zahl_(zelle_(z, tg.sp, "jahr")) !== jahr) return;
      var p = text_(z, tg.sp, "projekt").trim(), b = tg.sp.bucket == null ? "" : text_(z, tg.sp, "bucket").trim();
      if ((p && P[p]) || (b && B[b])) {
        if (p) P[p] = true;
        if (b) B[b] = true;
      }
    });
  }
  var tp = tabelle_("projekte");
  tp.zeilen.forEach(function (z, i) {
    if (aktiv_(tp, z) && P[String(zelle_(z, tp.sp, "id"))] && text_(z, tp.sp, "status").trim() !== "fertig") aendere_(tp, i, { status: "fertig" });
  });
  if (tb) tb.zeilen.forEach(function (z, i) {
    var id = String(zelle_(z, tb.sp, "id"));
    if (aktiv_(tb, z) && B[id] && datum_(zelle_(z, tb.sp, "erledigt_am")) === "") {
      aendere_(tb, i, { erledigt_am: heute_(), reihenfolge: bucketOben_(tb, true, id, text_(z, tb.sp, "liste")) });
    }
  });
  if (tg) tg.zeilen.forEach(function (z, i) {
    if (!aktiv_(tg, z) || zahl_(zelle_(z, tg.sp, "jahr")) !== jahr || istWahr_(zelle_(z, tg.sp, "erledigt"))) return;
    var p = text_(z, tg.sp, "projekt").trim(), b = tg.sp.bucket == null ? "" : text_(z, tg.sp, "bucket").trim();
    if ((p && P[p]) || (b && B[b])) {
      z[tg.sp.erledigt] = true;
      tg.sheet.getRange(i + 2, tg.sp.erledigt + 1).setValue(true);
    }
  });
}

// Gibt es dieses Projekt (kein Abschnitt, nicht gelöscht)?
function istProjekt_(id) {
  var tp = tabelle_("projekte");
  var k = index_(tp, id);
  return k >= 0 && text_(tp.zeilen[k], tp.sp, "projekt").trim() === "";
}

// Projekte (ohne Abschnitte) mit Titel und Status für die Auswahl in Formularen (Bingo, Bucket List)
function projekteAuswahl_() {
  return projekteListe_().filter(function (p) { return !p.projekt; })
    .map(function (p) { return { id: p.id, titel: p.titel, status: p.status, reihenfolge: p.reihenfolge }; });
}

// Haken setzen oder abnehmen, auch bei verknüpften Feldern. data = { id, erledigt (true oder false) }. Ohne Schutz vor Überschreiben:
// doppelt senden schadet nicht, und ein offenes Formular am anderen Gerät bleibt gültig (geaendert_am bleibt).
function bingoHaken_(data) {
  var t = tabelle_("bingo");
  var i = index_(t, data.id);
  if (i < 0) return { error: "fehlt", message: "Dieses Feld gibt es nicht mehr. Bitte neu laden." };
  var vorher = istWahr_(zelle_(t.zeilen[i], t.sp, "erledigt"));
  t.zeilen[i][t.sp.erledigt] = data.erledigt === true;
  t.sheet.getRange(i + 2, t.sp.erledigt + 1).setValue(data.erledigt === true);
  var feld = bingoAus_(t, t.zeilen[i]);
  // Gerade abgehakt (Karte des laufenden Jahres): Projekt und Ziel der Bucket List im Verbund mit erledigen
  if (!vorher && feld.erledigt && feld.jahr === diesesJahr_() && (feld.projekt || feld.bucket)) verbundErledigt_([feld.projekt], [feld.bucket]);
  return { feld: feld };
}

// Weich löschen: das Feld ist danach wieder leer
function bingoLoeschen_(data) {
  var t = tabelle_("bingo");
  var i = index_(t, data.id);
  if (i < 0) return { error: "fehlt", message: "Dieses Feld gibt es nicht mehr. Bitte neu laden." };
  if (veraltet_(t, i, data)) return { error: "geaendert", message: "Wurde inzwischen geändert (zum Beispiel am anderen Gerät). Bitte neu laden." };
  weg_(t, i);
  return { ok: true };
}
