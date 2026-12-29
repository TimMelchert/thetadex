// =====================================================
// AMRUM – Apps Script (Etappe 22, Schritt 22.2)
// An das Sheet „Amrum“ gebunden. Passwörter stehen NICHT hier, sondern in den Skripteigenschaften:
// APP_PIN (Thetadex, darf alles), AUFNAHME_PIN (Android-App „Amrum Spuren“, darf nur Spaziergänge hochladen, nichts lesen)
// und FAMILIE_PIN (Familien-Link: alle Spaziergänge sehen und eigene laden, nicht löschen, keine GPX-Dateien von außerhalb der Insel).
// Je Spaziergang eine Zeile mit der verkleinerten Spur, die ganze GPX-Datei liegt im privaten Drive-Ordner „Thetadex Amrum“.
// Festlegungen: docs/STAND.md, Abschnitt 4 „Urlaube“
// =====================================================

var BLATT_ = "spaziergaenge";
var KOPF_ = ["id", "start", "ende", "spur", "datei", "erstellt_am", "geloescht", "name"];
var MAX_NAME_ = 40;
var INSEL_ = { nord: 54.75, sued: 54.58, west: 8.2, ost: 8.5 };   // etwas größer als die Karte
var ORDNER_NAME_ = "Thetadex Amrum";
var MAX_ZEILEN_ = 5000;
var MAX_GPX_ = 10000000;                                  // Zeichen
var ID_MUSTER_ = /^g[0-9a-f-]{36}$/;
var SPUR_MUSTER_ = /^s1:[A-Za-z0-9_.-]{4,49000}$/;         // eine Zelle fasst höchstens 50.000 Zeichen

// --- 1. EINRICHTEN (im Editor ausführen, auch nach einem Update) ---

// Legt Blatt und Drive-Ordner an und ergänzt fehlende Spalten am Ende. Vorhandene Daten bleiben unverändert.
function einrichten() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(BLATT_) || ss.insertSheet(BLATT_);
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, KOPF_.length).setValues([KOPF_]).setFontWeight("bold");
    sheet.setFrozenRows(1);
    Logger.log("Blatt '" + BLATT_ + "' angelegt.");
  } else {
    var sp = spalten_(sheet);
    var fehlen = KOPF_.filter(function (k) { return sp[k] == null; });
    if (fehlen.length) sheet.getRange(1, sheet.getLastColumn() + 1, 1, fehlen.length).setValues([fehlen]).setFontWeight("bold");
    Logger.log("Blatt '" + BLATT_ + "' ist vollständig.");
  }
  Logger.log("Drive-Ordner: " + ordner_().getName());
  var props = PropertiesService.getScriptProperties();
  var app = props.getProperty("APP_PIN"), aufnahme = props.getProperty("AUFNAHME_PIN");
  if (!app) Logger.log("ACHTUNG: Skripteigenschaft APP_PIN fehlt.");
  if (!aufnahme) Logger.log("Hinweis: Ohne die Skripteigenschaft AUFNAHME_PIN lädt die Android-App nichts hoch.");
  else if (aufnahme === app) Logger.log("ACHTUNG: AUFNAHME_PIN muss anders sein als APP_PIN.");
  else if (aufnahme.length < 10) Logger.log("ACHTUNG: AUFNAHME_PIN ist kurz. Besser mindestens 10 Zeichen.");
  var familie = props.getProperty("FAMILIE_PIN");
  if (!familie) Logger.log("Hinweis: Ohne die Skripteigenschaft FAMILIE_PIN ist der Familien-Link zu.");
  else if (familie === app || familie === aufnahme) Logger.log("ACHTUNG: FAMILIE_PIN muss anders sein als APP_PIN und AUFNAHME_PIN.");
  else if (familie.length < 12) Logger.log("ACHTUNG: FAMILIE_PIN ist zu kurz und gilt darum nicht. Mindestens 12 Zeichen.");
  Logger.log("Fertig.");
}

// Der Ordner für die GPX-Dateien. Beim ersten Mal den eigenen Ordner mit diesem Namen nehmen, sonst neu anlegen.
function ordner_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty("GPX_ORDNER");
  if (id) {
    try {
      var o = DriveApp.getFolderById(id);
      if (!o.isTrashed()) return o;
    } catch (e) { /* gibt es nicht mehr */ }
  }
  var eigene = DriveApp.searchFolders("title = '" + ORDNER_NAME_ + "' and 'me' in owners and trashed = false");
  var neu = eigene.hasNext() ? eigene.next() : DriveApp.createFolder(ORDNER_NAME_);
  props.setProperty("GPX_ORDNER", neu.getId());
  return neu;
}

// --- 2. HILFSFUNKTIONEN ---

function jsonOut_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

// Prüft das Passwort und sperrt nach 5 Fehlversuchen für 15 Minuten. Liefert 'person', 'aufnahme', 'familie', 'falsch' oder 'gesperrt'.
function pruefePin_(pin) {
  var cache = CacheService.getScriptCache();
  var fehler = Number(cache.get('pin_fehler') || 0);
  if (fehler >= 5) return 'gesperrt';

  var props = PropertiesService.getScriptProperties();
  var ist = String(pin == null ? "" : pin);
  var app = props.getProperty('APP_PIN');
  if (app && ist === app) {
    cache.remove('pin_fehler');
    return 'person';
  }
  // Setzt die Fehlversuche nicht zurück: Sonst könnte man damit APP_PIN unbegrenzt durchprobieren
  var aufnahme = props.getProperty('AUFNAHME_PIN');
  if (aufnahme && ist === aufnahme) return 'aufnahme';
  var familie = props.getProperty('FAMILIE_PIN');
  if (familie && familie.length >= 12 && ist === familie) return 'familie';
  cache.put('pin_fehler', String(fehler + 1), 900);
  return 'falsch';
}

function bereinigeText_(text, maxLaenge) {
  var t = String(text == null ? "" : text).replace(/[\r\n\t]+/g, " ").trim();
  if (t.length > maxLaenge) t = t.substring(0, maxLaenge);
  if (/^[=+\-@]/.test(t)) t = "'" + t;
  return t;
}

// Spaltennummer (ab 0) je Name aus der Kopfzeile
function spalten_(sheet) {
  var lastCol = sheet.getLastColumn();
  var kopf = lastCol ? sheet.getRange(1, 1, 1, lastCol).getValues()[0] : [];
  var karte = {};
  kopf.forEach(function (h, i) { karte[String(h).trim().toLowerCase()] = i; });
  return karte;
}

function tabelle_() {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(BLATT_);
  if (!sheet) throw new Error("Blatt '" + BLATT_ + "' fehlt. Bitte im Editor einmal 'einrichten' ausführen.");
  var sp = spalten_(sheet);
  var fehlen = KOPF_.filter(function (k) { return sp[k] == null; });
  if (fehlen.length) throw new Error("Im Blatt '" + BLATT_ + "' fehlen Spalten: " + fehlen.join(", ") + ". Bitte im Editor 'einrichten' ausführen.");
  var anzahl = Math.max(0, sheet.getLastRow() - 1);
  return { sheet: sheet, sp: sp, zeilen: anzahl ? sheet.getRange(2, 1, anzahl, sheet.getLastColumn()).getValues() : [] };
}

function istWahr_(v) {
  return v === true || String(v).trim().toUpperCase() === "TRUE" || String(v).trim().toUpperCase() === "WAHR";
}

function index_(t, id) {
  for (var i = 0; i < t.zeilen.length; i++) if (String(t.zeilen[i][t.sp.id]) === id) return i;
  return -1;
}

// Zeitpunkt in Millisekunden oder "" (Datei ohne Zeit). Ungültig: null
function zeit_(v) {
  if (v === null || v === undefined || v === "") return "";
  return typeof v === "number" && isFinite(v) && v > 946684800000 && v < 4102444800000 ? Math.round(v) : null;
}

// --- 3. EINSTIEGSPUNKTE ---

// Was jede Rolle schreiben darf. Löschen darf nur die Person.
var SCHREIBEN_ = {
  person: { spaziergang_speichern: speichern_, spaziergang_loeschen: loeschen_, spur_ergaenzen: ergaenzen_, spaziergang_hochladen: hochladen_ },
  familie: { spaziergang_speichern: speichern_, spur_ergaenzen: ergaenzen_, spaziergang_hochladen: hochladen_ },
  aufnahme: { spaziergang_hochladen: hochladen_ }
};

// Direkter Aufruf der URL liefert keine Daten
function doGet() {
  return jsonOut_({ status: "Amrum API" });
}

// Alle Anfragen laufen über POST und brauchen das Passwort
function doPost(e) {
  var data;
  try {
    data = JSON.parse(e.postData.contents);
  } catch (err) {
    return jsonOut_({ error: "anfrage", message: "Ungültige Anfrage" });
  }
  if (!data || typeof data !== "object") return jsonOut_({ error: "anfrage", message: "Ungültige Anfrage" });

  var status = pruefePin_(data.pin);
  if (status === 'gesperrt') return jsonOut_({ error: "gesperrt", message: "Zu viele Fehlversuche. Bitte in 15 Minuten erneut versuchen." });
  if (!Object.prototype.hasOwnProperty.call(SCHREIBEN_, status)) return jsonOut_({ error: "pin", message: "Passwort falsch" });

  try {
    var aktion = String(data.action || "");
    if (aktion === "ping") return jsonOut_({ ok: true, rolle: status });
    if (status !== 'aufnahme' && aktion === "spaziergaenge") return jsonOut_(spaziergaenge_());
    if (status !== 'aufnahme' && aktion === "gpx_lesen") return jsonOut_(gpxLesen_(data, status === 'familie'));

    var aktionen = SCHREIBEN_[status];
    if (!Object.prototype.hasOwnProperty.call(aktionen, aktion)) return jsonOut_({ error: "aktion", message: "Unbekannte Aktion" });

    // Schreiben: Es kann immer nur ein Schreibzugriff gleichzeitig laufen
    var lock = LockService.getScriptLock();
    if (!lock.tryLock(20000)) return jsonOut_({ error: "ausgelastet", message: "Script ausgelastet. Bitte gleich nochmal versuchen." });
    try {
      return jsonOut_(aktionen[aktion](data));
    } finally {
      lock.releaseLock();
    }
  } catch (err) {
    return jsonOut_({ error: "server", message: String(err && err.message || err) });
  }
}

// --- 4. SPAZIERGÄNGE ---

// Spalte spur: „s1:…“ = ausgewertet, leer = von der Android-App hochgeladen und noch nicht ausgewertet, „-“ = zählt nicht mit
function spaziergaenge_() {
  var t = tabelle_();
  var da = t.zeilen.filter(function (z) {
    return ID_MUSTER_.test(String(z[t.sp.id])) && !istWahr_(z[t.sp.geloescht]);
  });
  return {
    spaziergaenge: da.filter(function (z) { return SPUR_MUSTER_.test(String(z[t.sp.spur])); }).map(function (z) {
      return { id: String(z[t.sp.id]), start: Number(z[t.sp.start]) || null, ende: Number(z[t.sp.ende]) || null, spur: String(z[t.sp.spur]), name: String(z[t.sp.name]) };
    }),
    neu: da.filter(function (z) { return String(z[t.sp.spur]) === ""; }).map(function (z) { return { id: String(z[t.sp.id]), name: String(z[t.sp.name]) }; })
  };
}

// Aus Thetadex: GPX-Datei samt fertiger Spur
function speichern_(data) {
  if (!SPUR_MUSTER_.test(String(data.spur || ""))) return { error: "eingabe", message: "Die Spur ist zu lang oder beschädigt." };
  return ablegen_(data, String(data.spur));
}

// Aus der Android-App: nur die GPX-Datei. Die Spur ergänzt Thetadex beim nächsten Öffnen der Karte.
function hochladen_(data) {
  return ablegen_(data, "");
}

// Legt die GPX-Datei in Drive ab und schreibt die Zeile. Kommt dieselbe id noch einmal (Antwort ging verloren), passiert nichts.
function ablegen_(data, spur) {
  var id = String(data.id || "");
  var gpx = String(data.gpx || "");
  var start = zeit_(data.start), ende = zeit_(data.ende);
  if (!ID_MUSTER_.test(id) || start === null || ende === null) return { error: "eingabe", message: "Ungültiger Spaziergang." };
  if (gpx.length > MAX_GPX_) return { error: "eingabe", message: "Die GPX-Datei ist zu groß." };
  if (!/<(\w+:)?gpx[\s>]/.test(gpx.substring(0, 5000))) return { error: "eingabe", message: "Das ist keine GPX-Datei." };

  var t = tabelle_();
  if (index_(t, id) >= 0) return { ok: true };
  if (t.zeilen.length >= MAX_ZEILEN_) return { error: "voll", message: "Das Blatt ist voll." };

  var name = "Amrum " + (start ? Utilities.formatDate(new Date(start), Session.getScriptTimeZone(), "yyyy-MM-dd HH.mm") : "ohne Datum") + ".gpx";
  var datei = ordner_().createFile(Utilities.newBlob(gpx, "application/gpx+xml", name));
  var werte = { id: id, start: start, ende: ende, spur: spur, datei: datei.getId(), erstellt_am: new Date(), geloescht: false, name: bereinigeText_(data.name, MAX_NAME_) };
  var zeile = [];
  for (var i = 0; i < t.sheet.getLastColumn(); i++) zeile.push("");
  KOPF_.forEach(function (k) { zeile[t.sp[k]] = werte[k]; });
  try {
    t.sheet.appendRow(zeile);
  } catch (e) {
    datei.setTrashed(true);   // keine Datei ohne Zeile zurücklassen
    throw e;
  }
  return { ok: true };
}

// Die GPX-Datei eines hochgeladenen Spaziergangs. Nur Dateien, die im Blatt stehen, nie beliebige aus dem Drive.
// Die Familie bekommt nur, was noch auszuwerten ist, und davon nur die Punkte auf der Insel.
function gpxLesen_(data, familie) {
  var t = tabelle_();
  var i = index_(t, String(data.id || ""));
  if (i < 0 || istWahr_(t.zeilen[i][t.sp.geloescht])) return { error: "fehlt", message: "Diesen Spaziergang gibt es nicht mehr." };
  if (familie && String(t.zeilen[i][t.sp.spur]) !== "") return { error: "fehlt", message: "Dieser Spaziergang ist schon ausgewertet." };
  try {
    var gpx = DriveApp.getFileById(String(t.zeilen[i][t.sp.datei])).getBlob().getDataAsString("UTF-8");
    return { gpx: familie ? nurInsel_(gpx) : gpx };
  } catch (e) {
    return { error: "datei", message: "Die GPX-Datei liegt nicht mehr in Drive." };
  }
}

// Baut die Datei der Android-App neu auf. Punkte außerhalb der Insel werden zu 0/0 ohne Zeit:
// So bleibt die Lücke erkennbar, aber niemand sieht, wo das war. Alles Unbekannte fällt weg.
function nurInsel_(gpx) {
  var teile = gpx.split("<trkseg>").slice(1).map(function (teil) {
    var punkte = teil.match(/<trkpt [^>]*>[\s\S]*?<\/trkpt>/g) || [];
    return "<trkseg>" + punkte.map(function (p) {
      var lat = Number((/ lat="([\d.-]+)"/.exec(p) || [])[1]), lon = Number((/ lon="([\d.-]+)"/.exec(p) || [])[1]);
      if (!(lat > INSEL_.sued && lat < INSEL_.nord && lon > INSEL_.west && lon < INSEL_.ost)) return '<trkpt lat="0" lon="0"/>';
      var zeit = /<time>([\dTZ:.+-]+)<\/time>/.exec(p);
      return '<trkpt lat="' + lat + '" lon="' + lon + '">' + (zeit ? "<time>" + zeit[1] + "</time>" : "") + "</trkpt>";
    }).join("") + "</trkseg>";
  });
  return "<gpx><trk>" + teile.join("") + "</trk></gpx>";
}

// Schreibt die ausgewertete Spur zu einem hochgeladenen Spaziergang. „-“ = zählt nicht mit (nicht auf Amrum, doppelt, zu lang).
function ergaenzen_(data) {
  var spur = String(data.spur || "");
  var start = zeit_(data.start), ende = zeit_(data.ende);
  if ((spur !== "-" && !SPUR_MUSTER_.test(spur)) || start === null || ende === null) return { error: "eingabe", message: "Ungültige Spur." };
  var t = tabelle_();
  var i = index_(t, String(data.id || ""));
  if (i < 0) return { error: "fehlt", message: "Diesen Spaziergang gibt es nicht mehr." };
  if (String(t.zeilen[i][t.sp.spur]) !== "") return { ok: true };   // ein anderes Gerät war schneller
  if (spur !== "-") {
    t.sheet.getRange(i + 2, t.sp.start + 1).setValue(start);
    t.sheet.getRange(i + 2, t.sp.ende + 1).setValue(ende);
  }
  t.sheet.getRange(i + 2, t.sp.spur + 1).setValue(spur === "-" ? "'-" : spur);
  return { ok: true };
}

// Weich löschen: Zeile bleibt mit geloescht = TRUE, die GPX-Datei kommt in den Papierkorb von Drive
function loeschen_(data) {
  var t = tabelle_();
  var i = index_(t, String(data.id || ""));
  if (i < 0) return { error: "fehlt", message: "Diesen Spaziergang gibt es nicht mehr. Bitte neu laden." };
  t.sheet.getRange(i + 2, t.sp.geloescht + 1).setValue(true);
  try {
    DriveApp.getFileById(String(t.zeilen[i][t.sp.datei])).setTrashed(true);
  } catch (e) { /* Datei schon weg */ }
  return { ok: true };
}
