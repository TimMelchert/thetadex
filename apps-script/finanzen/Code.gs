// =====================================================
// FINANZ-MANAGER – Apps Script (Stand: Paket 4)
// Passwort steht NICHT hier, sondern in den Skripteigenschaften (APP_PIN)
// =====================================================

var KONTEN_ = ["Konto", "Paypal", "Kreditkarte", "Portemonnaie", "Muenzglas", "Pfandbons"];
var MODI_ = ["ein", "aus", "umbuchung"];
var BLATT_EINST_ = "Einstellungen";  // Zwecke, Kategorien, Rückzahlungen (siehe docs/STAND.md 7.2, Etappe 2)
var EINST_KOPF_ = ["liste", "name", "kategorie", "betrag", "zweck", "monate"];
var BLATT_SMS_ = "SMS";  // Kontowecker-SMS, siehe docs/STAND.md Abschnitt 4 „Kontowecker“
var SMS_KOPF_ = ["id", "empfangen_am", "gesendet_am", "absender", "text", "pruefsumme", "status", "erledigt_am"];
var SMS_PRO_TAG_ = 50;  // mehr SMS am Tag lehnt das Skript ab
var MONATE_ = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];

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

// --- 2. EINSTIEGSPUNKTE ---

// Direkter Aufruf der URL liefert keine Daten
function doGet() {
  return jsonOut_({ status: "Finanz-Manager API" });
}

// Alle Anfragen laufen über POST und brauchen das Passwort
function doPost(e) {
  var data;
  try {
    data = JSON.parse(e.postData.contents);
  } catch (err) {
    return jsonOut_({ error: "anfrage", message: "Ungültige Anfrage" });
  }

  // Kontowecker-SMS von der Weiterleitungs-App: nur mit SMS_SCHLUESSEL, nicht mit dem Passwort.
  // Diese Aktion legt nur eine SMS als "offen" ab. Sie liest nichts und bucht nichts.
  if (data && data.action === "sms") {
    var antwort;
    try {
      antwort = smsAnnehmen_(data);
    } catch (err) {
      antwort = { error: "server", message: "Fehler beim Ablegen: " + String(err) };
    }
    // Die Weiterleitungs-App zeigt immer "erfolgreich". Den Grund für eine Ablehnung sieht man im Editor unter
    // "Ausführungen" (Uhr links) beim Eintrag doPost. Ohne SMS-Inhalt, ohne Schlüssel.
    if (antwort.error) console.warn("SMS abgelehnt: " + antwort.message);
    else console.log("SMS angenommen");
    return jsonOut_(antwort);
  }

  // Widget-App (Etappe 18): nur mit WIDGET_SCHLUESSEL, nicht mit dem Passwort.
  // Antwortet nur mit der Zahl der offenen SMS. Liest keinen SMS-Text, schreibt nichts.
  if (data && data.action === "widget") return jsonOut_(widgetAntwort_(data));

  var status = pruefePin_(data.pin);
  if (status === 'gesperrt') {
    return jsonOut_({ error: "gesperrt", message: "Zu viele Fehlversuche. Bitte in 15 Minuten erneut versuchen." });
  }
  if (status !== 'ok') {
    return jsonOut_({ error: "pin", message: "Passwort falsch" });
  }

  try {
    if (data.action === "stats")   return jsonOut_(getStats());
    if (data.action === "einstellungen") return jsonOut_(einstellungenLesen_());
    if (data.action === "analyse") return analyseMitZwischenspeicher_(data.frisch === true);
    if (data.action === "buchungen") return jsonOut_(buchungenLesen_(data));
    if (data.action === "einstellungenListe") return jsonOut_(einstellungenListe_());
    if (data.action === "einstellungSpeichern") return jsonOut_(mitSperre_(function () { return einstellungSpeichern_(data); }));
    if (data.action === "einstellungLoeschen") return jsonOut_(mitSperre_(function () { return einstellungLoeschen_(data); }));
    if (data.action === "smsListe") return jsonOut_(smsListe_());
    if (data.action === "smsErledigt") return jsonOut_(mitSperre_(function () { return smsErledigt_(data.id); }));

    if (data.action === "buchen") {
      // Sperre: Es kann immer nur eine Buchung gleichzeitig laufen
      var lock = LockService.getScriptLock();
      if (!lock.tryLock(20000)) {
        return jsonOut_({ error: "ausgelastet", message: "Script ausgelastet. Bitte gleich nochmal versuchen." });
      }
      try {
        // Buchung aus einer Kontowecker-SMS: Die SMS muss noch offen sein (gegen doppelte Buchung) und wird im selben Lauf erledigt
        if (data.sms_id) {
          var sms = smsFinden_(data.sms_id);
          if (sms.fehler) return jsonOut_(sms.fehler);
          var ergebnis = buchungSpeichern_(data);
          analyseVergessen_();
          if (!ergebnis.error) smsAbschliessen_(sms, "gebucht");
          return jsonOut_(ergebnis);
        }
        var gebucht = buchungSpeichern_(data);
        analyseVergessen_();
        return jsonOut_(gebucht);
      } finally {
        lock.releaseLock();
      }
    }

    return jsonOut_({ error: "aktion", message: "Unbekannte Aktion" });
  } catch (err) {
    return jsonOut_({ error: "server", message: String(err) });
  }
}

// --- 3. ANALYSE-DATEN ---

// Die Auswertung braucht viele Blätter und ist darum langsam. Das fertige Ergebnis liegt 10 Minuten im
// Zwischenspeicher des Skripts (CacheService, nur dieses Skript kommt daran). Eine Buchung löscht ihn,
// "Neu laden" in der App fragt frisch. Das Ergebnis wird in Stücke geteilt, weil ein Eintrag höchstens 100 KB haben darf.
var ANALYSE_SEKUNDEN_ = 600;
var ANALYSE_STUECK_ = 50000;

function analyseMitZwischenspeicher_(frisch) {
  var cache = CacheService.getScriptCache();
  if (!frisch) {
    var anzahl = Number(cache.get("analyse_n"));
    if (anzahl > 0) {
      var schluessel = [];
      for (var i = 0; i < anzahl; i++) schluessel.push("analyse_" + i);
      var teile = cache.getAll(schluessel);
      if (schluessel.every(function (k) { return typeof teile[k] === "string"; })) {
        return ContentService.createTextOutput(schluessel.map(function (k) { return teile[k]; }).join(""))
          .setMimeType(ContentService.MimeType.JSON);
      }
    }
  }
  var daten = getAnalyseData();
  var text = JSON.stringify(daten);
  if (!daten.error) {
    try {
      var stuecke = {};
      var n = 0;
      for (var pos = 0; pos < text.length; pos += ANALYSE_STUECK_) stuecke["analyse_" + (n++)] = text.slice(pos, pos + ANALYSE_STUECK_);
      stuecke.analyse_n = String(n);
      cache.putAll(stuecke, ANALYSE_SEKUNDEN_);
    } catch (err) {
      // Zu groß oder Speicher voll: dann eben ohne Zwischenspeicher
    }
  }
  return ContentService.createTextOutput(text).setMimeType(ContentService.MimeType.JSON);
}

function analyseVergessen_() {
  CacheService.getScriptCache().remove("analyse_n");
}

function getAnalyseData() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName("Analyse Monate");
  const bafoegSheet = ss.getSheetByName("Bafoeg");
  if (!sheet) return { error: "blatt", message: "Blatt 'Analyse Monate' nicht gefunden" };

  const lastCol = sheet.getLastColumn();

  // "Landkarte": Spaltennamen in Zeile 7 suchen
  const headerRow = sheet.getRange(7, 1, 1, lastCol).getValues()[0].map(h => String(h).trim());
  const fehlend = [];

  const getIdx = (name) => {
    const idx = headerRow.indexOf(name);
    if (idx === -1) {
      fehlend.push(name);
      return null;
    }
    return idx;
  };

  const cols = {
    jahr: getIdx("Jahr"),
    monat: getIdx("Monat"),
    ausGesamt: getIdx("Gesamtausgaben"),
    einGesamt: getIdx("Gesamteinnahmen"),
    bilanz: getIdx("Monatsbilanz"),
    budgetMonat: getIdx("Budget-Monat"),
    nMonatsNetto: getIdx("Monatsnetto")
  };

  // Sichere Zugriffe: fehlende Spalte oder Fehlerwert im Sheet ergibt 0 statt Absturz
  const num = (v, i) => (i === null ? 0 : (Number(v[i]) || 0));
  const roh = (v, i) => (i === null ? "" : v[i]);

  // Macht aus einer Sheet-Zeile ein Objekt mit allen Werten (gleich für Zeile 2 und alle Monatszeilen)
  // Alle Kategorien allgemein (ab Thetadex 2.4): Spalten mit Endung "-Out" oder "-In" und mit Anfang "Netto-".
  // So braucht die App keine Kategorie-Namen, und neue Spalten im Sheet erscheinen von selbst.
  const katSpalten = { aus: [], ein: [], netto: [] };
  headerRow.forEach((h, i) => {
    if (/-Out$/.test(h)) katSpalten.aus.push([h.slice(0, -4), i]);
    else if (/-In$/.test(h)) katSpalten.ein.push([h.slice(0, -3), i]);
    else if (/^Netto-/.test(h)) katSpalten.netto.push([h.slice(6), i]);
  });
  const kategorienAus = (v) => {
    const out = {};
    Object.keys(katSpalten).forEach(art => {
      out[art] = {};
      katSpalten[art].forEach(([name, i]) => { out[art][name] = Number(v[i]) || 0; });
    });
    return out;
  };

  const baueWerte = (v) => ({
    kategorien: kategorienAus(v),
    jahr: roh(v, cols.jahr),
    monat: roh(v, cols.monat),
    ausgabenGesamt: num(v, cols.ausGesamt),
    einnahmenGesamt: num(v, cols.einGesamt),
    bilanz: num(v, cols.bilanz),
    budgetMonat: num(v, cols.budgetMonat),
    nettoGesamt: Math.abs(num(v, cols.nMonatsNetto))
  });

  // Zeile 2 = aktueller Monat
  const aktuell = baueWerte(sheet.getRange(2, 1, 1, lastCol).getValues()[0]);
  const aktuellJahr = Number(aktuell.jahr) || 0;
  const aktuellMonat = String(aktuell.monat).trim().toLowerCase();

  // Alle Monatszeilen ab Zeile 8 (auch die Blöcke für spätere Jahre darunter)
  const lastRow = sheet.getLastRow();
  const tabelle = lastRow >= 8 ? sheet.getRange(8, 1, lastRow - 7, lastCol).getValues() : [];

  const monate = [];
  let aktuellGefunden = false;
  tabelle.forEach(r => {
    const jahr = Number(roh(r, cols.jahr));
    const name = String(roh(r, cols.monat)).trim();
    if (!jahr || jahr < 2000 || !name) return;

    const istAktuell = (jahr === aktuellJahr && name.toLowerCase() === aktuellMonat);
    if (istAktuell) aktuellGefunden = true;
    // Für den aktuellen Monat gelten die Werte aus Zeile 2 (wie bisher)
    const w = istAktuell ? aktuell : baueWerte(r);
    monate.push(Object.assign({}, w, { jahr: jahr, monat: name }));
  });

  // Notlösung: aktueller Monat steht nicht in der Tabelle
  if (!aktuellGefunden) {
    monate.push(Object.assign({}, aktuell, {
      jahr: aktuellJahr || new Date().getFullYear(),
      monat: String(aktuell.monat).trim() || MONATE_[new Date().getMonth()]
    }));
  }

  // Jahrestabelle: die 12 Monate des aktuellen Jahres
  const tabellenJahr = aktuellJahr || (monate.length ? monate[monate.length - 1].jahr : 0);
  const jahresUebersicht = monate
    .filter(m => m.jahr === tabellenJahr)
    .map(m => ({ monat: m.monat, ausgaben: m.ausgabenGesamt, einnahmen: m.einnahmenGesamt, bilanz: m.bilanz }));

  // Bafög-Daten (Zellen I4, J4, K4) und die Zahlungen je Monat (B=Jahr, C=Monat, D=Gesamt, F=Darlehen, ab Zeile 5, nur mit Betrag).
  // Schon eingetragene Beträge für spätere Monate zählen noch nicht als erhalten und werden abgezogen.
  let bafoegData = { zahlung: 0, darlehen: 0, rueckzahlung: 0, monate: [] };
  if (bafoegSheet) {
    const bValues = bafoegSheet.getRange("I4:K4").getValues()[0];
    bafoegData = {
      zahlung: Number(bValues[0]) || 0,
      darlehen: Number(bValues[1]) || 0,
      rueckzahlung: Number(bValues[2]) || 0,
      monate: []
    };
    const bLetzte = bafoegSheet.getLastRow();
    if (bLetzte >= 5) {
      const heuteMonat = new Date().getFullYear() * 12 + new Date().getMonth();
      bafoegSheet.getRange(5, 2, bLetzte - 4, 5).getValues().forEach(r => {
        const jahr = Number(r[0]) || 0, monat = String(r[1]).trim(), betrag = Number(r[2]) || 0;
        const nr = MONATE_.indexOf(monat);
        if (!jahr || nr === -1 || !(betrag > 0)) return;
        if (jahr * 12 + nr > heuteMonat) {
          bafoegData.zahlung -= betrag;
          bafoegData.darlehen -= Number(r[4]) || 0;
        } else {
          bafoegData.monate.push({ jahr: jahr, monat: monat, betrag: betrag });
        }
      });
    }
  }

  // Oberste Ebene = aktueller Monat (wie bisher), dazu alle Monate, Rückzahlungen und bezahlte Zwecke (Fixkosten)
  const zwecke = getZweckSummen_();
  return Object.assign({}, aktuell, {
    jahresUebersicht: jahresUebersicht,
    tabellenJahr: tabellenJahr,
    monate: monate,
    rueckzahlungen: zwecke.rueckzahlungen,
    zweckAusgaben: zwecke.ausgaben,
    zweckEinnahmen: zwecke.einnahmen,
    vermoegen: getVermoegensVerlauf_(),
    bafoeg: bafoegData,
    fehlendeSpalten: fehlend
  });
}

// Summen je Monat und Zweck aus den Blättern Konto, Paypal, Kreditkarte und Portemonnaie (nur lesen).
// Umbuchungen (Kategorie "Transfer") zählen nicht. Geteilte Ausgaben ("GETEILT") zählen halb, ausgelegte ("AUSGELEGT") gar nicht,
// wie im Blatt "Analyse Monate".
// Daraus entstehen in der Seite die grünen Haken (Rückzahlungen) und die bezahlten Fixkosten.
// Nur Zwecke aus dem Blatt "Einstellungen": Rückzahlungen (Liste "rueckzahlung") und feste Zwecke (Liste "zweck" mit Betrag).
// Aufbau: rueckzahlungen { "2026-10": { "<zweck>|<kategorie>": 12.5 } }, ausgaben und einnahmen { "2026-10": { "<zweck>": 30 } }
function getZweckSummen_() {
  var out = { rueckzahlungen: {}, ausgaben: {}, einnahmen: {} };
  var einst = einstellungenLesen_();
  if (einst.error) return out;
  var rueck = {}, fest = {};
  einst.rueckzahlungen.forEach(function (r) { rueck[String(r.zweck).trim().toLowerCase() + "|" + String(r.kategorie).trim().toLowerCase()] = true; });
  einst.zwecke.forEach(function (z) { if (z.betrag || z.frueher.length) fest[String(z.name).trim().toLowerCase()] = true; });
  ["Konto", "Paypal", "Kreditkarte", "Portemonnaie"].forEach(function (name) {
    var konto = kontoDaten_(name);
    if (!konto) return;
    var splitSpalte = name === "Portemonnaie" ? 9 : 8; // J bzw. I
    konto.zeilen.forEach(function (r) { // A=Datum, C=Zweck, D=Kategorie, E=Einnahme, F=Ausgabe
      var datum = r[0];
      if (!(datum instanceof Date)) return;
      var zweck = String(r[2]).trim().toLowerCase();
      var kat = String(r[3]).trim().toLowerCase();
      if (!zweck || kat === "transfer") return;
      var monatKey = datum.getFullYear() + "-" + (datum.getMonth() + 1);
      var ein = Number(r[4]) || 0;
      var aus = Number(r[5]) || 0;
      var mark = String(r[splitSpalte]).trim().toUpperCase();
      if (mark === "GETEILT") aus = aus / 2;
      else if (mark === "AUSGELEGT") aus = 0;
      if (ein > 0 && rueck[zweck + "|" + kat]) {
        var m = out.rueckzahlungen[monatKey] || (out.rueckzahlungen[monatKey] = {});
        m[zweck + "|" + kat] = (m[zweck + "|" + kat] || 0) + ein;
      }
      if (aus > 0 && fest[zweck]) {
        var a = out.ausgaben[monatKey] || (out.ausgaben[monatKey] = {});
        a[zweck] = Math.round(((a[zweck] || 0) + aus) * 100) / 100;
      }
      if (ein > 0 && fest[zweck]) {
        var e = out.einnahmen[monatKey] || (out.einnahmen[monatKey] = {});
        e[zweck] = Math.round(((e[zweck] || 0) + ein) * 100) / 100;
      }
    });
  });
  return out;
}

// Vermögen am Ende jedes Monats (für den Vermögensverlauf in der Auswertung, nur lesen).
// Rechnet rückwärts vom heutigen Gesamtstand (Blatt "Übersicht", wie getStats): Vermögen Ende Monat =
// Gesamt heute minus alle Änderungen danach. Die Änderung je Zeile steht in jedem Konto-Blatt in der Spalte
// "Haben aktuell" (Kopfzeile 7). So braucht das Skript keine Startbeträge, und Umbuchungen heben sich auf.
// Aufbau: { verlauf: [{ jahr: 2026, monat: 11, wert: 123.45 }, ...], fehlend: ["<Blatt>"] }
function getVermoegensVerlauf_() {
  var gesamt = Number(getStats().gesamt);
  if (!isFinite(gesamt)) return { verlauf: [], fehlend: ["Übersicht"] };
  var aenderung = {};  // "2026-11" -> Summe der Änderungen im Monat
  var fehlend = [];
  var erster = null;
  var heute = new Date();
  KONTEN_.forEach(function (name) {
    var konto = kontoDaten_(name);
    if (!konto) { fehlend.push(name); return; }
    if (!konto.zeilen.length) return;
    var sp = konto.kopf.indexOf("haben aktuell");
    if (sp === -1) { fehlend.push(name); return; }
    for (var i = 0; i < konto.zeilen.length; i++) {
      var d = datumAus_(konto.zeilen[i][0]);
      var v = Number(konto.zeilen[i][sp]);
      if (!d || !isFinite(v) || !v) continue;
      var key = d.getFullYear() * 12 + d.getMonth();
      aenderung[key] = (aenderung[key] || 0) + v;
      if (d <= heute && (erster === null || key < erster)) erster = key;
    }
  });
  if (erster === null) return { verlauf: [], fehlend: fehlend };
  var jetzt = heute.getFullYear() * 12 + heute.getMonth();
  // Änderungen nach dem letzten Monat (zum Beispiel Datum in der Zukunft) gleich abziehen
  var stand = gesamt;
  Object.keys(aenderung).forEach(function (k) { if (Number(k) > jetzt) stand -= aenderung[k]; });
  var verlauf = [];
  for (var m = jetzt; m >= erster; m--) {
    verlauf.push({ jahr: Math.floor(m / 12), monat: (m % 12) + 1, wert: Math.round(stand * 100) / 100 });
    stand -= aenderung[m] || 0;
  }
  verlauf.reverse();
  return { verlauf: verlauf, fehlend: fehlend };
}

// Spalte "monate" im Blatt "Einstellungen": in welchen Monaten ein fester Zweck fällig ist, zum Beispiel "9" oder "3, 9".
// Leer = jeden Monat.
function monateAus_(text) {
  var liste = [];
  String(text || "").split(/[,;\s]+/).forEach(function (t) {
    var n = Number(t);
    if (n >= 1 && n <= 12 && Math.floor(n) === n && liste.indexOf(n) === -1) liste.push(n);
  });
  return liste;
}

// Ein Konto-Blatt nur einmal je Aufruf lesen (Kopfzeile 7, Daten ab Zeile 8). Spart Zeit, weil
// Fixkosten, Rückzahlungen und Vermögensverlauf dieselben Blätter brauchen.
var kontoBlaetter_ = {};
function kontoDaten_(name) {
  if (kontoBlaetter_.hasOwnProperty(name)) return kontoBlaetter_[name];
  var blatt = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
  var daten = null;
  if (blatt) {
    var last = blatt.getLastRow();
    var spalten = Math.min(Math.max(blatt.getLastColumn(), 10), blatt.getMaxColumns());
    if (last >= 7) {
      var werte = blatt.getRange(7, 1, last - 6, spalten).getValues();
      daten = { kopf: werte[0].map(function (h) { return String(h).trim().toLowerCase(); }), zeilen: werte.slice(1) };
    } else {
      daten = { kopf: [], zeilen: [] };
    }
  }
  kontoBlaetter_[name] = daten;
  return daten;
}

// Datum aus einer Zelle: echtes Datum oder Text wie "09.07.2018"
function datumAus_(z) {
  if (z instanceof Date) return z;
  var t = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(String(z).trim());
  return t ? new Date(Number(t[3]), Number(t[2]) - 1, Number(t[1])) : null;
}

// Buchungen eines Monats oder Jahres aus dem Hilfsblatt "Alle Buchungen" (nur lesen), für "Letzte Buchungen"
// und "Größte Ausgaben" in der Auswertung. Ohne Umbuchungen (Kategorie "Transfer"). "aus" ist der eigene Anteil
// (GETEILT halb, AUSGELEGT 0), wie in "Analyse Monate". Spalten werden über ihre Namen in Zeile 1 gesucht.
function buchungenLesen_(data) {
  var jahr = Number(data.jahr);
  if (!(jahr >= 2000 && jahr <= 2100) || Math.floor(jahr) !== jahr) return { error: "eingabe", message: "Jahr ungültig" };
  var monat = data.monat ? String(data.monat) : "";
  if (monat && MONATE_.indexOf(monat) === -1) return { error: "eingabe", message: "Monat ungültig" };

  var blatt = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Alle Buchungen");
  if (!blatt) return { error: "blatt", message: "Blatt 'Alle Buchungen' fehlt (siehe Anleitung in den Projektdateien)." };
  var last = blatt.getLastRow();
  if (last < 2) return { buchungen: [] };
  var werte = blatt.getRange(1, 1, last, blatt.getLastColumn()).getValues();
  var kopf = werte[0].map(function (h) { return String(h).trim().toLowerCase(); });
  var sp = {};
  ["konto", "datum", "monat", "zweck", "kategorie", "einnahme", "ausgabe anteil", "geteilt", "jahr"].forEach(function (n) { sp[n] = kopf.indexOf(n); });
  if (sp.datum === -1 || sp.monat === -1 || sp.jahr === -1 || sp.kategorie === -1) {
    return { error: "blatt", message: "Im Blatt 'Alle Buchungen' fehlen Spalten in Zeile 1 (Datum, Monat, Kategorie, Jahr)." };
  }
  var zelle = function (z, n) { return sp[n] === -1 ? "" : z[sp[n]]; };
  var tz = Session.getScriptTimeZone();
  var aus = [];
  for (var i = 1; i < werte.length && aus.length < 2000; i++) {
    var z = werte[i];
    if (Number(zelle(z, "jahr")) !== jahr) continue;
    if (monat && String(zelle(z, "monat")).trim() !== monat) continue;
    var kat = String(zelle(z, "kategorie")).trim();
    if (kat.toLowerCase() === "transfer") continue;
    var ein = Number(zelle(z, "einnahme")) || 0;
    var ausg = Number(zelle(z, "ausgabe anteil")) || 0;
    if (!ein && !ausg) continue;
    var d = zelle(z, "datum");
    aus.push({
      datum: d instanceof Date ? Utilities.formatDate(d, tz, "yyyy-MM-dd") : String(d),
      konto: String(zelle(z, "konto")),
      zweck: String(zelle(z, "zweck")),
      kategorie: kat,
      ein: Math.round(ein * 100) / 100,
      aus: Math.round(ausg * 100) / 100,
      geteilt: String(zelle(z, "geteilt")).trim().toUpperCase() === "GETEILT"
    });
  }
  return { buchungen: aus };
}

// --- 4. BUCHUNGEN ---

// Macht aus Freitext einen sicheren Zellinhalt:
// Zeilenumbrüche weg, Länge begrenzt, keine Formeln (=, +, -, @ am Anfang)
function bereinigeText_(text, maxLaenge) {
  var t = String(text == null ? "" : text).replace(/[\r\n\t]+/g, " ").trim();
  if (t.length > maxLaenge) t = t.substring(0, maxLaenge);
  if (/^[=+\-@]/.test(t)) t = "'" + t;
  return t;
}

// Prüft alle Eingaben und liefert saubere Werte oder eine Fehlermeldung
function pruefeEingabe_(data) {
  var mode = String(data.mode || "");
  if (MODI_.indexOf(mode) === -1) return { fehler: "Ungültiger Buchungstyp" };

  var reiter = String(data.reiter || "").trim();
  if (KONTEN_.indexOf(reiter) === -1) return { fehler: "Ungültiges Konto" };

  var ziel = "";
  if (mode === "umbuchung") {
    ziel = String(data.ziel || "").trim();
    if (KONTEN_.indexOf(ziel) === -1) return { fehler: "Ungültiges Zielkonto" };
    if (ziel === reiter) return { fehler: "Quelle und Ziel sind gleich" };
  }

  var betrag = Number(data.betrag);
  if (!isFinite(betrag) || betrag <= 0 || betrag > 1000000) return { fehler: "Ungültiger Betrag" };
  betrag = Math.round(betrag * 100) / 100;

  // Datum mit 12:00 Uhr (Fix gegen Zeitzonen-Fehler)
  var datum = new Date();
  if (data.datum) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(data.datum));
    if (!m) return { fehler: "Ungültiges Datum" };
    datum = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12, 0, 0);
    if (datum.getMonth() !== Number(m[2]) - 1) return { fehler: "Ungültiges Datum" };
  }

  return {
    ok: {
      mode: mode,
      reiter: reiter,
      ziel: ziel,
      betrag: betrag,
      datum: datum,
      zweck: bereinigeText_(data.zweck || "Transfer", 100),
      kategorie: bereinigeText_(data.kategorie || "Allgemein", 40),
      split: data.split === true,
      ausgelegt: data.ausgelegt === true && data.split !== true
    }
  };
}

function buchungSpeichern_(data) {
  var pruefung = pruefeEingabe_(data);
  if (pruefung.fehler) return { error: "eingabe", message: pruefung.fehler };
  var b = pruefung.ok;

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var buchungsDatum = b.datum;
  var monatName = MONATE_[buchungsDatum.getMonth()];
  var vonName = b.reiter;
  var zielName = b.ziel;
  var betrag = b.betrag;

  var vonIstSpeziell = (vonName === "Muenzglas" || vonName === "Pfandbons");

  // --- LOGIK A: UMBUCHUNGEN ---
  if (b.mode === "umbuchung") {
    var vonSheet = ss.getSheetByName(vonName);
    var zielSheet = ss.getSheetByName(zielName);
    if (!vonSheet || !zielSheet) return { error: "blatt", message: "Blatt nicht gefunden" };

    var zielIstSpeziell = (zielName === "Muenzglas" || zielName === "Pfandbons");

    // 1. ABGANG (Quell-Reiter)
    var rowVon = getNextRow_(vonSheet);
    if (vonName === "Portemonnaie") {
      var rowDataV = [buchungsDatum, monatName, "Umbuchung -> " + zielName, "Transfer", 0, 0, zielIstSpeziell ? 0 : -betrag, zielIstSpeziell ? -betrag : 0];
      vonSheet.getRange(rowVon, 1, 1, 8).setValues([rowDataV]);
    } else if (vonIstSpeziell) {
      vonSheet.getRange(rowVon, 1, 1, 4).setValues([[buchungsDatum, monatName, 0, betrag]]);
    } else {
      vonSheet.getRange(rowVon, 1, 1, 7).setValues([[buchungsDatum, monatName, "Umbuchung -> " + zielName, "Transfer", 0, 0, -betrag]]);
    }

    // 2. ZUGANG (Ziel-Reiter)
    var rowZiel = getNextRow_(zielSheet);
    if (zielIstSpeziell) {
      zielSheet.getRange(rowZiel, 1, 1, 3).setValues([[buchungsDatum, monatName, betrag]]);
    } else if (zielName === "Portemonnaie") {
      var rowDataZ = [buchungsDatum, monatName, "Umbuchung von " + vonName, "Transfer", 0, 0, vonIstSpeziell ? 0 : betrag, vonIstSpeziell ? betrag : 0];
      zielSheet.getRange(rowZiel, 1, 1, 8).setValues([rowDataZ]);
    } else {
      zielSheet.getRange(rowZiel, 1, 1, 7).setValues([[buchungsDatum, monatName, "Umbuchung von " + vonName, "Transfer", 0, 0, betrag]]);
    }
  }

  // --- LOGIK B: NORMALE BUCHUNG (Ein/Aus) ---
  else {
    var targetSheet = ss.getSheetByName(vonName);
    if (!targetSheet) return { error: "blatt", message: "Blatt nicht gefunden" };

    var rowN = getNextRow_(targetSheet);
    if (vonIstSpeziell) {
      targetSheet.getRange(rowN, 1, 1, 4).setValues([[buchungsDatum, monatName, b.mode === "ein" ? betrag : 0, b.mode === "aus" ? betrag : 0]]);
    } else {
      // Grunddaten (A-F)
      targetSheet.getRange(rowN, 1, 1, 6).setValues([[buchungsDatum, monatName, b.zweck, b.kategorie, b.mode === "ein" ? betrag : 0, b.mode === "aus" ? betrag : 0]]);

      // Split-Markierung in die passende Spalte (Portemonnaie: J, sonst: I).
      // Ab 1.13.40: "AUSGELEGT" = selbst bezahlt, Geld kommt ganz zurück, zählt nicht als eigene Ausgabe.
      if (b.split || b.ausgelegt) {
        var targetCol = (vonName === "Portemonnaie") ? 10 : 9;
        targetSheet.getRange(rowN, targetCol).setValue(b.split ? "GETEILT" : "AUSGELEGT");
      }
    }
  }

  // Änderungen sofort schreiben, damit die Stände stimmen
  SpreadsheetApp.flush();
  return getStats();
}

// --- 5. HILFSFUNKTIONEN FÜRS SHEET ---

// Nächste freie Zeile (Daten beginnen ab Zeile 8)
function getNextRow_(sheet) {
  var last = sheet.getLastRow();
  if (last < 8) return 8;
  var vals = sheet.getRange(1, 1, last, 1).getValues();
  for (var i = vals.length - 1; i >= 0; i--) {
    if (vals[i][0] !== "") return Math.max(i + 2, 8);
  }
  return 8;
}

// Alle Kontostände in einem Rutsch lesen
function getStats() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheetUeber = ss.getSheetByName('Übersicht');
  if (!sheetUeber) throw new Error("Blatt 'Übersicht' nicht gefunden");
  var v = sheetUeber.getRange("B4:B10").getValues();
  return {
    gesamt: v[0][0] || 0,
    konto: v[1][0] || 0,
    paypal: v[2][0] || 0,
    kreditkarte: v[3][0] || 0,
    portemonnaie: v[4][0] || 0,
    muenzglas: v[5][0] || 0,
    pfandbons: v[6][0] || 0
  };
}
// --- 6. EINSTELLUNGEN (Zwecke, Kategorien, Rückzahlungen) ---

// Einmal im Editor ausführen: legt die Blätter "Einstellungen" und "SMS" mit Kopfzeile an.
// Vorhandene Blätter bleiben unverändert.
function einrichten() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  [[BLATT_EINST_, EINST_KOPF_], [BLATT_SMS_, SMS_KOPF_]].forEach(function (b) {
    if (ss.getSheetByName(b[0])) {
      Logger.log("Blatt '" + b[0] + "' gibt es schon. Nichts geändert.");
      return;
    }
    var blatt = ss.insertSheet(b[0]);
    blatt.getRange(1, 1, 1, b[1].length).setValues([b[1]]);
    blatt.setFrozenRows(1);
    Logger.log("Blatt '" + b[0] + "' angelegt.");
  });
}

// Liest das Blatt "Einstellungen". Zeilen mit unbekannter Liste werden übersprungen.
function einstellungenLesen_() {
  var blatt = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(BLATT_EINST_);
  if (!blatt) return { error: "blatt", message: "Blatt '" + BLATT_EINST_ + "' fehlt. Bitte im Editor einmal 'einrichten' ausführen." };

  var bereich = blatt.getDataRange();
  var text = bereich.getDisplayValues();
  var roh = bereich.getValues();
  var spalten = text[0].map(function (h) { return String(h).trim().toLowerCase(); });
  var sp = {};
  EINST_KOPF_.forEach(function (n) { sp[n] = spalten.indexOf(n); });
  if (sp.liste === -1 || sp.name === -1) {
    return { error: "blatt", message: "Im Blatt '" + BLATT_EINST_ + "' fehlen die Spalten 'liste' und 'name' in Zeile 1." };
  }
  var zelle = function (z, n) { return sp[n] === -1 ? "" : String(z[sp[n]]).trim(); };
  var betrag = function (i) {
    if (sp.betrag === -1) return null;
    var v = roh[i][sp.betrag];
    if (v === "" || v === null) return null;
    var n = typeof v === "number" ? v : Number(String(v).replace(",", "."));
    return isFinite(n) ? Math.round(n * 100) / 100 : null;
  };

  var aus = { zwecke: [], kategorien: [], rueckzahlungen: [], eigenanteile: {}, smsWoerter: [] };
  var frueher = {};  // ab 1.13.50: frühere Beträge je Zweck, [{ bis: "2026-12", betrag: 23.98 }]
  for (var i = 1; i < text.length && i <= 500; i++) {
    var z = text[i];
    var liste = zelle(z, "liste").toLowerCase();
    var name = zelle(z, "name");
    var kat = zelle(z, "kategorie");
    if (liste === "zweck" && name) aus.zwecke.push({ name: name, kategorie: kat, betrag: betrag(i), monate: monateAus_(zelle(z, "monate")) });
    else if (liste === "kategorie" && name) aus.kategorien.push(name);
    else if (liste === "rueckzahlung" && name && kat) aus.rueckzahlungen.push({ name: name, kategorie: kat, zweck: zelle(z, "zweck"), betrag: betrag(i) });
    else if (liste === "eigenanteil" && kat) aus.eigenanteile[kat] = betrag(i) || 0;
    else if (liste === "sms" && name) aus.smsWoerter.push({ name: name, zweck: zelle(z, "zweck"), kategorie: kat });
    else if (liste === "frueher" && name && einstBis_(zelle(z, "monate"))) {
      var f = einstKlein_(name);
      (frueher[f] = frueher[f] || []).push({ bis: einstBis_(zelle(z, "monate")), betrag: betrag(i) || 0 });
    }
  }
  // Der Zweck einer Rückzahlung steht auch bei den festen Zwecken (für die Auswahl beim Buchen): Dort zählt der Betrag nicht
  var rueckZwecke = {};
  aus.rueckzahlungen.forEach(function (r) { r.frueher = frueher[einstKlein_(r.zweck)] || []; rueckZwecke[einstKlein_(r.zweck)] = true; });
  aus.zwecke.forEach(function (z) { z.frueher = (!rueckZwecke[einstKlein_(z.name)] && frueher[einstKlein_(z.name)]) || []; });
  // Ab 1.13.34: Soll-Betrag je SMS-Wort (Betrag des Zwecks oder der Rückzahlung), damit die App bei gleichen Wörtern den passenden Zweck wählt
  var soll = {};
  var jetzt = einstMonat_(new Date().getFullYear() * 12 + new Date().getMonth());
  var heute = function (x) { return einstBetragAm_(x.betrag, x.frueher, jetzt); };
  aus.zwecke.forEach(function (z) { if (heute(z)) soll[z.name.toLowerCase()] = heute(z); });
  aus.rueckzahlungen.forEach(function (r) { if (r.zweck && heute(r)) soll[r.zweck.toLowerCase()] = heute(r); });
  aus.smsWoerter.forEach(function (w) { w.soll = soll[String(w.zweck).toLowerCase()] || null; });
  return aus;
}

// --- 6b. EINSTELLUNGEN IN DER APP BEARBEITEN (ab 1.13.21) ---
// Die App zeigt alle Zeilen des Blatts "Einstellungen" und kann eine Zeile neu anlegen, ändern oder löschen.
// Eine Zeile wird über ihre Nummer gefunden. Vor jeder Änderung prüft das Skript, ob die Zeile noch so aussieht,
// wie die App sie geladen hat (sonst wurde im Sheet inzwischen etwas verschoben oder geändert).

var EINST_LISTEN_ = ["zweck", "kategorie", "rueckzahlung", "eigenanteil", "sms"];

// --- Frühere Beträge (ab 1.13.50, Wunsch der Person, 22.12.2026: "gilt ab") ---
// Der Betrag eines Zwecks oder einer Rückzahlung ist immer der neueste. Ändert er sich "gilt ab" einem Monat, legt das
// Skript den alten Betrag als eigene Zeile ab: liste "frueher", name = Zweck, betrag = alter Betrag, monate = "bis 2026-12".
// 0 heißt: davor war nichts fällig. Diese Zeilen schreibt nur das Skript.

// "bis 2026-12" -> "2026-12", sonst ""
function einstBis_(text) {
  var t = /^bis (\d{4}-(0[1-9]|1[0-2]))$/.exec(String(text).trim());
  return t ? t[1] : "";
}

// Fortlaufender Monat (Jahr * 12 + Monat ab 0) -> "2026-12"
function einstMonat_(index) {
  return Math.floor(index / 12) + "-" + ("0" + ((index % 12) + 1)).slice(-2);
}

// Betrag in einem Monat: der frühere mit dem nächsten "bis", das den Monat noch einschließt, sonst der heutige
function einstBetragAm_(betrag, frueher, monat) {
  var passend = frueher.filter(function (f) { return f.bis >= monat; }).sort(function (a, c) { return a.bis < c.bis ? -1 : 1; })[0];
  return passend ? passend.betrag : (Number(betrag) || 0);
}

// Nach dem Speichern: frühere Beträge an neue Namen anpassen und bei "gilt ab" den alten Betrag ablegen.
// paare: [{ alt: alter Zweck, neu: neuer Zweck, kategorie, vorher: alter Betrag, nachher: neuer Betrag }]
function einstFrueherAbgleichen_(b, paare, giltAb) {
  var zeilen = (einstellungenListe_().zeilen || []).filter(function (z) { return z.liste === "frueher"; });
  var weg = [], neu = [];
  paare.forEach(function (p) {
    var eigene = zeilen.filter(function (z) { return einstKlein_(z.name) === einstKlein_(p.alt); });
    if (String(p.alt) !== String(p.neu)) eigene.forEach(function (z) { b.blatt.getRange(z.zeile, b.sp.name + 1).setValue(p.neu); });
    if (!giltAb || (Number(p.vorher) || 0) === (Number(p.nachher) || 0)) return;
    var t = giltAb.split("-");
    var bis = einstMonat_(Number(t[0]) * 12 + Number(t[1]) - 2);  // letzter Monat mit dem alten Betrag
    var alte = eigene.map(function (z) { return { bis: einstBis_(z.monate), betrag: z.betrag || 0, zeile: z.zeile }; });
    var davor = einstBetragAm_(p.vorher, alte, bis);
    alte.forEach(function (f) { if (f.bis >= bis) weg.push(f.zeile); });
    if (davor !== (Number(p.nachher) || 0)) neu.push({ name: p.neu, kategorie: p.kategorie, betrag: davor, monate: "bis " + bis });
  });
  neu.forEach(function (f) {
    var nr = b.blatt.getLastRow() + 1;
    if (nr > b.blatt.getMaxRows()) b.blatt.insertRowAfter(b.blatt.getMaxRows());
    var bereich = b.blatt.getRange(nr, 1, 1, b.breite);
    var werte = bereich.getValues()[0];
    var zeile = { liste: "frueher", name: f.name, kategorie: f.kategorie, betrag: f.betrag, zweck: "", monate: f.monate };
    EINST_KOPF_.forEach(function (n) { werte[b.sp[n]] = zeile[n]; });
    b.blatt.getRange(nr, b.sp.monate + 1).setNumberFormat("@");
    bereich.setValues([werte]);
  });
  weg.sort(function (a, c) { return c - a; }).forEach(function (nr) { b.blatt.deleteRow(nr); });
}

// Frühere Beträge löschen, deren Zweck es nicht mehr gibt (Posten gelöscht oder Person entfernt)
function einstFrueherAufraeumen_(b) {
  var alle = einstellungenListe_().zeilen || [];
  var da = {};
  alle.forEach(function (z) {
    if (z.liste === "zweck") da[einstKlein_(z.name)] = true;
    if (z.liste === "rueckzahlung") da[einstKlein_(z.zweck)] = true;
  });
  alle.filter(function (z) { return z.liste === "frueher" && !da[einstKlein_(z.name)]; })
    .map(function (z) { return z.zeile; }).sort(function (a, c) { return c - a; })
    .forEach(function (nr) { b.blatt.deleteRow(nr); });
}

// Öffnet das Blatt und sucht die Spalten. Für das Schreiben müssen alle sechs Spalten in Zeile 1 stehen.
function einstBlatt_(alleSpalten) {
  var blatt = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(BLATT_EINST_);
  if (!blatt) return { fehler: { error: "blatt", message: "Blatt '" + BLATT_EINST_ + "' fehlt. Bitte im Editor einmal 'einrichten' ausführen." } };
  var breite = Math.max(blatt.getLastColumn(), 1);
  var kopf = blatt.getRange(1, 1, 1, breite).getDisplayValues()[0].map(function (h) { return String(h).trim().toLowerCase(); });
  var sp = {};
  var fehlt = [];
  EINST_KOPF_.forEach(function (n) {
    sp[n] = kopf.indexOf(n);
    if (sp[n] === -1 && (alleSpalten || n === "liste" || n === "name")) fehlt.push(n);
  });
  if (fehlt.length) return { fehler: { error: "blatt", message: "Im Blatt '" + BLATT_EINST_ + "' fehlen in Zeile 1 die Spalten: " + fehlt.join(", ") + "." } };
  return { blatt: blatt, sp: sp, breite: breite };
}

// Eine Zeile als Objekt (Texte so, wie sie im Sheet zu sehen sind; Betrag als Zahl, wenn möglich)
function einstZeile_(sp, text, roh, nr) {
  var zelle = function (n) { return sp[n] === -1 ? "" : String(text[sp[n]]).trim(); };
  var betrag = null;
  var betragText = zelle("betrag");
  if (sp.betrag !== -1 && betragText !== "") {
    var v = roh[sp.betrag];
    var n = typeof v === "number" ? v : Number(String(v).replace(",", "."));
    betrag = isFinite(n) ? Math.round(n * 100) / 100 : null;
  }
  return {
    zeile: nr, liste: zelle("liste").toLowerCase(), name: zelle("name"), kategorie: zelle("kategorie"),
    betrag: betrag, betragText: betragText, zweck: zelle("zweck"), monate: zelle("monate")
  };
}

// Alle nicht leeren Zeilen (höchstens 500) mit ihrer Zeilennummer im Sheet
function einstellungenListe_() {
  var b = einstBlatt_(false);
  if (b.fehler) return b.fehler;
  var letzte = Math.min(b.blatt.getLastRow(), 501);
  var zeilen = [];
  if (letzte >= 2) {
    var bereich = b.blatt.getRange(2, 1, letzte - 1, b.breite);
    var text = bereich.getDisplayValues();
    var roh = bereich.getValues();
    for (var i = 0; i < text.length; i++) {
      var z = einstZeile_(b.sp, text[i], roh[i], i + 2);
      if (z.liste || z.name || z.kategorie || z.betragText || z.zweck || z.monate) zeilen.push(z);
    }
  }
  // giltAb: true zeigt der App, dass dieses Skript frühere Beträge ablegen kann (ab 1.13.50)
  return { zeilen: zeilen, giltAb: true, spalten: EINST_KOPF_.filter(function (n) { return b.sp[n] !== -1; }) };
}

// Prüft, ob die Zeile noch so aussieht wie beim Laden in der App (Art, Name, Kategorie, Zweck)
function einstPasst_(b, nr, alt) {
  if (!alt || typeof alt !== "object") return false;
  if (!(nr >= 2 && nr <= b.blatt.getLastRow() && Math.floor(nr) === nr)) return false;
  var bereich = b.blatt.getRange(nr, 1, 1, b.breite);
  var z = einstZeile_(b.sp, bereich.getDisplayValues()[0], bereich.getValues()[0], nr);
  return ["liste", "name", "kategorie", "zweck"].every(function (n) {
    var soll = String(alt[n] == null ? "" : alt[n]).trim();
    return (n === "liste" ? soll.toLowerCase() : soll) === z[n];
  });
}

var EINST_GEAENDERT_ = { error: "geaendert", message: "Diese Zeile wurde inzwischen im Sheet geändert oder verschoben. Bitte neu laden und nochmal versuchen." };

// Prüft einen Eintrag aus der App. Felder, die für die Art nicht zählen, werden leer geschrieben.
function einstPruefen_(e) {
  if (!e || typeof e !== "object") return { fehler: "Ungültiger Eintrag" };
  var liste = String(e.liste || "").trim().toLowerCase();
  if (EINST_LISTEN_.indexOf(liste) === -1) return { fehler: "Ungültige Art" };
  var mit = {
    name: liste !== "eigenanteil",
    kategorie: liste !== "kategorie",
    betrag: liste === "zweck" || liste === "eigenanteil" || liste === "rueckzahlung",  // Rückzahlung: Soll-Betrag (ab 1.13.34)
    zweck: liste === "rueckzahlung" || liste === "sms",
    monate: liste === "zweck"
  };
  var aus = { liste: liste, name: "", kategorie: "", betrag: "", zweck: "", monate: "" };
  if (mit.name) aus.name = bereinigeText_(e.name, 100);
  if (mit.kategorie) aus.kategorie = bereinigeText_(e.kategorie, 40);
  if (mit.zweck) aus.zweck = bereinigeText_(e.zweck, 100);
  if (mit.betrag && e.betrag !== null && e.betrag !== undefined && e.betrag !== "") {
    var n = Number(e.betrag);
    if (!isFinite(n) || n < 0 || n > 1000000) return { fehler: "Ungültiger Betrag" };
    aus.betrag = Math.round(n * 100) / 100;
  }
  if (mit.monate && e.monate) {
    if (!Array.isArray(e.monate) || e.monate.length > 12) return { fehler: "Ungültige Monate" };
    var m = monateAus_(e.monate.join(","));
    if (m.length !== e.monate.length) return { fehler: "Ungültige Monate" };
    aus.monate = m.sort(function (a, b) { return a - b; }).join(", ");
  }
  if (mit.name && !aus.name) return { fehler: "Bitte einen Namen eingeben." };
  if ((liste === "rueckzahlung" || liste === "eigenanteil") && !aus.kategorie) return { fehler: "Bitte eine Kategorie eingeben." };
  if (liste === "rueckzahlung" && !aus.zweck) return { fehler: "Bitte den Zweck der Rückzahlung eingeben." };
  if (liste === "eigenanteil" && aus.betrag === "") return { fehler: "Bitte einen Betrag eingeben." };
  // Ab 1.13.25: SMS-Suchwörter zum Zweck (nur bei festen Zwecken und Rückzahlungen, freiwillig)
  var woerter = null;
  if ((liste === "zweck" || liste === "rueckzahlung") && e.sms !== undefined) {
    if (!Array.isArray(e.sms) || e.sms.length > 20) return { fehler: "Ungültige SMS-Suchwörter" };
    woerter = [];
    e.sms.forEach(function (w) {
      var t = bereinigeText_(w, 100);
      if (t && woerter.map(einstKlein_).indexOf(einstKlein_(t)) === -1) woerter.push(t);
    });
  }
  // Ab 1.13.26: Eigenanteil gehört zur Kategorie (Feld "Dein Anteil", leer = keiner)
  var anteil = null;
  if (liste === "kategorie" && e.anteil !== undefined) {
    anteil = { wert: null };
    if (e.anteil !== null && e.anteil !== "") {
      var a = Number(e.anteil);
      if (!isFinite(a) || a < 0 || a > 1000000) return { fehler: "Ungültiger Anteil" };
      anteil.wert = Math.round(a * 100) / 100;
    }
  }
  // Ab 1.13.27: Wer zahlt von diesem festen Zweck zurück? (Namen, daraus werden Rückzahlungen)
  var personen = null;
  if (liste === "zweck" && e.personen !== undefined) {
    if (!Array.isArray(e.personen) || e.personen.length > 20) return { fehler: "Ungültige Personen" };
    personen = [];
    var personenSms = {};
    var personenBetrag = {};
    var fehlerSms = "";
    // Ab 1.13.32: je Person ein Objekt { name, sms: [...] } (eigene SMS-Suchwörter je Person); ein Text geht weiter (nur Name)
    e.personen.forEach(function (n) {
      var t = bereinigeText_(n && typeof n === "object" ? n.name : n, 60);
      if (!t || personen.map(einstKlein_).indexOf(einstKlein_(t)) !== -1) return;
      personen.push(t);
      // Ab 1.13.34: Soll-Betrag je Person (leer = keiner)
      if (n && typeof n === "object" && n.betrag !== undefined) {
        var sb = n.betrag === null || n.betrag === "" ? "" : Number(n.betrag);
        if (sb !== "" && (!isFinite(sb) || sb < 0 || sb > 1000000)) { fehlerSms = "Ungültiger Betrag bei " + t; return; }
        personenBetrag[einstKlein_(t)] = sb === "" ? "" : Math.round(sb * 100) / 100;
      }
      if (n && typeof n === "object" && n.sms !== undefined) {
        if (!Array.isArray(n.sms) || n.sms.length > 20) { fehlerSms = "Ungültige SMS-Suchwörter"; return; }
        var w = [];
        n.sms.forEach(function (x) {
          var wt = bereinigeText_(x, 100);
          if (wt && w.map(einstKlein_).indexOf(einstKlein_(wt)) === -1) w.push(wt);
        });
        personenSms[einstKlein_(t)] = w;
      }
    });
    if (fehlerSms) return { fehler: fehlerSms };
    if (personen.length && !aus.kategorie) return { fehler: "Für Rückzahlungen bitte eine Kategorie wählen." };
  }
  return { ok: aus, woerter: woerter, anteil: anteil, personen: personen, personenSms: personen ? personenSms : null, personenBetrag: personen ? personenBetrag : null };
}

// Gleiche Zeile schon da? (ohne die Zeile, die gerade geändert wird)
function einstDoppelt_(b, e, nr) {
  var schluessel = function (z) {
    var k = function (t) { return String(t).trim().toLowerCase(); };
    if (z.liste === "eigenanteil") return z.liste + "|" + k(z.kategorie);
    // Ab 1.13.28: dieselbe Person darf in einer Kategorie für mehrere Zwecke zurückzahlen (zum Beispiel Netflix und Spotify)
    if (z.liste === "rueckzahlung") return z.liste + "|" + k(z.name) + "|" + k(z.kategorie) + "|" + k(z.zweck);
    if (z.liste === "sms") return z.liste + "|" + k(z.name) + "|" + k(z.zweck);
    return z.liste + "|" + k(z.name);
  };
  var soll = schluessel({ liste: e.liste, name: String(e.name).replace(/^'/, ""), kategorie: String(e.kategorie).replace(/^'/, ""), zweck: String(e.zweck).replace(/^'/, "") });
  var alle = einstellungenListe_().zeilen || [];
  return alle.some(function (z) { return z.zeile !== nr && schluessel(z) === soll; });
}

function einstellungSpeichern_(data) {
  var b = einstBlatt_(true);
  if (b.fehler) return b.fehler;
  var p = einstPruefen_(data.eintrag);
  if (p.fehler) return { error: "eingabe", message: p.fehler };
  var e = p.ok;
  var nr = Number(data.zeile) || 0;
  if (nr && !einstPasst_(b, nr, data.alt)) return EINST_GEAENDERT_;
  // Ab 1.13.50: "gilt ab" (Monat "2027-01") für geänderte Beträge, leer = der neue Betrag gilt für alle Monate
  var giltAb = String((data.eintrag || {}).giltAb || "");
  if (giltAb && !/^20\d{2}-(0[1-9]|1[0-2])$/.test(giltAb)) return { error: "eingabe", message: "Ungültiger Monat bei „gilt ab“" };
  var warZeile = null, warPersonen = [];
  if (nr && (e.liste === "zweck" || e.liste === "rueckzahlung")) {
    var warAlle = einstellungenListe_().zeilen || [];
    warZeile = warAlle.filter(function (z) { return z.zeile === nr; })[0] || null;
    if (warZeile && warZeile.liste === "zweck") warPersonen = einstGehoert_(warAlle, warZeile.name);
  }
  if (einstDoppelt_(b, e, nr)) return { error: "doppelt", message: "Diesen Eintrag gibt es schon. Bitte den vorhandenen ändern." };

  if (!nr) {
    nr = b.blatt.getLastRow() + 1;
    if (nr > b.blatt.getMaxRows()) b.blatt.insertRowAfter(b.blatt.getMaxRows());
  }
  var bereich = b.blatt.getRange(nr, 1, 1, b.breite);
  var werte = bereich.getValues()[0];
  EINST_KOPF_.forEach(function (n) { werte[b.sp[n]] = e[n]; });
  // Monate als Text, damit "3, 9" nicht als Zahl gelesen wird
  b.blatt.getRange(nr, b.sp.monate + 1).setNumberFormat("@");
  bereich.setValues([werte]);
  if (e.liste === "rueckzahlung") einstZweckAbgleichen_(b, data.alt && data.alt.zweck, e);
  if (p.personen) {
    einstPersonenAbgleichen_(b, (data.alt || {}).name, e, p.personen);
    // SMS-Suchwörter je Person: gehören zum Zweck ihrer Rückzahlung („<Zweck> <Name>“)
    Object.keys(p.personenBetrag).forEach(function (name) {
      var r = einstGehoert_(einstellungenListe_().zeilen || [], e.name).filter(function (z) { return einstKlein_(z.name) === name; })[0];
      if (r) b.blatt.getRange(r.zeile, b.sp.betrag + 1).setValue(p.personenBetrag[name]);
    });
    Object.keys(p.personenSms).forEach(function (name) {
      var r = einstGehoert_(einstellungenListe_().zeilen || [], e.name).filter(function (z) { return einstKlein_(z.name) === name; })[0];
      if (r) einstSmsAbgleichen_(b, null, r.zweck, e.kategorie, p.personenSms[name]);
    });
  }
  // Ab 1.13.25: SMS-Suchwörter hängen am Zweck (fester Zweck oder Zweck der Rückzahlung)
  if (p.woerter) {
    var alt = data.alt || {};
    if (e.liste === "zweck") einstSmsAbgleichen_(b, alt.name, e.name, e.kategorie, p.woerter);
    if (e.liste === "rueckzahlung") einstSmsAbgleichen_(b, alt.zweck, e.zweck, e.kategorie, p.woerter);
  }
  if (p.anteil) einstAnteilAbgleichen_(b, (data.alt || {}).name, e.name, p.anteil.wert);
  if (warZeile && warZeile.liste === e.liste) {
    var paare = [e.liste === "zweck"
      ? { alt: warZeile.name, neu: e.name, kategorie: e.kategorie, vorher: warZeile.betrag, nachher: e.betrag }
      : { alt: warZeile.zweck, neu: e.zweck, kategorie: e.kategorie, vorher: warZeile.betrag, nachher: e.betrag }];
    if (p.personen) {
      einstGehoert_(einstellungenListe_().zeilen || [], e.name).forEach(function (z) {
        var war = warPersonen.filter(function (x) { return einstKlein_(x.name) === einstKlein_(z.name); })[0];
        paare.push({ alt: war ? war.zweck : z.zweck, neu: z.zweck, kategorie: e.kategorie, vorher: war ? war.betrag : 0, nachher: z.betrag });
      });
    }
    einstFrueherAbgleichen_(b, paare, giltAb);
    einstFrueherAufraeumen_(b);
  }
  analyseVergessen_();
  return einstellungenListe_();
}

// --- Ab 1.13.27: ein Formular je fester Posten (Wunsch der Person, 10.12.2026) ---
// Beim festen Zweck "Internet WG" stehen die Personen, die davon zurückzahlen. Jede Person ist eine Rückzahlung
// (Name, Kategorie des Zwecks, Zweck "Internet WG <Name>"). Zum Zweck gehören alle Rückzahlungen, deren Zweck mit
// "<Zweck> " beginnt; so passen auch alte Zeilen wie "Netflix Zuhause" für die Person "N. Zuhause".
function einstGehoert_(alle, zweckName) {
  var pre = einstKlein_(zweckName);
  if (!pre) return [];
  pre += " ";
  return alle.filter(function (z) { return z.liste === "rueckzahlung" && einstKlein_(z.zweck).indexOf(pre) === 0; });
}

// SMS-Suchwörter von einem Zweck auf einen anderen umhängen (beim Umbenennen)
function einstSmsUmhaengen_(b, alt, neu, kategorie) {
  (einstellungenListe_().zeilen || []).forEach(function (z) {
    if (z.liste !== "sms" || einstKlein_(z.zweck) !== einstKlein_(alt)) return;
    b.blatt.getRange(z.zeile, b.sp.zweck + 1).setValue(neu);
    b.blatt.getRange(z.zeile, b.sp.kategorie + 1).setValue(kategorie);
  });
}

function einstPersonenAbgleichen_(b, altName, e, personen) {
  var alle = einstellungenListe_().zeilen || [];
  var altPre = einstKlein_(altName || e.name) + " ";
  var gruppe = [];
  einstGehoert_(alle, altName || e.name).concat(einstGehoert_(alle, e.name)).forEach(function (z) {
    if (!gruppe.some(function (g) { return g.zeile === z.zeile; })) gruppe.push(z);
  });
  var namen = personen.map(einstKlein_);
  var bleiben = gruppe.filter(function (z) { return namen.indexOf(einstKlein_(z.name)) !== -1; });
  var weg = gruppe.filter(function (z) { return namen.indexOf(einstKlein_(z.name)) === -1; });
  var setze = function (zeile, zweck) {
    b.blatt.getRange(zeile, b.sp.zweck + 1).setValue(zweck);
    b.blatt.getRange(zeile, b.sp.kategorie + 1).setValue(e.kategorie);
  };

  // Vorhandene Personen: Zweck und Kategorie nachziehen (Zweck umbenannt oder Kategorie geändert)
  bleiben.forEach(function (z) {
    var alt = String(z.zweck).replace(/^'/, "").trim();
    var laenge = einstKlein_(alt).indexOf(altPre) === 0 ? altPre.length : einstKlein_(e.name).length + 1;
    var neu = e.name + " " + alt.substring(laenge);
    if (neu === alt && einstKlein_(z.kategorie) === einstKlein_(e.kategorie)) return;
    setze(z.zeile, neu);
    einstZweckAbgleichen_(b, alt, { zweck: neu, kategorie: e.kategorie });
    if (einstKlein_(neu) !== einstKlein_(alt)) einstSmsUmhaengen_(b, alt, neu, e.kategorie);
  });

  // Neue Personen: alte Rückzahlung ohne Zweck übernehmen oder neue Zeile anlegen
  personen.forEach(function (name) {
    if (bleiben.some(function (z) { return einstKlein_(z.name) === einstKlein_(name); })) return;
    var zweck = e.name + " " + name;
    var frei = (einstellungenListe_().zeilen || []).filter(function (z) {
      return z.liste === "rueckzahlung" && einstKlein_(z.name) === einstKlein_(name) && einstKlein_(z.kategorie) === einstKlein_(e.kategorie) && !z.zweck;
    })[0];
    if (frei) {
      setze(frei.zeile, zweck);
    } else {
      var nr = b.blatt.getLastRow() + 1;
      if (nr > b.blatt.getMaxRows()) b.blatt.insertRowAfter(b.blatt.getMaxRows());
      var bereich = b.blatt.getRange(nr, 1, 1, b.breite);
      var werte = bereich.getValues()[0];
      EINST_KOPF_.forEach(function (n) { werte[b.sp[n]] = ""; });
      werte[b.sp.liste] = "rueckzahlung";
      werte[b.sp.name] = name;
      werte[b.sp.kategorie] = e.kategorie;
      werte[b.sp.zweck] = zweck;
      bereich.setValues([werte]);
    }
    einstZweckAbgleichen_(b, "", { zweck: zweck, kategorie: e.kategorie });
  });

  // Entfernte Personen: Rückzahlung, ihr fester Zweck (ohne Betrag) und ihre SMS-Suchwörter fallen weg
  if (!weg.length) return;
  var wegZwecke = weg.map(function (z) { return einstKlein_(z.zweck); });
  var wegZeilen = weg.map(function (z) { return z.zeile; });
  var frisch = einstellungenListe_().zeilen || [];
  var nochGenutzt = function (zw) {
    return frisch.some(function (z) { return z.liste === "rueckzahlung" && einstKlein_(z.zweck) === zw && wegZeilen.indexOf(z.zeile) === -1; });
  };
  frisch.forEach(function (z) {
    var zw = z.liste === "zweck" ? einstKlein_(z.name) : z.liste === "sms" ? einstKlein_(z.zweck) : "";
    if (!zw || wegZwecke.indexOf(zw) === -1 || nochGenutzt(zw)) return;
    if (z.liste === "zweck" && z.betragText) return;
    if (wegZeilen.indexOf(z.zeile) === -1) wegZeilen.push(z.zeile);
  });
  wegZeilen.sort(function (a, c) { return c - a; }).forEach(function (nr) { b.blatt.deleteRow(nr); });
}

// SMS-Suchwörter eines Zwecks abgleichen: Zeilen "sms" mit diesem (oder dem alten) Zweck bekommen die Wörter aus der App.
// Fehlende Wörter kommen dazu (ein Wort, das schon zu einem anderen Zweck gehört, wird umgehängt), überzählige Zeilen werden gelöscht.
function einstSmsAbgleichen_(b, altZweck, zweck, kategorie, woerter) {
  var alle = einstellungenListe_().zeilen || [];
  var namen = [einstKlein_(zweck)];
  if (altZweck) namen.push(einstKlein_(altZweck));
  var offen = woerter.slice();
  var weg = [];
  var setze = function (z) {
    b.blatt.getRange(z.zeile, b.sp.zweck + 1).setValue(zweck);
    b.blatt.getRange(z.zeile, b.sp.kategorie + 1).setValue(kategorie);
  };
  alle.forEach(function (z) {
    if (z.liste !== "sms") return;
    // Ab 1.13.34 darf dasselbe Wort an mehreren Zwecken stehen: nur Zeilen dieses Zwecks (oder ohne Zweck) zählen hier
    if (z.zweck && namen.indexOf(einstKlein_(z.zweck)) === -1) return;
    var i = offen.map(einstKlein_).indexOf(einstKlein_(z.name));
    if (i !== -1) { setze(z); offen.splice(i, 1); }
    else if (namen.indexOf(einstKlein_(z.zweck)) !== -1) weg.push(z.zeile);
  });
  offen.forEach(function (w) {
    var nr = b.blatt.getLastRow() + 1;
    if (nr > b.blatt.getMaxRows()) b.blatt.insertRowAfter(b.blatt.getMaxRows());
    var bereich = b.blatt.getRange(nr, 1, 1, b.breite);
    var werte = bereich.getValues()[0];
    EINST_KOPF_.forEach(function (n) { werte[b.sp[n]] = ""; });
    werte[b.sp.liste] = "sms";
    werte[b.sp.name] = w;
    werte[b.sp.zweck] = zweck;
    werte[b.sp.kategorie] = kategorie;
    bereich.setValues([werte]);
  });
  weg.sort(function (a, c) { return c - a; }).forEach(function (nr) { b.blatt.deleteRow(nr); });
}

// Eigenanteil einer Kategorie abgleichen (ab 1.13.26): eine Zeile "eigenanteil" mit dieser (oder der alten) Kategorie.
// wert = null löscht sie. Doppelte Zeilen fallen weg.
function einstAnteilAbgleichen_(b, altName, name, wert) {
  var namen = [einstKlein_(name)];
  if (altName) namen.push(einstKlein_(altName));
  var treffer = (einstellungenListe_().zeilen || []).filter(function (z) {
    return z.liste === "eigenanteil" && namen.indexOf(einstKlein_(z.kategorie)) !== -1;
  });
  var weg = treffer.map(function (z) { return z.zeile; });
  if (wert !== null) {
    if (treffer.length) {
      var erste = weg.shift();
      b.blatt.getRange(erste, b.sp.kategorie + 1).setValue(name);
      b.blatt.getRange(erste, b.sp.betrag + 1).setValue(wert);
    } else {
      var nr = b.blatt.getLastRow() + 1;
      if (nr > b.blatt.getMaxRows()) b.blatt.insertRowAfter(b.blatt.getMaxRows());
      var bereich = b.blatt.getRange(nr, 1, 1, b.breite);
      var werte = bereich.getValues()[0];
      EINST_KOPF_.forEach(function (n) { werte[b.sp[n]] = ""; });
      werte[b.sp.liste] = "eigenanteil";
      werte[b.sp.kategorie] = name;
      werte[b.sp.betrag] = wert;
      bereich.setValues([werte]);
    }
  }
  weg.sort(function (a, c) { return c - a; }).forEach(function (nr) { b.blatt.deleteRow(nr); });
}

// SMS-Suchwörter eines Zwecks löschen (wenn der Zweck gelöscht wird)
function einstSmsLoeschen_(b, zweck) {
  var name = einstKlein_(zweck);
  (einstellungenListe_().zeilen || [])
    .filter(function (z) { return z.liste === "sms" && einstKlein_(z.zweck) === name; })
    .map(function (z) { return z.zeile; })
    .sort(function (a, c) { return c - a; })
    .forEach(function (nr) { b.blatt.deleteRow(nr); });
}

// Ab 1.13.24: Rückzahlung und fester Zweck gehören zusammen (Wunsch der Person, 10.12.2026).
// Die Person pflegt nur die Rückzahlung. Das Skript sorgt dafür, dass ihr Zweck auch als fester Zweck da ist
// (für die Auswahl beim Buchen), mit derselben Kategorie und ohne Betrag.
var einstKlein_ = function (t) { return String(t == null ? "" : t).replace(/^'/, "").trim().toLowerCase(); };

function einstZweckAbgleichen_(b, altZweck, e) {
  var alle = einstellungenListe_().zeilen || [];
  var neu = einstKlein_(e.zweck);
  var alt = einstKlein_(altZweck);
  var zweckZeile = function (name) { return alle.filter(function (z) { return z.liste === "zweck" && einstKlein_(z.name) === name; })[0]; };
  var vorhanden = zweckZeile(neu);
  if (vorhanden) {
    if (!vorhanden.betragText && einstKlein_(vorhanden.kategorie) !== einstKlein_(e.kategorie)) {
      b.blatt.getRange(vorhanden.zeile, b.sp.kategorie + 1).setValue(e.kategorie);
    }
    return;
  }
  // Zweck der Rückzahlung umbenannt: den alten festen Zweck mit umbenennen, wenn ihn keine andere Rückzahlung braucht
  var alteZeile = alt && alt !== neu ? zweckZeile(alt) : null;
  var andere = alle.some(function (z) { return z.liste === "rueckzahlung" && einstKlein_(z.zweck) === alt; });
  if (alteZeile && !andere && !alteZeile.betragText) {
    b.blatt.getRange(alteZeile.zeile, b.sp.name + 1).setValue(e.zweck);
    b.blatt.getRange(alteZeile.zeile, b.sp.kategorie + 1).setValue(e.kategorie);
    return;
  }
  var nr = b.blatt.getLastRow() + 1;
  if (nr > b.blatt.getMaxRows()) b.blatt.insertRowAfter(b.blatt.getMaxRows());
  var bereich = b.blatt.getRange(nr, 1, 1, b.breite);
  var werte = bereich.getValues()[0];
  EINST_KOPF_.forEach(function (n) { werte[b.sp[n]] = ""; });
  werte[b.sp.liste] = "zweck";
  werte[b.sp.name] = e.zweck;
  werte[b.sp.kategorie] = e.kategorie;
  bereich.setValues([werte]);
}

function einstellungLoeschen_(data) {
  var b = einstBlatt_(false);
  if (b.fehler) return b.fehler;
  var nr = Number(data.zeile) || 0;
  if (!einstPasst_(b, nr, data.alt)) return EINST_GEAENDERT_;
  b.blatt.deleteRow(nr);
  // Rückzahlung gelöscht: ihren festen Zweck mit löschen, wenn ihn keine andere Rückzahlung braucht und er keinen Betrag hat
  if (einstKlein_(data.alt.liste) === "rueckzahlung" && data.alt.zweck) {
    var zweck = einstKlein_(data.alt.zweck);
    var alle = einstellungenListe_().zeilen || [];
    var andere = alle.some(function (z) { return z.liste === "rueckzahlung" && einstKlein_(z.zweck) === zweck; });
    var zeile = alle.filter(function (z) { return z.liste === "zweck" && einstKlein_(z.name) === zweck && !z.betragText; })[0];
    if (zeile && !andere) b.blatt.deleteRow(zeile.zeile);
    if (!andere) einstSmsLoeschen_(b, data.alt.zweck);
  }
  // Kategorie gelöscht: ihren Eigenanteil mit löschen (ab 1.13.26)
  if (einstKlein_(data.alt.liste) === "kategorie" && data.alt.name) einstAnteilAbgleichen_(b, null, data.alt.name, null);
  // Fester Zweck gelöscht: seine SMS-Suchwörter mit löschen, wenn keine Rückzahlung diesen Zweck nutzt
  if (einstKlein_(data.alt.liste) === "zweck" && data.alt.name) {
    var name = einstKlein_(data.alt.name);
    var genutzt = (einstellungenListe_().zeilen || []).some(function (z) { return z.liste === "rueckzahlung" && einstKlein_(z.zweck) === name; });
    if (!genutzt) einstSmsLoeschen_(b, data.alt.name);
    // Ab 1.13.27: seine Rückzahlungen (Personen) mit löschen
    einstPersonenAbgleichen_(b, null, { name: String(data.alt.name), kategorie: String(data.alt.kategorie || "") }, []);
  }
  einstFrueherAufraeumen_(b);
  analyseVergessen_();
  return einstellungenListe_();
}

// --- 7. KONTOWECKER-SMS (Etappe 9) ---

// Einmal im Editor ausführen: erzeugt einen neuen, zufälligen SMS_SCHLUESSEL und zeigt ihn im Protokoll.
// Ein alter Schlüssel gilt danach nicht mehr. Den Schlüssel nur in die Weiterleitungs-App eintragen, nie ins Repo.
function smsSchluesselErzeugen() {
  var schluessel = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, "");
  PropertiesService.getScriptProperties().setProperty("SMS_SCHLUESSEL", schluessel);
  Logger.log("Neuer SMS_SCHLUESSEL (in die Weiterleitungs-App kopieren): " + schluessel);
}

// Prüft den SMS-Schlüssel. Bewusst ohne Sperre nach Fehlversuchen: Der Schlüssel hat 64 zufällige Zeichen und ist
// nicht zu erraten. Eine Sperre würde nur Fremden erlauben, echte SMS zu blockieren (das Skript antwortet der
// Weiterleitungs-App immer mit "erfolgreich", sie würde es nicht nochmal versuchen).
function pruefeSmsSchluessel_(schluessel) {
  var soll = PropertiesService.getScriptProperties().getProperty("SMS_SCHLUESSEL");
  if (!soll) return "fehlt";
  return String(schluessel || "") === soll ? "ok" : "falsch";
}

// Sucht die Spalten des Blatts "SMS" über die Kopfzeile
function smsSpalten_(blatt) {
  var kopf = blatt.getRange(1, 1, 1, blatt.getLastColumn()).getValues()[0]
    .map(function (h) { return String(h).trim().toLowerCase(); });
  var sp = {};
  for (var i = 0; i < SMS_KOPF_.length; i++) {
    sp[SMS_KOPF_[i]] = kopf.indexOf(SMS_KOPF_[i]);
    if (sp[SMS_KOPF_[i]] === -1) return null;
  }
  sp.breite = kopf.length;
  return sp;
}

// Teilt eine SMS mit mehreren Umsatz-Zeilen in einen Text je Umsatz. Umsatz-Zeile: „<Text>: <Betrag> EUR“ ohne „Saldo“.
// Mit nur einem (oder keinem) Umsatz bleibt der Text, wie er ist.
function smsTeile_(text) {
  var zeilen = text.split(" | ");
  var istUmsatz = function (z) { return !/saldo/i.test(z) && /:\s*[-−+]?\s*(\d{1,3}(\.\d{3})+|\d+),\d{2}\s*(EUR|€)/i.test(z); };
  var umsaetze = [];
  zeilen.forEach(function (z, i) { if (istUmsatz(z)) umsaetze.push(i); });
  if (umsaetze.length < 2) return [text];
  return umsaetze.map(function (nr, n) {
    var rest = zeilen.filter(function (z, i) { return i === nr || umsaetze.indexOf(i) === -1; });
    return "Teil " + (n + 1) + "/" + umsaetze.length + " | " + rest.join(" | ");
  });
}

// Legt eine Kontowecker-SMS als "offen" ab. Antwortet nur mit ok oder Fehler, nie mit Daten.
function smsAnnehmen_(data) {
  var status = pruefeSmsSchluessel_(data.schluessel);
  if (status === "fehlt") return { error: "schluessel", message: "SMS_SCHLUESSEL fehlt" };
  if (status !== "ok") return { error: "schluessel", message: "Schlüssel falsch" };

  // Zeilen der SMS mit " | " trennen, damit die App sie später wiederfindet; danach wie jeder Text schützen
  var text = bereinigeText_(String(data.text == null ? "" : data.text).replace(/\s*[\r\n]+\s*/g, " | "), 640);
  var absender = bereinigeText_(data.von, 40);
  if (!text) return { error: "eingabe", message: "Text fehlt" };

  var zeit = Number(data.zeit);
  var jetzt = new Date();
  var gesendet = (isFinite(zeit) && zeit > 0) ? new Date(zeit) : jetzt;
  if (isNaN(gesendet.getTime()) || Math.abs(gesendet.getTime() - jetzt.getTime()) > 400 * 86400000) gesendet = jetzt;

  var summe = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,
    absender + "|" + String(data.zeit) + "|" + text, Utilities.Charset.UTF_8)
    .map(function (b) { return ("0" + (b & 255).toString(16)).slice(-2); }).join("");
  summe = "s" + summe;  // Buchstabe davor, damit das Sheet die Prüfsumme nie als Zahl liest

  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return { error: "ausgelastet", message: "Script ausgelastet" };
  try {
    var blatt = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(BLATT_SMS_);
    if (!blatt) return { error: "blatt", message: "Blatt 'SMS' fehlt. Bitte im Editor einmal 'einrichten' ausführen." };
    var sp = smsSpalten_(blatt);
    if (!sp) return { error: "blatt", message: "Im Blatt 'SMS' fehlen Spalten in Zeile 1." };

    // Doppelte SMS (die Weiterleitungs-App versucht es bei Fehlern neu): in den letzten 500 Zeilen suchen
    var letzte = blatt.getLastRow();
    if (letzte >= 2) {
      var ab = Math.max(2, letzte - 499);
      var summen = blatt.getRange(ab, sp.pruefsumme + 1, letzte - ab + 1, 1).getValues();
      for (var i = 0; i < summen.length; i++) {
        var alt = String(summen[i][0]);
        if (alt === summe || alt.indexOf(summe + "-") === 0) return { ok: true };
      }
    }

    // Höchstens SMS_PRO_TAG_ SMS am Tag
    var cache = CacheService.getScriptCache();
    var tagKey = "sms_tag_" + Utilities.formatDate(jetzt, Session.getScriptTimeZone(), "yyyyMMdd");
    var anzahl = Number(cache.get(tagKey) || 0);
    if (anzahl >= SMS_PRO_TAG_) return { error: "grenze", message: "Zu viele SMS heute" };

    // Eine SMS kann mehrere Umsätze enthalten (mehrere Zeilen „…: Betrag EUR“). Dann eine Zeile je Umsatz,
    // damit jeder einzeln gebucht wird. Jede Zeile behält die übrigen Zeilen der SMS (Kopf, Saldo), aber nur ihren Umsatz.
    var teile = smsTeile_(text);
    var zeilen = teile.map(function (teilText, n) {
      var zeile = [];
      for (var k = 0; k < sp.breite; k++) zeile.push("");
      zeile[sp.id] = Utilities.getUuid();
      zeile[sp.empfangen_am] = jetzt;
      zeile[sp.gesendet_am] = gesendet;
      zeile[sp.absender] = absender;
      zeile[sp.text] = teilText;
      zeile[sp.pruefsumme] = teile.length > 1 ? summe + "-" + (n + 1) : summe;
      zeile[sp.status] = "offen";
      return zeile;
    });
    blatt.getRange(letzte + 1, 1, zeilen.length, sp.breite).setValues(zeilen);
    SpreadsheetApp.flush();
    cache.put(tagKey, String(anzahl + 1), 86400);
    return { ok: true };
  } finally {
    lock.releaseLock();
  }
}

// Führt eine Änderung mit Sperre aus (nur ein Schreibzugriff gleichzeitig)
function mitSperre_(fn) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return { error: "ausgelastet", message: "Script ausgelastet. Bitte gleich nochmal versuchen." };
  try {
    return fn();
  } finally {
    lock.releaseLock();
  }
}

// Offene SMS für die App (nur mit Passwort): Kennung, Datum der SMS (JJJJ-MM-TT) und Text, älteste zuerst
function smsListe_() {
  var blatt = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(BLATT_SMS_);
  if (!blatt) return { offen: [] };
  var sp = smsSpalten_(blatt);
  if (!sp) return { error: "blatt", message: "Im Blatt 'SMS' fehlen Spalten in Zeile 1." };
  var letzte = blatt.getLastRow();
  if (letzte < 2) return { offen: [] };
  var werte = blatt.getRange(2, 1, letzte - 1, sp.breite).getValues();
  var zone = Session.getScriptTimeZone();
  var offen = [];
  for (var i = 0; i < werte.length && offen.length < 100; i++) {
    var z = werte[i];
    if (String(z[sp.status]) !== "offen") continue;
    var d = z[sp.gesendet_am] instanceof Date ? z[sp.gesendet_am] : (z[sp.empfangen_am] instanceof Date ? z[sp.empfangen_am] : new Date());
    offen.push({ id: String(z[sp.id]), datum: Utilities.formatDate(d, zone, "yyyy-MM-dd"), text: String(z[sp.text]) });
  }
  return { offen: offen };
}

// Sucht eine offene SMS über ihre Kennung. Liefert { blatt, sp, zeile } oder { fehler }
function smsFinden_(id) {
  var kennung = String(id || "");
  if (!/^[0-9a-f-]{36}$/.test(kennung)) return { fehler: { error: "eingabe", message: "Ungültige SMS" } };
  var blatt = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(BLATT_SMS_);
  if (!blatt) return { fehler: { error: "blatt", message: "Blatt 'SMS' fehlt" } };
  var sp = smsSpalten_(blatt);
  if (!sp) return { fehler: { error: "blatt", message: "Im Blatt 'SMS' fehlen Spalten in Zeile 1." } };
  var letzte = blatt.getLastRow();
  if (letzte >= 2) {
    var ids = blatt.getRange(2, sp.id + 1, letzte - 1, 1).getValues();
    for (var i = 0; i < ids.length; i++) {
      if (String(ids[i][0]) !== kennung) continue;
      var zeile = i + 2;
      if (String(blatt.getRange(zeile, sp.status + 1).getValue()) !== "offen") {
        return { fehler: { error: "erledigt", message: "Diese SMS ist schon erledigt. Bitte neu laden." } };
      }
      return { blatt: blatt, sp: sp, zeile: zeile };
    }
  }
  return { fehler: { error: "erledigt", message: "Diese SMS gibt es nicht mehr. Bitte neu laden." } };
}

// Setzt den Status und löscht Text und Absender (Entscheidung der Person: nach der Zuordnung nicht aufheben)
function smsAbschliessen_(sms, status) {
  var b = sms.blatt, sp = sms.sp, z = sms.zeile;
  b.getRange(z, sp.status + 1).setValue(status);
  b.getRange(z, sp.erledigt_am + 1).setValue(new Date());
  b.getRange(z, sp.text + 1).setValue("");
  b.getRange(z, sp.absender + 1).setValue("");
  SpreadsheetApp.flush();
}

// SMS verwerfen (ohne Buchung)
function smsErledigt_(id) {
  var sms = smsFinden_(id);
  if (sms.fehler) return sms.fehler;
  smsAbschliessen_(sms, "verworfen");
  return { ok: true };
}

// --- WIDGET (Etappe 18, siehe docs/PLAN-ETAPPE-18.md) ---

// Einmal im Editor ausführen: erzeugt einen neuen, zufälligen WIDGET_SCHLUESSEL und zeigt ihn im Protokoll.
// Ein alter Schlüssel gilt danach nicht mehr. Den Schlüssel nur in die Widget-App eintragen, nie ins Repo.
function widgetSchluesselErzeugen() {
  var schluessel = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, "");
  PropertiesService.getScriptProperties().setProperty("WIDGET_SCHLUESSEL", schluessel);
  Logger.log("Neuer WIDGET_SCHLUESSEL (in die Widget-App kopieren): " + schluessel);
}

// Prüft den Widget-Schlüssel. Bewusst ohne Sperre nach Fehlversuchen (wie beim SMS-Schlüssel).
// Ein falscher Schlüssel zählt nie als Fehlversuch beim Passwort.
function pruefeWidgetSchluessel_(schluessel) {
  var soll = PropertiesService.getScriptProperties().getProperty("WIDGET_SCHLUESSEL");
  if (!soll) return "fehlt";
  return String(schluessel || "") === soll ? "ok" : "falsch";
}

// Antwort für die Widget-App: { ok, offen } = Zahl der SMS mit Status "offen". Liest nur die Spalte "status".
function widgetAntwort_(data) {
  var status = pruefeWidgetSchluessel_(data.schluessel);
  if (status !== "ok") {
    console.warn("Widget abgelehnt: " + (status === "fehlt" ? "Schlüssel fehlt" : "Schlüssel falsch"));
    return { error: "schluessel", message: status === "fehlt" ? "WIDGET_SCHLUESSEL fehlt" : "Schlüssel falsch" };
  }
  try {
    var blatt = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(BLATT_SMS_);
    if (!blatt) return { ok: true, offen: 0 };
    var sp = smsSpalten_(blatt);
    if (!sp) return { error: "blatt", message: "Im Blatt 'SMS' fehlen Spalten in Zeile 1." };
    var letzte = blatt.getLastRow();
    if (letzte < 2) return { ok: true, offen: 0 };
    var offen = 0;
    blatt.getRange(2, sp.status + 1, letzte - 1, 1).getValues().forEach(function (z) {
      if (String(z[0]) === "offen") offen++;
    });
    return { ok: true, offen: offen };
  } catch (err) {
    return { error: "server", message: "Fehler beim Lesen" };
  }
}
