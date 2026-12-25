// =====================================================
// TRACKING – Apps Script
// Passwort steht NICHT hier, sondern in den Skripteigenschaften (APP_PIN)
// =====================================================

var BLATT_ = "Tabellenblatt1";
var KOPFZEILE_ = 4;          // In dieser Zeile stehen die Spaltennamen
var MAX_FELDER_ = 60;        // Höchstzahl Felder pro Eintrag
var MAX_TEXT_ = 100;         // Höchstlänge eines Textwerts
var BLATT_EINST_ = "Einstellungen";  // Felder des Formulars (siehe docs/STAND.md 7.2, Etappe 2)
var EINST_KOPF_ = ["feld", "gruppe", "art", "vorgabe", "optionen", "schritt", "farben", "ab", "bis", "rolle"];
var MAX_ZEILEN_EINST_ = 150; // Höchstzahl Zeilen im Blatt "Einstellungen" (mehr als MAX_FELDER_, weil alte und neue Felder darin stehen)
var ARTEN_ = ["haken", "zahl", "auswahl"];

// --- 1. HILFSFUNKTIONEN FÜR ANTWORTEN & PASSWORT ---

function jsonOut_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

// Prüft das Passwort und sperrt nach 5 Fehlversuchen für 15 Minuten
function pruefePin_(pin) {
  var cache = CacheService.getScriptCache();
  var fehler = Number(cache.get('pin_fehler') || 0);
  if (fehler >= 5) return 'gesperrt';

  var soll = PropertiesService.getScriptProperties().getProperty('APP_PIN');
  if (!soll || String(pin) !== soll) {
    cache.put('pin_fehler', String(fehler + 1), 900);
    return 'falsch';
  }
  cache.remove('pin_fehler');
  return 'ok';
}

// Macht aus Freitext einen sicheren Zellinhalt:
// Zeilenumbrüche weg, Länge begrenzt, keine Formeln (=, +, -, @ am Anfang)
function bereinigeText_(text, maxLaenge) {
  var t = String(text == null ? "" : text).replace(/[\r\n\t]+/g, " ").trim();
  if (t.length > maxLaenge) t = t.substring(0, maxLaenge);
  if (/^[=+\-@]/.test(t)) t = "'" + t;
  return t;
}

// --- 2. EINSTIEGSPUNKTE ---

// Direkter Aufruf der URL liefert keine Daten
function doGet() {
  return jsonOut_({ status: "Tracking API" });
}

// Alle Anfragen laufen über POST und brauchen das Passwort
function doPost(e) {
  var data;
  try {
    data = JSON.parse(e.postData.contents);
  } catch (err) {
    return jsonOut_({ error: "anfrage", message: "Ungültige Anfrage" });
  }

  // Widget-App (Etappe 18): nur mit WIDGET_SCHLUESSEL, nicht mit dem Passwort.
  // Antwortet nur, ob heute und gestern eingetragen ist. Liest keine Werte, schreibt nichts.
  if (data && data.action === "widget") return jsonOut_(widgetAntwort_(data));

  var status = pruefePin_(data.pin);
  if (status === 'gesperrt') {
    return jsonOut_({ error: "gesperrt", message: "Zu viele Fehlversuche. Bitte in 15 Minuten erneut versuchen." });
  }
  if (status !== 'ok') {
    return jsonOut_({ error: "pin", message: "Passwort falsch" });
  }

  try {
    if (data.action === "ping") return jsonOut_({ ok: true });
    if (data.action === "einstellungen") return jsonOut_(einstellungenLesen_());
    if (data.action === "tabelle") return jsonOut_(tabelleLesen_(data.jahr));

    if (data.action === "eintragen" || data.action === "nachtragen") {
      // Sperre: Es kann immer nur ein Eintrag gleichzeitig laufen
      var lock = LockService.getScriptLock();
      if (!lock.tryLock(20000)) {
        return jsonOut_({ error: "ausgelastet", message: "Script ausgelastet. Bitte gleich nochmal versuchen." });
      }
      try {
        return jsonOut_(data.action === "nachtragen" ? nachtragen_(data) : eintragSpeichern_(data));
      } finally {
        lock.releaseLock();
      }
    }

    return jsonOut_({ error: "aktion", message: "Unbekannte Aktion" });
  } catch (err) {
    return jsonOut_({ error: "server", message: String(err) });
  }
}

// --- 3. EINTRAG SPEICHERN ---

function eintragSpeichern_(data) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(BLATT_);
  if (!sheet) return { error: "blatt", message: "Blatt '" + BLATT_ + "' nicht gefunden" };

  // Datum mit 12:00 Uhr (Fix gegen Zeitzonen-Fehler)
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(data.datum || ""));
  if (!m) return { error: "eingabe", message: "Ungültiges Datum" };
  var datum = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12, 0, 0);
  if (datum.getMonth() !== Number(m[2]) - 1) return { error: "eingabe", message: "Ungültiges Datum" };

  var werte = data.values;
  if (!werte || typeof werte !== "object" || Array.isArray(werte)) {
    return { error: "eingabe", message: "Keine Werte übergeben" };
  }
  var namen = Object.keys(werte);
  if (namen.length === 0 || namen.length > MAX_FELDER_) {
    return { error: "eingabe", message: "Ungültige Anzahl Felder" };
  }

  // "Landkarte": Spaltennamen in der Kopfzeile suchen
  var lastCol = sheet.getLastColumn();
  var kopf = sheet.getRange(KOPFZEILE_, 1, 1, lastCol).getValues()[0].map(function (h) { return String(h).trim(); });
  var datumSpalte = kopf.indexOf("Datum");
  if (datumSpalte === -1) return { error: "blatt", message: "Spalte 'Datum' nicht gefunden" };

  // Unbekannte Felder melden statt still zu verwerfen
  var unbekannt = namen.filter(function (n) { return kopf.indexOf(String(n).trim()) === -1; });
  if (unbekannt.length) {
    return { error: "eingabe", message: "Unbekannte Felder: " + unbekannt.join(", ") };
  }

  // Gibt es den Tag schon, wird seine Zeile ersetzt (Wunsch der Person, 25.12.2026), sonst kommt eine neue Zeile dazu.
  // Nur die Zellen der übergebenen Felder schreiben (wie bisher),
  // damit Formeln in anderen Spalten unberührt bleiben
  var vorhanden = zeileMitDatum_(sheet, datumSpalte + 1, data.datum);
  var zielZeile = vorhanden || Math.max(sheet.getLastRow() + 1, KOPFZEILE_ + 1);
  sheet.getRange(zielZeile, datumSpalte + 1).setValue(datum);
  namen.forEach(function (n) {
    var v = werte[n];
    var zahl = (typeof v === "number" || (typeof v === "string" && /^-?\d+(\.\d+)?$/.test(v.trim()))) ? Number(v) : NaN;
    sheet.getRange(zielZeile, kopf.indexOf(String(n).trim()) + 1).setValue(isFinite(zahl) ? zahl : bereinigeText_(v, MAX_TEXT_));
  });
  SpreadsheetApp.flush();

  return { ok: true, datum: data.datum, ersetzt: vorhanden > 0 };
}

// Setzt an einem vorhandenen Tag nur ein Feld mit der Rolle "nachtragen" von 1 (offen) auf 2 (erledigt).
// Alle anderen Werte des Tages bleiben unberührt.
function nachtragen_(data) {
  var iso = String(data.datum || "");
  var name = String(data.feld || "").trim();
  var einst = einstellungenLesen_();
  if (einst.error) return einst;
  var erlaubt = einst.felder.some(function (f) { return f.feld === name && f.rolle === "nachtragen" && feldGilt_(f, iso); });
  if (!erlaubt) return { error: "eingabe", message: "Dieses Feld lässt sich nicht nachtragen" };

  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(BLATT_);
  var kopf = sheet.getRange(KOPFZEILE_, 1, 1, sheet.getLastColumn()).getValues()[0].map(function (h) { return String(h).trim(); });
  var datumSpalte = kopf.indexOf("Datum");
  if (datumSpalte === -1) return { error: "blatt", message: "Spalte 'Datum' nicht gefunden" };
  var zeile = zeileMitDatum_(sheet, datumSpalte + 1, iso);
  if (!zeile) return { error: "eingabe", message: "Für diesen Tag gibt es keinen Eintrag" };
  var zelle = sheet.getRange(zeile, kopf.indexOf(name) + 1);
  if (Number(zelle.getValue()) !== 1) return { error: "geaendert", message: "Der Tag ist nicht mehr offen. Bitte neu laden." };
  zelle.setValue(2);
  SpreadsheetApp.flush();
  return { ok: true, datum: iso };
}

// Zeile mit diesem Datum (JJJJ-MM-TT), 0 wenn es keine gibt. Steht der Tag mehrfach da, die letzte.
function zeileMitDatum_(sheet, spalte, iso) {
  var lastRow = sheet.getLastRow();
  if (lastRow <= KOPFZEILE_) return 0;
  var zone = Session.getScriptTimeZone();
  var werte = sheet.getRange(KOPFZEILE_ + 1, spalte, lastRow - KOPFZEILE_, 1).getValues();
  for (var i = werte.length - 1; i >= 0; i--) {
    var d = werte[i][0];
    if (d instanceof Date && Utilities.formatDate(d, zone, "yyyy-MM-dd") === iso) return KOPFZEILE_ + 1 + i;
  }
  return 0;
}

// --- 4. EINSTELLUNGEN (Felder des Formulars) ---

// Einmal im Editor ausführen: legt das Blatt "Einstellungen" an und trägt jede Spalte
// aus der Kopfzeile von Tabellenblatt1 als Feld ein (Art "zahl"). Ein vorhandenes Blatt bleibt unverändert.
function einrichten() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (ss.getSheetByName(BLATT_EINST_)) {
    Logger.log("Blatt '" + BLATT_EINST_ + "' gibt es schon. Nichts geändert.");
    return;
  }
  var daten = ss.getSheetByName(BLATT_);
  if (!daten) throw new Error("Blatt '" + BLATT_ + "' nicht gefunden");
  var kopf = daten.getRange(KOPFZEILE_, 1, 1, daten.getLastColumn()).getValues()[0]
    .map(function (h) { return String(h).trim(); })
    .filter(function (h) { return h && h !== "Datum"; });

  var blatt = ss.insertSheet(BLATT_EINST_);
  var zeilen = [EINST_KOPF_].concat(kopf.map(function (h) { return [h, "", "zahl", "", "", "", "", "", "", ""]; }));
  blatt.getRange(1, 1, zeilen.length, EINST_KOPF_.length).setNumberFormat("@").setValues(zeilen);
  blatt.setFrozenRows(1);
  Logger.log("Blatt '" + BLATT_EINST_ + "' angelegt mit " + kopf.length + " Feldern.");
}

// Liefert die Felder in der Reihenfolge des Blatts. Felder, die nicht in der Kopfzeile stehen, kommen als Hinweis zurück.
function einstellungenLesen_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var blatt = ss.getSheetByName(BLATT_EINST_);
  if (!blatt) return { error: "blatt", message: "Blatt '" + BLATT_EINST_ + "' fehlt. Bitte im Editor einmal 'einrichten' ausführen." };
  var daten = ss.getSheetByName(BLATT_);
  if (!daten) return { error: "blatt", message: "Blatt '" + BLATT_ + "' nicht gefunden" };

  var kopf = daten.getRange(KOPFZEILE_, 1, 1, daten.getLastColumn()).getValues()[0].map(function (h) { return String(h).trim(); });
  var werte = blatt.getDataRange().getDisplayValues();
  var spalten = werte[0].map(function (h) { return String(h).trim().toLowerCase(); });
  var sp = {};
  EINST_KOPF_.forEach(function (n) { sp[n] = spalten.indexOf(n); });
  if (sp.feld === -1) return { error: "blatt", message: "Im Blatt '" + BLATT_EINST_ + "' fehlt die Spalte 'feld' in Zeile 1." };
  var zelle = function (z, n) { return sp[n] === -1 ? "" : String(z[sp[n]]).trim(); };

  var felder = [];
  var fehlend = [];
  werte.slice(1).forEach(function (z) {
    var feld = zelle(z, "feld");
    if (!feld || felder.length >= MAX_ZEILEN_EINST_) return;
    if (kopf.indexOf(feld) === -1) { fehlend.push(feld); return; }
    var art = zelle(z, "art").toLowerCase();
    if (ARTEN_.indexOf(art) === -1) art = "zahl";
    var optionen = zelle(z, "optionen").split(";").map(function (o) {
      var t = o.trim().replace(/^'/, "");  // Hochkomma vor "-1=…" (damit Sheets keine Formel draus macht)
      var gleich = t.indexOf("=");
      return gleich === -1 ? { wert: t, text: t } : { wert: t.slice(0, gleich).trim(), text: t.slice(gleich + 1).trim() };
    }).filter(function (o) { return o.wert !== ""; });
    var schritt = Number(zelle(z, "schritt").replace(",", "."));
    felder.push({
      feld: feld,
      gruppe: zelle(z, "gruppe"),
      art: art,
      vorgabe: zelle(z, "vorgabe"),
      optionen: art === "auswahl" ? optionen : [],
      schritt: isFinite(schritt) && schritt > 0 ? schritt : null,
      farben: zelle(z, "farben").replace(/^'/, ""),
      ab: tagText_(zelle(z, "ab")),
      bis: tagText_(zelle(z, "bis")),
      rolle: zelle(z, "rolle").toLowerCase()  // "zyklus" oder "phase" (Fazit), "nachtragen" (1 = offen, 2 = erledigt), sonst leer
    });
  });
  return { felder: felder, fehlend: fehlend };
}

// "01.01.2027" oder "2027-01-01" → "2027-01-01", sonst leer (gilt dann ohne Grenze)
function tagText_(text) {
  var m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(text);
  if (m) return m[3] + "-" + ("0" + m[2]).slice(-2) + "-" + ("0" + m[1]).slice(-2);
  return /^\d{4}-\d{2}-\d{2}$/.test(text) ? text : "";
}

// Gilt das Feld an diesem Tag? (Spalten "ab" und "bis", beide Tage zählen mit)
function feldGilt_(f, iso) {
  return (!f.ab || iso >= f.ab) && (!f.bis || iso <= f.bis);
}

// --- 5. TABELLE (Übersicht eines Jahres) ---

// Liefert alle Einträge eines Jahres für die Felder aus "Einstellungen", dazu alle Jahre mit Einträgen.
// Werte: Zahl, Text oder null (leer). WAHR/FALSCH wird 1/0.
function tabelleLesen_(jahrWunsch) {
  var einst = einstellungenLesen_();
  if (einst.error) return einst;
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(BLATT_);
  var lastCol = sheet.getLastColumn();
  var lastRow = sheet.getLastRow();
  var kopf = sheet.getRange(KOPFZEILE_, 1, 1, lastCol).getValues()[0].map(function (h) { return String(h).trim(); });
  var datumSpalte = kopf.indexOf("Datum");
  if (datumSpalte === -1) return { error: "blatt", message: "Spalte 'Datum' nicht gefunden" };

  var daten = lastRow > KOPFZEILE_ ? sheet.getRange(KOPFZEILE_ + 1, 1, lastRow - KOPFZEILE_, lastCol).getValues() : [];
  var jahre = {};
  var gesucht = Number(jahrWunsch) || new Date().getFullYear();
  // Nur Felder, die in diesem Jahr gelten. So behält jedes Jahr seine eigene Wertung.
  var felder = einst.felder.filter(function (f) { return (!f.ab || f.ab <= gesucht + "-12-31") && (!f.bis || f.bis >= gesucht + "-01-01"); });
  var spalten = felder.map(function (f) { return kopf.indexOf(f.feld); });
  var zeilen = [];
  daten.forEach(function (z) {
    var d = z[datumSpalte];
    if (!(d instanceof Date)) return;
    var j = d.getFullYear();
    jahre[j] = true;
    if (j !== gesucht) return;
    var iso = Utilities.formatDate(d, Session.getScriptTimeZone(), "yyyy-MM-dd");
    zeilen.push({
      datum: iso,
      werte: spalten.map(function (i, nr) {
        var v = z[i];
        if (!feldGilt_(felder[nr], iso)) return null;
        if (v === "" || v === null) return null;
        if (v === true) return 1;
        if (v === false) return 0;
        return typeof v === "number" ? v : String(v).substring(0, MAX_TEXT_);
      })
    });
  });
  zeilen.sort(function (a, b) { return a.datum < b.datum ? -1 : a.datum > b.datum ? 1 : 0; });
  return {
    jahr: gesucht,
    jahre: Object.keys(jahre).map(Number).sort(function (a, b) { return b - a; }),
    felder: felder,
    zeilen: zeilen
  };
}

// --- 6. WIDGET (Etappe 18, siehe docs/PLAN-ETAPPE-18.md) ---

// Einmal im Editor ausführen: erzeugt einen neuen, zufälligen WIDGET_SCHLUESSEL und zeigt ihn im Protokoll.
// Ein alter Schlüssel gilt danach nicht mehr. Den Schlüssel nur in die Widget-App eintragen, nie ins Repo.
function widgetSchluesselErzeugen() {
  var schluessel = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, "");
  PropertiesService.getScriptProperties().setProperty("WIDGET_SCHLUESSEL", schluessel);
  Logger.log("Neuer WIDGET_SCHLUESSEL (in die Widget-App kopieren): " + schluessel);
}

// Prüft den Widget-Schlüssel. Bewusst ohne Sperre nach Fehlversuchen: 64 zufällige Zeichen sind nicht zu erraten,
// und eine Sperre ließe Fremde das Widget blockieren. Ein falscher Schlüssel zählt nie als Fehlversuch beim Passwort.
function pruefeWidgetSchluessel_(schluessel) {
  var soll = PropertiesService.getScriptProperties().getProperty("WIDGET_SCHLUESSEL");
  if (!soll) return "fehlt";
  return String(schluessel || "") === soll ? "ok" : "falsch";
}

// Antwort für die Widget-App: { ok, datum, heute, gestern }. "Eingetragen" = es gibt eine Zeile mit diesem Datum.
// Liest nur die Spalte "Datum" der letzten 14 Zeilen, nie die Werte.
function widgetAntwort_(data) {
  var status = pruefeWidgetSchluessel_(data.schluessel);
  if (status !== "ok") {
    console.warn("Widget abgelehnt: " + (status === "fehlt" ? "Schlüssel fehlt" : "Schlüssel falsch"));
    return { error: "schluessel", message: status === "fehlt" ? "WIDGET_SCHLUESSEL fehlt" : "Schlüssel falsch" };
  }
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(BLATT_);
    if (!sheet) return { error: "blatt", message: "Blatt '" + BLATT_ + "' nicht gefunden" };
    var kopf = sheet.getRange(KOPFZEILE_, 1, 1, sheet.getLastColumn()).getValues()[0].map(function (h) { return String(h).trim(); });
    var datumSpalte = kopf.indexOf("Datum");
    if (datumSpalte === -1) return { error: "blatt", message: "Spalte 'Datum' nicht gefunden" };

    var zone = Session.getScriptTimeZone();
    var heute = Utilities.formatDate(new Date(), zone, "yyyy-MM-dd");
    var t = heute.split("-").map(Number);
    // Gestern über das Datum rechnen (12:00 Uhr), nicht über 24 Stunden: sonst stimmt es bei der Zeitumstellung nicht.
    var gestern = Utilities.formatDate(new Date(t[0], t[1] - 1, t[2] - 1, 12, 0, 0), zone, "yyyy-MM-dd");

    var lastRow = sheet.getLastRow();
    var ab = Math.max(KOPFZEILE_ + 1, lastRow - 13);
    var tage = {};
    if (lastRow >= ab) {
      sheet.getRange(ab, datumSpalte + 1, lastRow - ab + 1, 1).getValues().forEach(function (z) {
        if (z[0] instanceof Date) tage[Utilities.formatDate(z[0], zone, "yyyy-MM-dd")] = true;
      });
    }
    return { ok: true, datum: heute, heute: tage[heute] === true, gestern: tage[gestern] === true };
  } catch (err) {
    return { error: "server", message: "Fehler beim Lesen" };
  }
}
