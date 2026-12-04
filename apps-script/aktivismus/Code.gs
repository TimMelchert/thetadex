// =====================================================
// AKTIVISMUS – Apps Script (Etappe 20, Schritt 20.1)
// An das Sheet „Aktivismus“ gebunden. Passwort steht NICHT hier, sondern in den Skripteigenschaften (APP_PIN).
// Nur die Person: Ein Partner-Passwort gibt es in diesem Skript nicht.
// Den Uploadplan (Spalten A bis L) schreibt ein anderes Claude-Projekt direkt ins Sheet.
// Thetadex liest ihn und schreibt nur „gepostet am“ und Link (M, N), selten auch die Plan-Felder (dann O = thetadex).
// Festlegungen: docs/STAND.md, Abschnitt 4 „Aktivismus“
// =====================================================

var BLATT_ = "uploadplan";
var KOPF_ = ["id", "datum", "uhrzeit", "kanal", "art", "titel", "caption", "hashtags", "status", "serie",
  "text_datei", "notiz", "gepostet_am", "link", "geaendert_von"];
var PLAN_FELDER_ = ["datum", "uhrzeit", "kanal", "art", "titel", "caption", "hashtags", "status", "serie", "text_datei", "notiz"];
var TEXT_SPALTEN_ = ["id", "datum", "uhrzeit", "gepostet_am"];   // als Text formatieren, damit Sheets kein Datum daraus macht
var KANAELE_ = ["instagram", "linkedin"];
var ARTEN_ = ["post", "karussell", "reel", "story", "artikel", "sonstiges"];
var STATUS_ = ["idee", "entwurf", "fertig", "geplant", "verworfen"];
var MAX_ = { titel: 100, caption: 3000, hashtags: 500, serie: 60, text_datei: 120, notiz: 1000, link: 300 };
var LANG_ = ["caption", "notiz"];   // hier bleiben Zeilenumbrüche
var MAX_ZEILEN_ = 2000;
var ID_MUSTER_ = /^[A-Za-z0-9_-]{3,40}$/;

// --- 1. EINRICHTEN (im Editor ausführen, auch nach einem Update) ---

// Legt das Blatt uploadplan an und ergänzt fehlende Spalten am Ende. Vorhandene Daten bleiben unverändert.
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
    if (fehlen.length) {
      sheet.getRange(1, sheet.getLastColumn() + 1, 1, fehlen.length).setValues([fehlen]).setFontWeight("bold");
      Logger.log("Blatt '" + BLATT_ + "': Spalten ergänzt: " + fehlen.join(", "));
    } else {
      Logger.log("Blatt '" + BLATT_ + "' ist vollständig.");
    }
  }
  var karte = spalten_(sheet);
  TEXT_SPALTEN_.forEach(function (k) {
    if (karte[k] != null && sheet.getMaxRows() > 1) sheet.getRange(2, karte[k] + 1, sheet.getMaxRows() - 1, 1).setNumberFormat("@");
  });
  Logger.log("Zeitzone des Skripts: " + Session.getScriptTimeZone() + " (soll Europe/Berlin sein).");
  if (!PropertiesService.getScriptProperties().getProperty("APP_PIN")) Logger.log("ACHTUNG: Skripteigenschaft APP_PIN fehlt.");
  Logger.log("Fertig.");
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

// Macht aus Freitext einen sicheren Zellinhalt:
// Zeilenumbrüche weg, Länge begrenzt, keine Formeln (=, +, -, @ am Anfang)
function bereinigeText_(text, maxLaenge) {
  var t = String(text == null ? "" : text).replace(/[\r\n\t]+/g, " ").trim();
  if (t.length > maxLaenge) t = t.substring(0, maxLaenge);
  if (/^[=+\-@]/.test(t)) t = "'" + t;
  return t;
}

// Wie bereinigeText_, aber Zeilenumbrüche bleiben (Caption, Notiz).
// Tabulatoren werden Leerzeichen, höchstens zwei Leerzeilen hintereinander.
function bereinigeLang_(text, maxLaenge) {
  var t = String(text == null ? "" : text).replace(/\r\n?/g, "\n").replace(/\t/g, " ").replace(/\n{3,}/g, "\n\n").trim();
  if (t.length > maxLaenge) t = t.substring(0, maxLaenge);
  if (/^[=+\-@]/.test(t)) t = "'" + t;
  return t;
}

// Gegenstück beim Lesen: Das Hochkomma vor =, +, -, @ zeigt die App nicht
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

// Das Blatt mit Spalten und allen Zeilen (höchstens MAX_ZEILEN_). Fehlt eine Spalte, kommt eine klare Meldung.
function tabelle_() {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(BLATT_);
  if (!sheet) throw new Error("Blatt '" + BLATT_ + "' fehlt. Bitte im Editor einmal 'einrichten' ausführen.");
  var sp = spalten_(sheet);
  var fehlen = KOPF_.filter(function (k) { return sp[k] == null; });
  if (fehlen.length) throw new Error("Im Blatt '" + BLATT_ + "' fehlen Spalten: " + fehlen.join(", ") + ". Bitte im Editor 'einrichten' ausführen.");
  var anzahl = Math.max(0, sheet.getLastRow() - 1);
  var zeilen = anzahl ? sheet.getRange(2, 1, Math.min(anzahl, MAX_ZEILEN_), sheet.getLastColumn()).getValues() : [];
  return { sheet: sheet, sp: sp, zeilen: zeilen, zuViele: anzahl > MAX_ZEILEN_ };
}

function zelle_(t, z, name) {
  var v = z[t.sp[name]];
  return v == null ? "" : v;
}

// Datum als JJJJ-MM-TT, wie es im Sheet steht (auch wenn Sheets ein Datum daraus gemacht hat)
function datumText_(v) {
  if (v instanceof Date && !isNaN(v)) return Utilities.formatDate(v, Session.getScriptTimeZone(), "yyyy-MM-dd");
  return ohneSchutz_(v).trim();
}

// Uhrzeit als HH:MM (aus 9:30 wird 09:30)
function uhrText_(v) {
  if (v instanceof Date && !isNaN(v)) return Utilities.formatDate(v, Session.getScriptTimeZone(), "HH:mm");
  var t = ohneSchutz_(v).trim();
  var m = /^(\d{1,2}):(\d{2})(:\d{2})?$/.exec(t);
  return m ? ("0" + m[1]).slice(-2) + ":" + m[2] : t;
}

function heute_() {
  return Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd");
}

// Prüft ein Datum (JJJJ-MM-TT). Liefert "" wenn gültig, sonst den Grund.
function datumFehler_(t, titel) {
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t);
  var d = m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
  if (!d || d.getMonth() !== Number(m[2]) - 1 || d.getDate() !== Number(m[3]) || Number(m[1]) < 2000 || Number(m[1]) > 2100) {
    return titel + ": bitte als JJJJ-MM-TT.";
  }
  return "";
}

// Kanal: „instagram“, „linkedin“ (eine Zeile je Kanal) oder, wie früher, „instagram,linkedin“.
// Liefert die Kanäle in fester Reihenfolge oder null.
function kanaele_(roh) {
  var teile = String(roh == null ? "" : roh).toLowerCase().split(",").map(function (k) { return k.trim(); }).filter(Boolean);
  if (!teile.length) return null;
  if (teile.some(function (k) { return KANAELE_.indexOf(k) < 0; })) return null;
  return KANAELE_.filter(function (k) { return teile.indexOf(k) >= 0; });
}

// Liest und prüft die Plan-Felder einer Zeile oder einer Anfrage der App.
// quelle(name) liefert den Rohwert. Liefert { werte, fehler } (fehler = Liste von Gründen).
function planFelder_(quelle) {
  var w = {}, fehler = [];
  w.datum = datumText_(quelle("datum"));
  if (w.datum) { var fd = datumFehler_(w.datum, "Datum"); if (fd) fehler.push(fd); }
  w.uhrzeit = uhrText_(quelle("uhrzeit"));
  if (w.uhrzeit) {
    var mu = /^(\d{2}):(\d{2})$/.exec(w.uhrzeit);
    if (!mu || Number(mu[1]) > 23 || Number(mu[2]) > 59) fehler.push("Uhrzeit: bitte als HH:MM.");
  }
  var k = kanaele_(ohneSchutz_(quelle("kanal")));
  if (!k) fehler.push("Kanal: bitte instagram oder linkedin.");
  w.kanal = k ? k.join(",") : String(quelle("kanal") == null ? "" : quelle("kanal")).trim();
  w.art = ohneSchutz_(quelle("art")).trim().toLowerCase();
  if (ARTEN_.indexOf(w.art) < 0) fehler.push("Art: bitte " + ARTEN_.join(", ") + ".");
  w.status = ohneSchutz_(quelle("status")).trim().toLowerCase();
  if (STATUS_.indexOf(w.status) < 0) fehler.push("Status: bitte " + STATUS_.join(", ") + ".");
  ["titel", "caption", "hashtags", "serie", "text_datei", "notiz"].forEach(function (n) {
    var roh = ohneSchutz_(quelle(n));
    var t = LANG_.indexOf(n) >= 0
      ? roh.replace(/\r\n?/g, "\n").replace(/\t/g, " ").trim()
      : roh.replace(/\s+/g, " ").trim();
    if (t.length > MAX_[n]) fehler.push(n + " ist zu lang (höchstens " + MAX_[n] + " Zeichen).");
    w[n] = t;
  });
  if (!w.titel) fehler.push("Titel fehlt.");
  return { werte: w, fehler: fehler };
}

// Fingerabdruck der Plan-Felder (A bis L). Hat sich etwas geändert, seit die App geladen hat, ist er anders.
function stand_(id, w) {
  var text = JSON.stringify([id].concat(PLAN_FELDER_.map(function (n) { return w[n]; })));
  return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, text, Utilities.Charset.UTF_8));
}

function linkFehler_(t) {
  if (!t) return "";
  if (t.length > MAX_.link) return "Link ist zu lang (höchstens " + MAX_.link + " Zeichen).";
  if (!/^https:\/\/[^\s"'<>]+$/i.test(t)) return "Link: bitte eine Adresse mit https://.";
  return "";
}

// Sucht die Zeile mit dieser id. Liefert den Index in t.zeilen oder -1 (auch wenn es die id mehrfach gibt).
function index_(t, id) {
  var treffer = -1;
  for (var i = 0; i < t.zeilen.length; i++) {
    if (String(zelle_(t, t.zeilen[i], "id")).trim() === id) {
      if (treffer >= 0) return -1;
      treffer = i;
    }
  }
  return treffer;
}

// Schreibt einzelne Spalten einer Zeile (i = Index in t.zeilen), Texte als Text formatiert
function schreibeZellen_(t, i, werte) {
  Object.keys(werte).forEach(function (n) {
    var r = t.sheet.getRange(i + 2, t.sp[n] + 1);
    if (TEXT_SPALTEN_.indexOf(n) >= 0) r.setNumberFormat("@");
    r.setValue(werte[n]);
    t.zeilen[i][t.sp[n]] = werte[n];
  });
}

// --- 3. EINSTIEGSPUNKTE ---

// Direkter Aufruf der URL liefert keine Daten
function doGet() {
  return jsonOut_({ status: "Aktivismus API" });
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
  if (status === 'gesperrt') {
    return jsonOut_({ error: "gesperrt", message: "Zu viele Fehlversuche. Bitte in 15 Minuten erneut versuchen." });
  }
  if (status !== 'ok') {
    return jsonOut_({ error: "pin", message: "Passwort falsch" });
  }

  try {
    var aktion = String(data.action || "");
    if (aktion === "ping") return jsonOut_({ ok: true, rolle: "person" });
    if (aktion === "uploadplan") return jsonOut_(uploadplan_());

    // Nur eigene Einträge (ab 1.12.10, Fund 1 der Prüfung): „constructor“ oder „toString“ sind keine Aktionen
    var aktionen = { upload_gepostet: uploadGepostet_, upload_speichern: uploadSpeichern_ };
    if (!Object.prototype.hasOwnProperty.call(aktionen, aktion)) return jsonOut_({ error: "aktion", message: "Unbekannte Aktion" });
    var f = aktionen[aktion];

    // Schreiben: Es kann immer nur ein Schreibzugriff gleichzeitig laufen
    var lock = LockService.getScriptLock();
    if (!lock.tryLock(20000)) {
      return jsonOut_({ error: "ausgelastet", message: "Script ausgelastet. Bitte gleich nochmal versuchen." });
    }
    try {
      return jsonOut_(f(data));
    } finally {
      lock.releaseLock();
    }
  } catch (err) {
    return jsonOut_({ error: "server", message: String(err && err.message || err) });
  }
}

// --- 4. LESEN ---

// Alle Beiträge außer „verworfen“. Fehlerhafte Zeilen kommen unter „fehler“ mit Zeilennummer und Grund.
function uploadplan_() {
  var t = tabelle_();
  var beitraege = [], fehler = [];
  // Wie oft jede id vorkommt (auch in Zeilen mit „verworfen“): Eine doppelte id ist ein Fehler in allen ihren Zeilen.
  var anzahl = {};
  t.zeilen.forEach(function (z) {
    var id = ohneSchutz_(zelle_(t, z, "id")).trim();
    if (id) anzahl[id] = (anzahl[id] || 0) + 1;
  });
  t.zeilen.forEach(function (z, i) {
    var leer = KOPF_.every(function (n) { return String(zelle_(t, z, n)).trim() === ""; });
    if (leer) return;
    var id = ohneSchutz_(zelle_(t, z, "id")).trim();
    var p = planFelder_(function (n) { return zelle_(t, z, n); });
    if (p.werte.status === "verworfen") return;
    var gruende = p.fehler.slice();
    if (!ID_MUSTER_.test(id)) gruende.unshift("id: 3 bis 40 Zeichen aus Buchstaben, Ziffern, - und _.");
    else if (anzahl[id] > 1) gruende.unshift("Diese id gibt es mehrfach.");
    var gepostet = datumText_(zelle_(t, z, "gepostet_am"));
    if (gepostet) { var fg = datumFehler_(gepostet, "Gepostet am"); if (fg) gruende.push(fg); }
    var link = ohneSchutz_(zelle_(t, z, "link")).trim();
    var fl = linkFehler_(link);
    if (fl) gruende.push(fl);
    if (gruende.length) {
      fehler.push({ zeile: i + 2, id: id.substring(0, 40), titel: p.werte.titel.substring(0, MAX_.titel), gruende: gruende });
      return;
    }
    var b = { id: id, stand: stand_(id, p.werte), gepostet_am: gepostet, link: link,
      geaendert_von: ohneSchutz_(zelle_(t, z, "geaendert_von")).trim().toLowerCase() };
    PLAN_FELDER_.forEach(function (n) { b[n] = p.werte[n]; });
    beitraege.push(b);
  });
  return { beitraege: beitraege, fehler: fehler, heute: heute_(), zuViele: t.zuViele };
}

// --- 5. SCHREIBEN ---

// Als gepostet markieren oder wieder öffnen. data = { id, gepostet_am (leer = wieder offen), link }.
// Schreibt nur die Spalten gepostet_am und link.
function uploadGepostet_(data) {
  var id = String(data.id == null ? "" : data.id).trim();
  if (!ID_MUSTER_.test(id)) return { error: "eingabe", message: "Ungültige id." };
  var am = String(data.gepostet_am == null ? "" : data.gepostet_am).trim();
  if (am) {
    var fd = datumFehler_(am, "Gepostet am");
    if (fd) return { error: "eingabe", message: fd };
    if (am > heute_()) return { error: "eingabe", message: "Gepostet am darf nicht in der Zukunft liegen." };
  }
  var link = am ? String(data.link == null ? "" : data.link).trim() : "";
  var fl = linkFehler_(link);
  if (fl) return { error: "eingabe", message: fl };

  var t = tabelle_();
  var i = index_(t, id);
  if (i < 0) return { error: "weg", message: "Diesen Beitrag gibt es nicht mehr (oder seine id doppelt). Bitte neu laden." };
  schreibeZellen_(t, i, { gepostet_am: am, link: bereinigeText_(link, MAX_.link) });
  SpreadsheetApp.flush();
  return { ok: true, id: id, gepostet_am: am, link: link };
}

// Plan-Felder ändern (mit id und stand) oder einen neuen Beitrag anlegen (ohne id).
// data = { id, stand, datum, uhrzeit, kanal, art, titel, caption, hashtags, status, serie, text_datei, notiz }.
// Neue Beiträge bekommen die id „app-…“. Setzt geaendert_von = thetadex. gepostet_am und link bleiben.
function uploadSpeichern_(data) {
  var p = planFelder_(function (n) { return data[n]; });
  if (p.fehler.length) return { error: "eingabe", message: p.fehler.join(" ") };
  var w = p.werte;
  var zellen = {};
  PLAN_FELDER_.forEach(function (n) {
    zellen[n] = LANG_.indexOf(n) >= 0 ? bereinigeLang_(w[n], MAX_[n]) : bereinigeText_(w[n], MAX_[n] || 100);
  });
  zellen.geaendert_von = "thetadex";

  var t = tabelle_();
  var id = String(data.id == null ? "" : data.id).trim();
  if (id) {
    if (!ID_MUSTER_.test(id)) return { error: "eingabe", message: "Ungültige id." };
    var i = index_(t, id);
    if (i < 0) return { error: "weg", message: "Diesen Beitrag gibt es nicht mehr (oder seine id doppelt). Bitte neu laden." };
    var z = t.zeilen[i];
    var alt = planFelder_(function (n) { return zelle_(t, z, n); });
    if (stand_(id, alt.werte) !== String(data.stand || "")) {
      return { error: "veraltet", message: "Inzwischen geändert (zum Beispiel im anderen Projekt). Bitte neu laden und noch einmal ändern." };
    }
    schreibeZellen_(t, i, zellen);
  } else {
    if (t.zuViele || t.zeilen.length >= MAX_ZEILEN_) return { error: "voll", message: "Der Plan hat schon " + MAX_ZEILEN_ + " Zeilen." };
    id = "app-" + Utilities.getUuid().replace(/-/g, "").substring(0, 12);
    var zeile = new Array(t.sheet.getLastColumn()).fill("");
    zeile[t.sp.id] = id;
    Object.keys(zellen).forEach(function (n) { zeile[t.sp[n]] = zellen[n]; });
    var nr = t.sheet.getLastRow() + 1;
    TEXT_SPALTEN_.forEach(function (n) { t.sheet.getRange(nr, t.sp[n] + 1).setNumberFormat("@"); });
    t.sheet.getRange(nr, 1, 1, zeile.length).setValues([zeile]);
  }
  SpreadsheetApp.flush();
  // Fingerabdruck so, wie die Zeile jetzt im Sheet steht (gleich wie beim nächsten Laden)
  var neu = planFelder_(function (n) { return zellen[n]; });
  return { ok: true, id: id, stand: stand_(id, neu.werte) };
}
