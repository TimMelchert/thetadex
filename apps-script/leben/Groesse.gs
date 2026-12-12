// =====================================================
// LEBEN – Größe aus der Notiz in die Spalte „groesse“ übernehmen (ab 1.13.36, einmalig)
// Eigene Datei neben Code.gs im selben Apps-Script-Projekt (sie nutzt dessen Hilfsfunktionen).
// Die App ruft diese Funktionen nie auf. Die Person startet sie selbst im Editor:
//   1. groessePruefen     – ändert nichts, schreibt nur ins Protokoll, was übernommen würde.
//   2. groesseUebernehmen – schreibt die Größe in „groesse“ und nimmt „Größe …“ aus der Notiz.
// Übernommen wird nur, wo es klar ist: genau einmal „Größe X“ in der Notiz, X ist ein Wort
// (zum Beispiel XL, 42, W36/L34, 45–47), danach höchstens eine Klammer, dann Komma, Punkt oder Ende.
// Unklares (zum Beispiel „Größe XL oder XXL“, „Größe L und XL“) bleibt in der Notiz, die Spalte bleibt leer.
// Zeilen, in denen „groesse“ schon gefüllt ist, bleiben unverändert. Gelöschte Zeilen auch.
// =====================================================

// Findet „Größe X“ am Anfang der Notiz oder nach Komma, Semikolon oder Punkt
var GROESSE_MUSTER_ = /(^|[,;.]\s*)Größe:?\s+([^\s,;.()]+(?:\.[^\s,;.()]+)*(?:\s*\([^()]*\))?)\s*(?=$|[,;.])/gi;

function groessePruefen() {
  groesseLauf_(false);
}

function groesseUebernehmen() {
  var sperre = LockService.getScriptLock();
  if (!sperre.tryLock(20000)) {
    Logger.log("Script ausgelastet. Bitte gleich nochmal starten.");
    return;
  }
  try {
    groesseLauf_(true);
  } finally {
    sperre.releaseLock();
  }
}

// Liefert { groesse, rest } oder null, wenn die Notiz keine eindeutige Größe hat
function groesseAusNotiz_(notiz) {
  var text = String(notiz == null ? "" : notiz);
  var treffer = [];
  var m;
  GROESSE_MUSTER_.lastIndex = 0;
  while ((m = GROESSE_MUSTER_.exec(text)) !== null) treffer.push(m);
  if (treffer.length !== 1) return null;
  var t = treffer[0];
  var groesse = t[2].trim();
  if (!groesse || groesse.length > MAX_.groesse) return null;
  // Größe samt Trenner davor herausnehmen; steht sie ganz vorne, den Trenner danach
  var vorne = text.substring(0, t.index);
  var hinten = text.substring(t.index + t[0].length);
  if (!vorne.trim()) hinten = hinten.replace(/^\s*[,;.]\s*/, "");
  return { groesse: groesse, rest: (vorne + hinten).replace(/\s+/g, " ").trim() };
}

function groesseLauf_(schreiben) {
  var sheet = blatt_(BLATT_BESITZ_);
  var sp = spalten_(sheet);
  if (sp.groesse == null) {
    Logger.log("Spalte groesse fehlt. Bitte zuerst 'einrichten' ausführen.");
    return;
  }
  var alle = zeilen_(sheet);
  var uebernommen = 0, unklar = [];
  alle.forEach(function (z, i) {
    if (istWahr_(zelle_(z, sp, "geloescht"))) return;
    if (String(zelle_(z, sp, "groesse")).trim()) return;
    var notiz = ohneSchutz_(zelle_(z, sp, "notiz"));
    if (!/Größe/i.test(notiz)) return;
    var name = ohneSchutz_(zelle_(z, sp, "name"));
    var g = groesseAusNotiz_(notiz);
    if (!g) {
      unklar.push(name + ": " + notiz);
      return;
    }
    uebernommen++;
    Logger.log((schreiben ? "Übernommen: " : "Würde übernehmen: ") + name + " → Größe „" + g.groesse + "“, Notiz danach „" + g.rest + "“");
    if (!schreiben) return;
    var nr = i + 2;
    sheet.getRange(nr, sp.groesse + 1).setValue(bereinigeText_(g.groesse, MAX_.groesse));
    sheet.getRange(nr, sp.notiz + 1).setValue(bereinigeText_(g.rest, MAX_.notiz));
    // Neuer Stempel: Ein Gerät mit der alten Liste kann die alte Notiz dann nicht zurückschreiben
    sheet.getRange(nr, sp.geaendert_am + 1).setValue(jetzt_(z[sp.geaendert_am]));
  });
  Logger.log((schreiben ? "Fertig. Übernommen: " : "Nur geprüft, nichts geändert. Würde übernehmen: ") + uebernommen);
  if (unklar.length) {
    Logger.log("Nicht eindeutig, bleibt in der Notiz (" + unklar.length + "):");
    unklar.forEach(function (t) { Logger.log("  " + t); });
  }
}
