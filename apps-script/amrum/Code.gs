// =====================================================
// AMRUM – Apps Script (Etappe 22, Schritt 22.2)
// An das Sheet „Amrum“ gebunden. Passwort steht NICHT hier, sondern in den Skripteigenschaften (APP_PIN).
// Je Spaziergang eine Zeile mit der verkleinerten Spur, die ganze GPX-Datei liegt im privaten Drive-Ordner „Thetadex Amrum“.
// Festlegungen: docs/STAND.md, Abschnitt 4 „Urlaube“
// =====================================================

var BLATT_ = "spaziergaenge";
var KOPF_ = ["id", "start", "ende", "spur", "datei", "erstellt_am", "geloescht"];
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
  if (!PropertiesService.getScriptProperties().getProperty("APP_PIN")) Logger.log("ACHTUNG: Skripteigenschaft APP_PIN fehlt.");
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

// Prüft das Passwort und sperrt nach 5 Fehlversuchen für 15 Minuten
function pruefePin_(pin) {
  var cache = CacheService.getScriptCache();
  var fehler = Number(cache.get('pin_fehler') || 0);
  if (fehler >= 5) return 'gesperrt';

  var soll = PropertiesService.getScriptProperties().getProperty('APP_PIN');
  if (!soll || String(pin == null ? "" : pin) !== soll) {
    cache.put('pin_fehler', String(fehler + 1), 900);
    return 'falsch';
  }
  cache.remove('pin_fehler');
  return 'ok';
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
  if (status !== 'ok') return jsonOut_({ error: "pin", message: "Passwort falsch" });

  try {
    var aktion = String(data.action || "");
    if (aktion === "ping") return jsonOut_({ ok: true, rolle: "person" });
    if (aktion === "spaziergaenge") return jsonOut_(spaziergaenge_());

    var aktionen = { spaziergang_speichern: speichern_, spaziergang_loeschen: loeschen_ };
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

function spaziergaenge_() {
  var t = tabelle_();
  return {
    spaziergaenge: t.zeilen.filter(function (z) {
      return ID_MUSTER_.test(String(z[t.sp.id])) && !istWahr_(z[t.sp.geloescht]);
    }).map(function (z) {
      return { id: String(z[t.sp.id]), start: Number(z[t.sp.start]) || null, ende: Number(z[t.sp.ende]) || null, spur: String(z[t.sp.spur]) };
    })
  };
}

// Legt die GPX-Datei in Drive ab und schreibt die Zeile. Kommt dieselbe id noch einmal (Antwort ging verloren), passiert nichts.
function speichern_(data) {
  var id = String(data.id || "");
  var spur = String(data.spur || "");
  var gpx = String(data.gpx || "");
  var start = zeit_(data.start), ende = zeit_(data.ende);
  if (!ID_MUSTER_.test(id) || start === null || ende === null) return { error: "eingabe", message: "Ungültiger Spaziergang." };
  if (!SPUR_MUSTER_.test(spur)) return { error: "eingabe", message: "Die Spur ist zu lang oder beschädigt." };
  if (gpx.length > MAX_GPX_) return { error: "eingabe", message: "Die GPX-Datei ist zu groß." };
  if (!/<(\w+:)?gpx[\s>]/.test(gpx.substring(0, 5000))) return { error: "eingabe", message: "Das ist keine GPX-Datei." };

  var t = tabelle_();
  if (index_(t, id) >= 0) return { ok: true };
  if (t.zeilen.length >= MAX_ZEILEN_) return { error: "voll", message: "Das Blatt ist voll." };

  var name = "Amrum " + (start ? Utilities.formatDate(new Date(start), Session.getScriptTimeZone(), "yyyy-MM-dd HH.mm") : "ohne Datum") + ".gpx";
  var datei = ordner_().createFile(Utilities.newBlob(gpx, "application/gpx+xml", name));
  var werte = { id: id, start: start, ende: ende, spur: spur, datei: datei.getId(), erstellt_am: new Date(), geloescht: false };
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
