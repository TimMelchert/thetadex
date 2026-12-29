# STAND – Thetadex

**Diese Datei ist die Haupt-Doku für den Agenten:** Arbeitsregeln, Aufbau, aktueller Stand, Festlegungen und Pläne.
Lies sie zuerst, bei jeder Aufgabe. Der Rückblick (was wann gebaut wurde) steht in `docs/GESCHICHTE.md`; die liest du nur bei Bedarf (Entscheidung der Person, 16.11.2026). `CLAUDE.md` im Hauptordner zeigt nur hierher.
Für eine neue Etappe kommt ein eigener Plan dazu (`docs/PLAN-ETAPPE-<n>.md`); am Ende der Etappe wird er hier eingearbeitet und gelöscht.

- Version der App: **1.14.13** (gleich in `js/config.js` und `sw.js`: beide Dateien prüfen; die Dateien gibt es ab Schritt 0.1)
- Repo: https://github.com/TimMelchert/thetadex (öffentlich)
- Seite (App): https://timmelchert.github.io/thetadex/
- Etappe 2 „Bestehendes umziehen“ ist fertig (30.10.2026). Der Umstieg von den alten Apps ist erledigt (1.11.2026).
- Etappe 3 „Besitz“ ist fertig (30.10.2026).
- Etappe 4 „Einkauf und Essen“ ist fertig (30.10.2026).
- Etappe 5 „Uni“ ist fertig (31.10.2026). Festlegungen in 4 („Uni, Sheet ‚Gemeinsam‘“).
- Etappe 6 „Pen & Paper“ (DSA und DnD) ist fertig (1.11.2026). Festlegungen in 4 („Pen & Paper, Sheet ‚DSA‘“).
- Etappe 7 „Umstieg und Aufräumen“ ist fertig (1.11.2026). Die alten Apps sind abgelöst.
- Etappe 8 „Prüfen und Version 1.0.0“ ist fertig (1.11.2026): Berichte in den Projektdateien (`pruefung/`), Version 1.0.0.
- Etappe 9 „Kontowecker“ ist fertig (1.11.2026): Kontowecker-SMS kommen von selbst ins Finanz-Sheet, Festlegungen in 4 („Kontowecker“).
- Etappe 10 „Visitenkarte“ ist fertig (4.11.2026): Festlegungen in 4 („Visitenkarte“).
- Etappe 11 „Rezepte“ ist fertig (7.11.2026): Festlegungen in 4 („Einkauf, Sheet ‚Gemeinsam‘“, Abschnitt Rezepte). 
- Etappe 12 „Entschlacken“ (1.3.28 bis 1.4.0, Abschluss ist 1.4.0: Entscheidung der Person, 16.11.2026) ist fertig (16.11.2026): Bericht `pruefung/entschlacken-bericht.md` in den Projektdateien, Schritte 12.1 bis 12.4 (Pull Requests #105 bis #108).
- Etappe 13 „Herbarium“ (1.5.x) ist fertig (22.11.2026): Reiter Herbarium mit Karteikarten (ab 1.13.68 eigener Reiter Karteikarten), Festlegungen in 4 („Herbarium“), Prüfung `pruefung/etappe-13-herbarium-bericht.md` in den Projektdateien.
- Etappe 14 „Bucket List“ (1.6.x) ist fertig (29.11.2026): Reiter Bucket List mit weiteren Listen als Unterreiter, Partner*in darf alles. Festlegungen in 4 („Bucket List“), Prüfung `pruefung/etappe-14-bucket-list-bericht.md` in den Projektdateien.
- Etappe 15 „Packlisten“ (1.7.x) ist fertig (23.11.2026): Reiter Packlisten mit Zähler „Nutzungen“, Festlegungen in 4 („Packlisten“), Prüfung `pruefung/etappe-15-packlisten-bericht.md` in den Projektdateien.
- Etappe 16 „Projekte“ (1.8.x) ist fertig (23.11.2026): Reiter Projekte, neue Reihenfolge der Leiste mit Knopf Start, Partner*in schreibt überall in „Gemeinsam“. Festlegungen in 4 („Projekte“), Prüfung `pruefung/etappe-16-projekte-bericht.md` in den Projektdateien.
- Etappe 17 „Bingo“ (1.9.x) ist fertig (26.11.2026): Jahres-Vorsatz-Bingo als Unterreiter im Reiter Projekte, Bilder klein im Sheet, laufendes Jahr im Gerät. Festlegungen in 4 („Projekte“, Unterpunkt „Bingo“), Prüfung `pruefung/etappe-17-bingo-bericht.md` in den Projektdateien.
- Etappe 18 „Widget“ (1.10.x) ist geplant: Plan `docs/PLAN-ETAPPE-18.md` (eigene kleine Android-App mit Widget und Overlay am Abend, Skripte melden nur ja/nein und eine Zahl). Schritt 18.1 (Aktion `widget` in den Skripten Tracking und Finanzen) ist gebaut, nächster Schritt: 18.2 (Widget-App).
- Etappe 19 „Bollerwagen“ ist noch offen (Nummer frei gehalten, Hinweis der Person, 29.11.2026).
- Etappe 20 „Aktivismus“ (1.12.x) ist fertig (4.12.2026): Reiter Aktivismus mit Uploadplan als Board (eine Reihe je Kanal), eigener Bereich auf der Startseite; Plan und Texte schreibt ein anderes Claude-Projekt der Person direkt ins Sheet „Aktivismus“. Festlegungen in 4 („Aktivismus“), Prüfung `pruefung/etappe-20-aktivismus-bericht.md` in den Projektdateien.
- Etappe 21 „Traumtagebuch“ (1.13.x) ist fertig (4.12.2026): Reiter Traumtagebuch mit Datum und Freitext, Schlafdauer aus dem Tracking-Feld „Schlaf“, nur die Person, Sheet „Leben“. Festlegungen in 4 („Traumtagebuch“), Prüfung `pruefung/etappe-21-traumtagebuch-bericht.md` in den Projektdateien (zwei kleine Funde, behoben in 1.13.4).
- Etappe 22 „Urlaube“ (1.14.x) läuft (Wunsch der Person, 28.12.2026): Reiter Urlaube mit Unterreiter „Länder“ (Flaggen und Kontinente) ist gebaut. Festlegungen in 4 („Urlaube“). Schritt 22.2: Unterreiter „Amrum“ mit Inselkarte, GPX-Dateien in Drive und Sheet „Amrum“. Die Android-App „Amrum Spuren“ zum Aufzeichnen liegt in den Projektdateien unter `amrum/app/`. Schritt 22.3 (1.14.13): Familien-Link mit eigenem Passwort.

Inhalt: 1 Arbeitsregeln · 2 Aufbau · 3 Aktueller Stand und Offen · 4 Festlegungen je Bereich · 5 Technik-Merkzettel ·
6 Dateiübersicht · 7 Pläne · 8 Geschichte (Verweis auf `docs/GESCHICHTE.md`)

---

## 1. Arbeitsregeln

### 1.1 Worum es geht und mit wem du arbeitest

Eine persönliche App (PWA) für eine Person, am Handy und am PC. Einkauf und Uni teilt sie mit ihrer Partnerin oder ihrem Partner, DSA-Bögen per Link. Sie führt zwei bestehende Apps zusammen
(Tracking Leben, Finanzmanager) und bekommt neue Reiter: Döner-Bewertung (öffentlich), DSA-Charakterbögen, Einkaufsliste und Essensideen,
Besitz-Inventar, Uni mit Kalender und Modulen. Die Daten liegen in Google Sheets der Person, nicht im Repo.

Die Person, die mit dir arbeitet, ist keine Programmiererin und kein Programmierer. Sie arbeitet im Browser
(GitHub-Webseite, Google Sheet, Apps-Script-Editor). Die Browser-Konsole ist bei ihr gesperrt: Fehler müssen in der App selbst sichtbar sein.
Sie prüft jede Änderung auf Handy und PC und übernimmt Änderungen am Google-Skript von Hand.

### 1.2 Grundsätze (gelten bei jeder Entscheidung)

1. **Datenschutz zuerst.** So wenig Daten wie möglich speichern, nur was die App wirklich braucht.
   Keine Tracker, keine Cookies, keine fremden Dienste ohne Grund. Das Repo ist öffentlich: Darin steht nichts Persönliches.
   Die Tracking-Daten sind sehr privat (Gesundheit, Beziehung). Neue Daten über andere Personen nur mit Begründung im Plan.
2. **Sicherheit immer mitdenken.** Jede neue Funktion: Wer darf das sehen? Wer darf das ändern? Was passiert mit bösen Eingaben?
   Die Regeln in 1.5 und 2.2 gelten immer.
3. **Effektiv statt kompliziert.** Die einfachste Lösung, die das Ziel erreicht. Lieber wenige Dateien und wenig Code,
   als viele Schalter und Sonderfälle. Bestehende Bausteine wiederverwenden, bevor du neue baust.
   Wenn zwei Wege gleich gut sind: der mit weniger Code und weniger Arbeit für die Person.
4. **Nichts geht verloren.** Bestehende Sheets, Blätter und Spalten werden nicht umbenannt, verschoben oder gelöscht,
   solange der Plan es nicht ausdrücklich verlangt. Alte Apps und alte Script-Adressen werden erst abgeschaltet,
   wenn die Person mit der neuen App zufrieden ist.
5. **Ausnahmen** gibt es nur, wenn die Person sie entschieden hat. Jede Ausnahme steht in Abschnitt 4 mit Grund.
   Siehst du einen Konflikt zwischen den Grundsätzen und einem Wunsch, schreibe ihn unter „Rückfragen“ und baue den sicheren Weg.

### 1.3 Sprache und Ton

- Schreibe alles auf Deutsch in einfachen Worten: Antworten, Commit-Nachrichten, Pull-Request-Texte, Kommentare im Code.
- Kurze Sätze. Keine Fachwörter ohne Erklärung.
- Nenne immer Dateipfade und die Schrittnummer (zum Beispiel „1.4a“).
- Sage kurz, wo die Person klicken muss (zum Beispiel „GitHub → Settings → Pages“).
- Stelle alle Rückfragen gesammelt am Ende deiner Antwort, nicht zwischendurch.
- Am Ende jedes Schritts steht eine Prüfliste für die Person.
- Anmerkungen zur Anzeige (Aussehen, Texte) sammelt die Person selbst und meldet sie gesammelt. Frage dazu nicht nach.

### 1.4 So arbeitest du an einer Aufgabe

1. Lies diese Datei, dann (solange es ihn gibt) den Plan der laufenden Etappe, dann genau die Dateien, die du für den Schritt brauchst.
2. Rate nie. Fehlt eine Datei, widersprechen sich Stand und Code, oder wirkt der Stand veraltet: Schreibe es klar in den
   Pull-Request-Text und arbeite nur an dem weiter, was sicher ist.
3. Prüfe zuerst `js/config.js` (VERSION) gegen den Kopf dieser Datei. Weichen sie ab, melde es.
4. Arbeite auf einem eigenen Zweig. **Ein Schritt = ein Zweig = ein Pull Request.** Nie direkt auf `main`.
5. Ändere nur, was der Schritt verlangt. Keine Aufräumaktionen nebenbei, keine Umbenennungen, kein Umformatieren.
6. Bestehende Dateien bearbeitest du gezielt, du schreibst sie nicht komplett neu.
   Ganze Dateien nur, wenn sie neu sind oder mehr als etwa die Hälfte neu ist.
7. Aktualisiere am Ende diese Datei: Version im Kopf, nächster Schritt, Abschnitt 3 (Stand und Offen), bei Bedarf Festlegungen (4),
   Merkzettel (5), Dateiübersicht (6) und eine kurze Zeile unten in `docs/GESCHICHTE.md` (Teil 3); in Abschnitt 8 hier bleiben nur die letzten drei Versionen. Keine langen Berichte je Schritt:
   Einzelheiten stehen im Pull Request.
8. Prüfe deine Arbeit (1.7), dann öffne den Pull Request mit dem Text aus 1.8.

### 1.5 Harte Regeln

- **Version:** Bei jeder Änderung `VERSION` in `js/config.js` UND in `sw.js` gemeinsam hochzählen. Beide müssen am Ende exakt gleich sein.
  Vor 1.0: Etappe = mittlere Zahl (0.1.0, 0.2.0 …), Schritte und Nachbesserungen den letzten Teil (0.1.0 → 0.1.1).
  Ab 1.0.0 (1.11.2026): Etappe 9 = 1.1.x, Etappe 10 = 1.2.x und so weiter; Schritte und Nachbesserungen wie bisher den letzten Teil.
  Die erste Zahl ändert sich nur, wenn die Person es sagt. Jede Nachbesserung zählt hoch, auch in einem noch offenen Pull Request.
- **Script-Adressen nie im Repo.** Die Adressen der Apps Scripts gibt die Person bei der Ersteinrichtung in der App ein.
  Die App speichert sie nur im Gerät (localStorage). `js/config.js` enthält nur VERSION und `features`, keine Adressen.
- **Persönliches nie im Repo:** keine Namen von Personen, keine Tracking-Felder, keine Zwecke oder Kategorien mit Namen.
  Solche Listen stehen im Blatt `Einstellungen` des jeweiligen Sheets. Die App lädt sie nach der Anmeldung.
- **Keine Geheimnisse im Repo:** keine PINs, kein Passwort, keine Hashes, keine Sheet-Links, keine privaten Links.
  Das Passwort steht nur in den Skripteigenschaften (`APP_PIN`). Das Repo ist öffentlich lesbar: Alles darin gilt als veröffentlicht.
- **Neue Dateien** (JS, CSS, Bilder), die zur App-Hülle gehören, trägst du in `sw.js` in die Liste `HUELLE` ein.
  Gelöschte Dateien trägst du dort wieder aus. Prüfe am Ende, dass jede Datei in `HUELLE` existiert.
- **Texte aus Daten nur mit `textContent`** (oder einem `el()`-Helfer mit `text:`) anzeigen. Nie `innerHTML` mit Daten.
- **Links aus Daten** nur öffnen, wenn sie mit `https://` (oder `http://`) beginnen (Helfer `sichereUrl`).
- **Kein Build, keine Pakete, kein Framework.** Reines HTML, CSS und JavaScript mit ES-Modulen. Relative Pfade.
  Keine externen Skripte oder Schriften laden. Ausnahmen nur nach Abschnitt 4 (Chart.js als lokale Datei).
- **Content-Security-Policy** als `<meta>` in `index.html` von Anfang an. Kein Inline-Skript, kein `style="…"` im HTML.
- **Farben** nur über Variablen in `css/base.css`. Hell- und Dunkelmodus (`prefers-color-scheme` oder Wahl unter Einstellungen, `data-aussehen` am `<html>`): Jede Farbe braucht einen hellen und einen dunklen Wert. Die dunklen Werte stehen in `css/base.css` zweimal (für „Dunkel“ und für „Wie Gerät“); beide Blöcke gleich halten. Die Oberfläche ist schwarz-weiß,
  Farbe gibt es nur als Bereichsfarbe der sieben Reiter. Werte siehe Abschnitt 4 „Erscheinungsbild“.
- **Keine Offline-Schreibzugriffe.** Schreiben geht nur mit Verbindung. Schlägt ein Senden fehl, bleibt die Eingabe im Formular
  stehen und eine Meldung erscheint. Erfolg wird nur angezeigt, wenn das Skript ihn bestätigt hat.
- Tippflächen am Handy mindestens 44 px hoch. Am Handy Karten statt Tabellen.

### 1.6 Google-Skripte (`apps-script/<bereich>/*.gs`)

Es gibt mehrere Skripte, jedes an sein eigenes Sheet gebunden (Abschnitt 2.2).
Du kannst die Skripte nicht ausführen und die Sheets nicht ändern. Das macht die Person von Hand. Darum gilt:

- Ändere `.gs`-Dateien im Repo nur, wenn der Schritt es verlangt.
- Die Skripte suchen Spalten über ihre Namen in einer Kopfzeile. Neue Spalten im Sheet müssen **vor** dem Skript da sein.
  Bestehende Blätter und Spaltennamen nie umbenennen (1.2, Punkt 4).
- Beim Schreiben ins Sheet werden Texte mit `bereinigeText_` geschützt (Zeilenumbrüche weg, Länge begrenzt,
  führendes `=`, `+`, `-`, `@` mit Hochkomma). Jeder Schreibzugriff läuft mit `LockService`.
- **Wenn sich eine `.gs`-Datei oder ein Sheet ändert, schreibst du in den Pull-Request-Text einen Abschnitt
  „Von Hand zu erledigen“** mit genau diesen Punkten, in dieser Reihenfolge:
  1. Welches Sheet betroffen ist und welche Spalten oder Tabs neu angelegt werden (Namen zum Abtippen, in welcher Zeile, Reihenfolge).
  2. Welche `.gs`-Dateien sich geändert haben. Die Person kopiert dann die **ganze Datei** aus dem Repo in den
     Apps-Script-Editor des richtigen Sheets (Datei im Repo öffnen → „Raw“ → alles kopieren → im Editor ersetzen).
  3. Welche Funktion im Editor einmal ausgeführt wird und was im Protokoll stehen soll.
  4. Danach: Bereitstellen → Bereitstellungen verwalten → Stift → „Neue Version“ → Bereitstellen.
     (Eine **neue Bereitstellung** mit neuer Adresse nur, wenn der Plan es verlangt.)
- Gibt es keine Änderung an Sheet oder Skript, schreibe ausdrücklich: „Sheet und Skript bleiben unverändert.“
- Erfahrung: Kennt die App eine neue Aktion nicht („Unbekannte Aktion“), ist meist eine alte Fassung von `Code.gs` bereitgestellt.
  Dann `Code.gs` ersetzen und eine neue Version bereitstellen.

### 1.7 Prüfen vor dem Pull Request

Du hast keinen Browser auf dem Gerät der Person. Prüfe darum, was du kannst, und sage, was du nicht prüfen konntest.

1. Syntax: Für jede geänderte oder neue `.js`-Datei eine temporäre Kopie mit Endung `.mjs` anlegen und
   `node --check <datei>.mjs` ausführen. Für `.gs`-Dateien eine Kopie mit Endung `.js` prüfen. Die Kopien nicht einchecken.
2. Importe: Jeder `import`-Pfad zeigt auf eine vorhandene Datei, und jeder importierte Name wird dort auch exportiert.
3. `sw.js`: Jede Datei in `HUELLE` existiert. Jede neue JS- oder CSS-Datei steht in `HUELLE`.
4. Version: `js/config.js` und `sw.js` haben dieselbe VERSION.
5. Keine Reste: Suche nach `innerHTML`, `console.log`, `debugger`, `TODO` in deinen Änderungen.
6. Keine Geheimnisse und nichts Persönliches: Suche in deinen Änderungen nach `script.google.com`, PIN-artigen Zahlen und Personennamen.
7. Datenschutz und Sicherheit: Neue Daten, neue Aktionen, neue Adressen nach außen? Dann kurz im Pull Request begründen (1.2).
8. Diese Datei ist aktualisiert.
9. Bei sichtbaren Änderungen: im Testbrowser die betroffenen Seiten bei Handy- (390 px) und PC-Breite (1280 px).

### 1.8 Pull-Request-Text (immer so aufbauen)

```
## Schritt <Nummer>: <Titel>
Version: <alt> → <neu>

### Was ist neu
- (einfache Sätze)

### Geänderte Dateien
- Pfad: kurz, was sich ändert

### Datenschutz und Sicherheit
- (neue Daten, neue Rechte, neue Adressen nach außen; oder: „Keine Änderung.“)

### Sheet und Skript
Sheet und Skript bleiben unverändert.   (oder: Abschnitt „Von Hand zu erledigen“, siehe 1.6)

### Prüfen (Liste für die Person, am Handy und am PC)
1. ...

### Nicht geprüft / unsicher
- (ehrlich auflisten)

### Rückfragen
1. ...
```

Hinweis für die Person in jeder Prüfliste: Nach dem Merge etwa eine Minute warten, bis GitHub Pages fertig ist
(GitHub → Actions: grüner Haken), die Seite neu laden (bei „Neue Version da“ auf „Jetzt neu laden“ tippen, sobald es das gibt),
unter „Info“ die Version prüfen.

### 1.9 Was du nicht tust

- Nicht auf `main` pushen, keinen Pull Request selbst mergen.
- Keine Dateien löschen, die der Plan nicht ausdrücklich nennt.
- Keine Daten, PINs oder Geheimnisse erfinden, abfragen oder einchecken.
- Keine neuen Bibliotheken, keinen Build, keine Tracker, keine Cookies.
- Keine Funktionen bauen, die nicht im Plan stehen. Ideen schreibst du unter „Rückfragen“.
- Keine echten Personennamen oder Fotos mit Personen in Beispieldaten.

### 1.10 Prüfungen

- **Erst Bericht, dann bauen.** Eine Prüfung (Sicherheit, Datenschutz, Geschwindigkeit, Ungenutztes, Barrierefreiheit) ändert die App nicht.
  Der Bericht kommt als Datei in die Projektdateien im Chat (`pruefung/<thema>-bericht.md`), nie ins Repo. Je Fund: Ort, wie schlimm,
  wer betroffen ist, Vorschlag, Aufwand. Die Person gibt frei, was gebaut wird. Sicherheitsfunde stehen nur im Bericht, bis sie behoben sind.
- **Maßstäbe:** Barrierefreiheit nach WCAG 2.2, Stufe AA. Die Content-Security-Policy darf keine Funktion blockieren.
- **Tests gegen das echte Skript** nur nach Absprache: wenige Anfragen, nie nach PINs fragen, nichts löschen oder überschreiben,
  was nicht vom Test stammt. Testeinträge löscht die Person danach. Finanz-Buchungen nie testweise anlegen.
- **Nicht vom Agenten prüfbar:** echte Ladezeiten am Handy, Freigaben in Google und GitHub, Bildschirmleser auf echten Geräten,
  Icon auf dem echten Startbildschirm. Das prüft die Person.

---

## 2. Aufbau

### 2.1 Oberfläche

- Statische PWA auf GitHub Pages (öffentliches Repo, kostenlos; Quelle: Zweig `main`, Ordner `/`).
  Repo-Bereiche: `index.html`, `manifest.webmanifest`, `sw.js`, `docs/`, `icons/`,
  `css/` (base, layout, components), `js/` (app, config, api, store, ui/, views/), `vendor/` (lokale Bibliotheken, siehe 4),
  `apps-script/` (Code aller Google-Skripte, je Bereich ein Ordner).
- Hash-Routing: `#/tracking`, `#/doener`, `#/finanzen`, `#/dsa`, `#/einkauf`, `#/besitz`, `#/uni`, `#/einstellungen`, `#/info`, ab 10.3 `#/visitenkarte` (Kachel auf der Startseite, am PC auch in der Seitenleiste, am Handy nicht in der Leiste: `nurBreit` in `BEREICHE`, CSS `.reiter-nur-breit`), ab 13.2 `#/herbarium` (genauso `nurBreit`, Skript `leben`), ab 1.13.68 `#/karteikarten` (genauso `nurBreit`, Skript `leben`), ab 14.2 `#/bucketlist` (genauso `nurBreit`, Skript `gemeinsam`), ab 16.2 `#/projekte` (Skript `gemeinsam`, ab 16.3 in der Leiste unten; Pen & Paper und Döner ab 16.3 `nurBreit`), ab 15.2 `#/packlisten` (genauso `nurBreit`, Skript `leben`), ab 20.2 `#/aktivismus` (genauso `nurBreit`, Skript `aktivismus`, nur die Person), ab 21.2 `#/traumtagebuch` (genauso `nurBreit`, Skript `leben`, nur die Person, Kachel ganz hinten), ab 1.14.0 `#/urlaube` (genauso `nurBreit`, Skript `leben`, nur die Person).
  Dazu ohne Anmeldung `#/bogen/<skript>/<schluessel>` (geteilter Charakterbogen, nur lesen, siehe 4 „DSA teilen“), ab 1.13.8 `#/pnp/<skript>` (Gruppen-Link Pen & Paper)
  und `#/amrum/<skript>` (Familien-Link, mit Familien-Passwort, ab 1.14.13, siehe 4 „Urlaube“)
  und `#/doener/<skript>` (öffentliche Döner-Bewertung, siehe 4 „Döner öffentlich“)
  und `#/karte/<skript>/<schluessel>` (Visitenkarte, nur lesen, ohne Reiterleiste und Kopf-Links, ab 10.2, siehe 4 „Visitenkarte“).
  Unbekannte Adressen zeigen „Seite nicht gefunden“.
- Startseite: Karteikarte mit den farbigen Reitern (`icons/thetadex-karte.svg`, ohne dunklen Grund) und Kacheln aller sichtbaren Reiter. Eine Heute-Übersicht gibt es nicht (Entscheidung der Person, 1.11.2026). Ab 1.12.8 steht Aktivismus nicht zwischen den Kacheln, sondern darunter als eigener Bereich mit Überschrift und einer Kachel je Unterreiter (zurzeit „Uploadplan“; `startBereich` in `BEREICHE`, Wunsch der Person, 4.12.2026).
- Eine Ansicht ist `js/views/<name>.js` mit `render(container, ctx)`. Welche Reiter es gibt, steht in `js/config.js` (`features`).
  Sichtbar ist ein Reiter nur, wenn die Adresse seines Skripts eingetragen ist (`BEREICHE[].skript`, ab 0.4.8): Tracking `tracking`, Finanzen `finanzen`,
  Pen & Paper (Kennung `dsa`) `dsa` (ab 6.1), Einkauf, Uni und Bucket List `gemeinsam`, Besitz, Herbarium, Karteikarten, Packlisten, Traumtagebuch und Urlaube `leben`, Aktivismus `aktivismus` (ab 20.2). Döner ist immer da.
- PC und Handy: Reiterleiste unten am Handy, Seitenleiste links am PC (ab 768 px). Ab 16.3 (Wunsch der Person, 23.11.2026): Leiste unten Tracking, Finanzen, Projekte, **Start** (Thetadex-Icon, führt zu `#/`, in der Mitte der Reiter ohne `nurBreit`; ab 1.8.4 größer und etwas höher in einem Kreis; ab 1.8.5 mit der Karteikarte `icons/thetadex-karte.svg`: hell ein Kreis in Kohle mit Ring (Variante D), dunkel etwas kleiner und flacher mit feinem Ring (Variante B), Werte `--start-…` in `css/base.css`), Einkauf, Besitz, Uni; die Seitenleiste am PC genauso, aber ohne Start (ab 1.8.4, Wunsch der Person), danach die übrigen (Reihenfolge von `BEREICHE`). Die Kacheln der Startseite ordnet `START` in `js/config.js`: Tracking, Finanzen, Projekte, Einkauf, Uni, Besitz, Visitenkarte, dann der Rest. Einstellungen (Zahnrad, am Handy ohne Text) und Info in der Kopfzeile. Ab 1.13.16 (Wunsch der Person, 6.12.2026): Hat die Leiste unten keinen Reiter (Besucher*innen eines geteilten Links ohne Einrichtung), zeigt das Handy sie gar nicht, statt nur „Start“ links (`body[data-nur-start]`, CSS in `css/layout.css`). Ab 1.13.29 (Wunsch der Person, 10.12.2026): Die Seitenleiste am PC bleibt beim Blättern direkt unter der Kopfzeile stehen und blättert für sich, ohne den Inhalt mitzunehmen (`position: sticky`, `overscroll-behavior: contain`; Höhe der Kopfzeile als `--kopf-hoehe` in `css/layout.css`, bei Änderungen an der Kopfzeile anpassen).
- **Wischen wechselt Unterreiter** (ab 1.13.39, Wunsch der Person, 20.12.2026): Am Handy (Touch) wechselt Wischen nach links den Unterreiter der ersten Ebene zum nächsten (rechts daneben), nach rechts zum vorherigen; am Ende geht es nicht weiter. `js/ui/wischen.js` hört einmal auf `#inhalt`; jede Ansicht markiert ihre oberste Unterreiter-Leiste mit `data-unterreiter` (Knöpfe mit `aria-pressed`), Wischen tippt den Nachbarknopf an. Kein Wechsel, wenn das Wischen in Eingabefeld, Fenster (`dialog`), Leinwand (3D, Diagramm), seitlich blätterndem Bereich oder `[data-eigenes-wischen]` beginnt (Board im Aktivismus wechselt so seine Spalten). Neue Reiter mit Unterreitern: Leiste mit `data-unterreiter` markieren. Bei den Packlisten (ab 1.13.54) wechselt Wischen die Auswahl im Dropdown (ohne geschlossene Listen).
- Name, Icon und Farben: Thetadex, siehe Abschnitt 4 „Erscheinungsbild“. Die Kopfzeile zeigt immer das vollständige Icon (Karte mit Reitern).
- **Einstellungen** (`#/einstellungen`, bis 0.3.1 „Einrichtung“): Aussehen (Hell, Dunkel, Wie Gerät), Passwort und die Script-Adressen je Bereich. Gespeichert nur im Gerät.
  Ein Knopf „Abmelden“ löscht alles wieder aus dem Gerät.
  Ab 1.14.8 je Skript eine aufklappbare Zeile mit den Reitern, die daran hängen (aus `BEREICHE`), und ihrem Zustand (leer, eingetragen, steht, steht nicht). „Verbindung prüfen“ steht neben „Speichern“ und schreibt das Ergebnis in die Zeilen. Ab 1.14.10 steht auch das Passwort in jeder Zeile (Wunsch der Person, 29.12.2026); es bleibt eins für alle, Tippen in einer Zeile füllt die anderen mit (außer Visitenkarte).

### 2.2 Schnittstelle, Zugang und Sicherheit

- Je Bereich ein Google Apps Script als Web-App (Ausführen als Besitzer, Zugriff: Jeder), an sein Sheet gebunden:
  | Bereich | Skript | Sheet |
  | --- | --- | --- |
  | Tracking | `apps-script/tracking/Code.gs` | bestehendes Tracking-Sheet, Blatt `Tabellenblatt1`, Kopfzeile 4 |
  | Finanzen | `apps-script/finanzen/Code.gs` | bestehendes Finanz-Sheet (Blätter je Konto, `Übersicht`, `Analyse Monate`), Daten ab Zeile 8 |
  | Besitz | `apps-script/leben/Code.gs` | neues Sheet „Leben“ (ab Etappe 3), nur die Person |
  | Einkauf und Essen, Uni | `apps-script/gemeinsam/Code.gs` | neues Sheet „Gemeinsam“ (ab Etappe 4), Person und Partner*in |
  | DSA und DnD | `apps-script/dsa/Code.gs` | neues Sheet „DSA“ (ab Etappe 6), Bögen per Link lesbar |
  | Döner | `apps-script/doener/Code.gs` | neues Sheet „Döner“ (ab Etappe 1), öffentlich lesen und bewerten |
  | Visitenkarte | `apps-script/karte/Code.gs` | neues Sheet „Visitenkarte“ (ab Etappe 10), je Karte per Link lesbar, eigenes Passwort `KARTE_PIN` |
  | Aktivismus | `apps-script/aktivismus/Code.gs` | neues Sheet „Aktivismus“ (ab Etappe 20), nur die Person; Blatt `uploadplan`, Spalten A bis L schreibt ein anderes Claude-Projekt der Person direkt |
  | Amrum | `apps-script/amrum/Code.gs` | neues Sheet „Amrum“ (ab Schritt 22.2), die Person und mit `FAMILIE_PIN` die Familie (ab 22.3); Blatt `spaziergaenge`, GPX-Dateien im Drive-Ordner „Thetadex Amrum“ |
- **Warum eigene Sheets statt einem:** Die Sheets sind nach „Wer darf das sehen?“ getrennt. Ein Fehler in der Freigabe
  eines Bogens, beim öffentlichen Bewerten oder im Partner-Zugang kann so nie Besitz, Tracking oder Finanzen verraten.
- Aufruf per POST mit JSON als `text/plain`. Das Feld für die Aktion heißt `action` (wie im bestehenden Finanz-Skript).
  Antwort immer JSON: bei Erfolg die Daten, bei Fehler `{error: "<code>", message: "<Text für die Person>"}`.
  Die App zeigt Erfolg nur, wenn eine Antwort ohne `error` kam.
- **Zugang:** Eine Person, ein Passwort für alle Skripte (mindestens 12 Zeichen, besser ein Satz aus mehreren Wörtern).
  Jedes Skript liest es aus der Skripteigenschaft `APP_PIN` und vergleicht es bei jedem Aufruf (`pruefePin_`).
  Nach 5 Fehlversuchen 15 Minuten Sperre (`CacheService`). Kein Token, keine Einzelkonten (1.2, Punkt 3).
- **Partner-Zugang** (nur Skript `gemeinsam`): ein zweites Passwort in der Skripteigenschaft `PARTNER_PIN`.
  Damit darf die Partnerin oder der Partner alles im Skript `gemeinsam` lesen und ändern: Einkauf und Essen, ab 1.8.0 Projekte, ab 1.8.3 auch Uni und Bucket List (vorher nur lesen; Entscheidung der Person, 23.11.2026). Alle anderen Skripte kennen `PARTNER_PIN` nicht.
  Die Aktion `ping` antwortet mit der Rolle (`person` oder `partner`). Die App zeigt danach nur die erlaubten Reiter.
  Die Rechte prüft immer das Skript, nie nur die App.
- **Familien-Zugang** (nur Skript `amrum`, ab 1.14.13): Passwort `FAMILIE_PIN`, Rolle `familie`, siehe 4 „Urlaube“. Alle anderen Skripte kennen es nicht.
- **Ohne Passwort** gibt nur das Skript `dsa` etwas heraus (genau einen Bogen, nur lesen, nur mit seinem Freigabe-Schlüssel; ab 1.13.8 über den Gruppen-Link alle Bögen nur lesen und die gespielten Abenteuer lesen und schreiben, nur wenn `OEFFENTLICH` = `ja`, siehe 4 „DSA teilen“),
  das Skript `karte` (genau eine Visitenkarte, nur lesen, nur mit ihrem Schlüssel, ab 10.1) und das Skript `doener` (Bewertungen lesen und neue anlegen, nie ändern oder löschen).
- **Sonst liefert ohne Passwort kein Skript Daten.** `doGet` antwortet nur mit dem Namen der Schnittstelle.
- **Freigabe der Sheets:** Die Sheets werden mit niemandem geteilt. Wer ein Sheet bearbeiten darf, sieht auch das Skript
  und seine Skripteigenschaften (also die Passwörter). Geteilt wird nur über die App.
- **Schutz vor Formeln und bösen Eingaben:** Jeder Text, der ins Sheet geht, läuft durch `bereinigeText_`.
  Das Skript prüft Art, Länge und erlaubte Werte jedes Felds (Beispiel: `pruefeEingabe_` im Finanz-Skript).
- **Content-Security-Policy:** Skripte und Stile nur von der eigenen Seite. Verbindungen nur zu
  `https://script.google.com` und `https://script.googleusercontent.com` (Weiterleitung der Skript-Antwort).
  Neue Adressen nach außen hier eintragen und begründen.
- Löschen in neuen Blättern ist weich (`geloescht = TRUE`). Bestehende Sheets bleiben in ihrem Aufbau.

### 2.3 Google Sheets (Tabs)

- **Bestehende Sheets** (Tracking, Finanzen) behalten ihren Aufbau. Neu kommt je ein Blatt `Einstellungen` dazu
  (Tracking: Felder mit Gruppe, Art und Vorgabewert; Finanzen: Zwecke, Kategorien, Rückzahlungs-Personen, ab 9.2 Suchwörter für Kontowecker-SMS; ab 1.3.26 Spalte F `monate` = Monate, in denen ein fester Zweck fällig ist, zum Beispiel `9`, leer = jeden Monat).
  Das Finanz-Sheet hat ab 11.11.2026 das Hilfsblatt `Alle Buchungen` (eine Formel holt Konto, PayPal, Kreditkarte, Portemonnaie zusammen; Spalten `Konto, Datum, Monat, Zweck, Kategorie, Einnahme, Ausgabe, Geteilt, Jahr, Ausgabe Anteil`). Die Spalten `-Out` und `-In` in `Analyse Monate` rechnen seitdem mit kurzen `SUMMEWENNS` daraus. Die Netto-Spalten und `Monatsnetto` bleiben wie vorher (Entscheidung der Person: alte Verrechnung gilt rückblickend weiter). Namen in Zeile 6 und 7 von `Analyse Monate` nie ändern, die App liest Zeile 7.
  Das Finanz-Sheet hat ab 9.1 zusätzlich das Blatt `SMS` (Kopfzeile 1: `id, empfangen_am, gesendet_am, absender, text, pruefsumme, status, erledigt_am`).
- **Neues Sheet** für die neuen Reiter: Kopfzeile in Zeile 1 (klein, ohne Umlaute). Alle Daten-Blätter haben zusätzlich
  `id, erstellt_am, geaendert_am, geloescht`. Die genauen Spalten legt der Plan der jeweiligen Etappe fest. Geplante Blätter:
  | Sheet | Blätter |
  | --- | --- |
  | Leben | `besitz` (Orte und Kategorien stehen als Text darin, kein Blatt `orte`, Entscheidung 30.10.2026); ab 1.5.3 `arten` und `karten` (Herbarium, Spalten in 4 „Herbarium“); ab 1.7.0 `packliste`, ab 1.13.54 `pack_listen` und in `besitz` die freiwillige Spalte `nutzungen` (Spalten in 4 „Packlisten“); ab 1.13.0 `traeume` (Spalten in 4 „Traumtagebuch“); ab 1.14.0 `reisen` (Spalten in 4 „Urlaube“) |
  | Gemeinsam | `lebensmittel`, `vorrat`, `gerichte`, `zutaten` (Gericht ↔ Lebensmittel mit Menge), `einkaufsliste`, ab 1.3.17 `laden_reihenfolge` (Spalten in 4 „Einkauf“); ab Etappe 5 `semester`, `module`, `kurse`, `termine`, `uni_einstellungen` (`stundenplan` nur noch alt und seit 0.7.3 nicht mehr im Skript; das Blatt darf die Person löschen); ab 1.6.0 `bucketlist` (Spalten in 4 „Bucket List“); ab 1.8.0 `projekte` (Spalten in 4 „Projekte“); ab 1.9.0 `bingo` (Spalten in 4 „Projekte“, Unterpunkt „Bingo“) |
  | Döner | `bewertungen` (`laden, doener, yufka, pommes, ladennote, begruendung, fleisch` + Standardspalten), `laeden` (`name`),
    `kriterien` (`teil, name`, die Person pflegt sie), `details` (`bewertung_id, teil, kriterium, wert, begruendung`) |
  | DSA | `boegen` (ein Bogen je Zeile), `eintraege` (eine Zeile je Vorteil, Talent, Zauber, Waffe, Gegenstand), `verlauf` (Geld, AP, AsP, LeP), `abenteuer`, `sessions`; Spalten in 4 „Pen & Paper, Sheet ‚DSA‘“ |

---

## 3. Aktueller Stand und Offen

### 3.1 Stand

- Die zwei alten Apps (Repos `Tracking-Leben` und `App-Finazen-Tabelle`) sind abgelöst (Umstieg 1.11.2026): alte Bereitstellungen archiviert, Repos gelöscht.
- Die alten Sicherungen der Skripte (`apps-script-backup/` in den Projektdateien) sind seit 1.3.28 gelöscht (Entscheidung der Person, 16.11.2026): Jede Fassung steht in `apps-script/` und in der Geschichte des Repos. Die Skripte der alten Apps im Überblick:
  - Finanzen: Passwort in Skripteigenschaft `APP_PIN`, Sperre nach Fehlversuchen, `LockService`, Eingabeprüfung.
  - Tracking (ab 0.2): Passwort aus `APP_PIN`, Sperre, JSON-Antworten, `LockService`, Prüfung von Datum und Feldnamen.
    Aktionen: `ping` (nur prüfen), `einstellungen` (Felder aus Blatt `Einstellungen`, ab 2.1), `eintragen` (`datum` als JJJJ-MM-TT, `values` = Spaltenname → Wert).
    `tabelle` (`jahr`: Einträge eines Jahres und Liste der Jahre, ab 2.3).
    Ab 18.1: Aktion `widget` (ohne Passwort, nur mit `WIDGET_SCHLUESSEL`, antwortet nur `datum`, `heute`, `gestern` als ja/nein), Funktion `widgetSchluesselErzeugen`.
    Funktion `einrichten` legt das Blatt `Einstellungen` an (Spalten `feld, gruppe, art, vorgabe, optionen, schritt, farben`, ab 1.13.57 dazu `ab, bis`, ab 1.13.58 `rolle`).
  - Finanzen: Aktionen `stats`, `analyse` (ab 2.4 mit `kategorien` je Monat: `aus`, `ein`, `netto`), `buchen`, `einstellungen` (ab 2.2: Zwecke, Kategorien, Rückzahlungen, Eigenanteile
    aus Blatt `Einstellungen`, Spalten `liste, name, kategorie, betrag, zweck`). Funktion `einrichten` legt das Blatt an.
    Ab 9.1: Aktion `sms` (ohne Passwort, nur mit `SMS_SCHLUESSEL`, legt eine SMS im Blatt `SMS` als „offen“ ab, antwortet nur `ok`); `einrichten` legt auch das Blatt `SMS` an.
    Ab 1.3.12 liefert `analyse` auch `zweckAusgaben` (je Monat Ausgaben der festen Zwecke) und ab 1.3.14 `zweckEinnahmen` (je Monat Einnahmen der festen Zwecke, zum Beispiel Gehalt) und `rueckzahlungen` aus Konto, Paypal, Kreditkarte und Portemonnaie, nur für die Zwecke und Kategorien der Liste `rueckzahlung` (vorher nur Konto und nur Abos/Wohnen). Umbuchungen (Kategorie `Transfer`) zählen nicht, `GETEILT` halb.
    Ab 1.3.15: `buchungen` (`jahr`, optional `monat`): Buchungen aus dem Hilfsblatt `Alle Buchungen` (nur lesen, ohne `Transfer`, `aus` = eigener Anteil), für „Größte Ausgaben“ und „Letzte Buchungen“ in der Auswertung. Die App lädt sie erst beim Anzeigen und hält sie nur im Speicher.
    Ab 1.3.16 liefert `analyse` auch `vermoegen` (`verlauf`: Vermögen am Ende jedes Monats, rückwärts vom Gesamtstand in `Übersicht` gerechnet mit der Spalte `Haben aktuell` (Kopfzeile 7) jedes Konto-Blatts; `fehlend`: Blätter ohne diese Spalte).
    Ab 1.3.26: `analyse` liegt 10 Minuten im Zwischenspeicher des Skripts (CacheService, in Stücken); `buchen` löscht ihn, `frisch: true` (Knopf „Neu laden“) fragt am Speicher vorbei. Jedes Konto-Blatt wird je Aufruf nur einmal gelesen (`kontoDaten_`). `einstellungen` liefert bei Zwecken `monate`.
    Ab 9.2: `smsListe` (offene SMS), `smsErledigt` (`id`, verwerfen), `buchen` mit `sms_id` (bucht und setzt die SMS im selben Lauf auf „gebucht“; ist sie schon erledigt, Fehler `erledigt`). Nach der Zuordnung löscht das Skript Text und Absender. `einstellungen` liefert dazu `smsWoerter` (Liste `sms`: `name` = Suchwort, `zweck`, `kategorie`).
    Ab 18.1: Aktion `widget` (ohne Passwort, nur mit `WIDGET_SCHLUESSEL`, antwortet nur `offen` = Zahl der offenen SMS), Funktion `widgetSchluesselErzeugen`.
    Ab 1.13.21: Blatt `Einstellungen` in der App bearbeiten (Finanzen → Zahnrad rechts über dem Bereich, ab 1.13.22): `einstellungenListe` (alle nicht leeren Zeilen mit Zeilennummer), `einstellungSpeichern` (`zeile` 0 = neu, `alt` = Art, Name, Kategorie, Zweck wie geladen, `eintrag`), `einstellungLoeschen` (`zeile`, `alt`). Vor jeder Änderung prüft das Skript, ob die Zeile noch so aussieht wie geladen (sonst Fehler `geaendert`); doppelte Einträge lehnt es ab (`doppelt`). Felder, die für die Art nicht zählen, schreibt es leer; `monate` als Text („3, 9“). Für das Schreiben müssen alle sechs Spalten in Zeile 1 stehen. Danach ist der Zwischenspeicher der Auswertung gelöscht. Ab 1.13.24 gehören Rückzahlung und fester Zweck zusammen: Beim Speichern einer Rückzahlung legt das Skript ihren Zweck als festen Zweck an (gleiche Kategorie, ohne Betrag) oder benennt ihn mit um; beim Löschen der Rückzahlung löscht es ihn mit, wenn keine andere Rückzahlung ihn braucht und er keinen Betrag hat. Die App zeigt solche Zwecke nur bei der Rückzahlung. Ab 1.13.25 hängen SMS-Suchwörter am Zweck: `eintrag.sms` (Liste, höchstens 20) bei festen Zwecken und Rückzahlungen; das Skript gleicht die Zeilen `sms` mit diesem Zweck ab (neu, umhängen, löschen) und löscht sie mit dem Zweck. Unter „SMS-Suchwörter“ stehen nur noch Wörter ohne festen Zweck. Ab 1.13.26 gehört der Eigenanteil zur Kategorie: `eintrag.anteil` (Zahl oder `null`) bei Kategorien; das Skript legt die Zeile `eigenanteil` an, ändert, benennt sie mit um oder löscht sie (auch mit der Kategorie). Ab 1.13.27 ein Formular je festem Posten: `eintrag.personen` (Namen) beim festen Zweck; jede Person ist eine Rückzahlung mit der Kategorie des Zwecks und dem Zweck „<Zweck> <Name>“. Zum Zweck gehören alle Rückzahlungen, deren Zweck mit „<Zweck> “ beginnt. Das Skript übernimmt alte Rückzahlungen ohne Zweck, legt neue an, zieht beim Umbenennen nach und löscht entfernte Personen samt ihrem Zweck und ihren SMS-Wörtern (auch beim Löschen des Zwecks). Ab 1.13.28 darf dieselbe Person in einer Kategorie für mehrere Zwecke zurückzahlen (doppelt ist nur gleicher Name, Kategorie und Zweck); die Auswertung zeigt dann den Zweck statt des Namens am Haken. Ab 1.13.30 zeigt die Übersicht drei Blöcke passend zum Formular: „Posten“ (feste Zwecke mit Kategorie, Betrag, Monaten, Personen, SMS-Wörtern), „Kategorien“ (kurz nebeneinander, mit Anteil) und „Noch zuordnen“ (nur wenn es Zeilen gibt, die zu nichts gehören). Ab 1.13.32 ist jede Person beim Posten eine eigene Zeile (Name mit Vorschlägen aus den vorhandenen Rückzahlungen, eigene SMS-Wörter); `eintrag.personen` ist dann eine Liste von `{ name, sms }`, die SMS-Wörter gehören zum Zweck „<Zweck> <Name>“. Ab 1.13.34 hat jede Person einen freiwilligen Soll-Betrag (Spalte `betrag` der Zeile `rueckzahlung`), und dasselbe SMS-Wort darf an mehreren Zwecken stehen (doppelt ist nur gleiches Wort mit gleichem Zweck). `einstellungen` liefert dazu `rueckzahlungen[].betrag` und `smsWoerter[].soll`; der SMS-Vorschlag nimmt den Zweck, dessen Soll-Betrag zum Betrag der SMS passt, sonst den ersten und zeigt die anderen als Knöpfe zur Wahl.
    Ab 1.13.40 (Wunsch der Person, 18.12.2026): Haken „Ausgelegt“ unter „Split“ beim Buchen (selbst bezahlt, das Geld kommt ganz zurück). `buchen` mit `ausgelegt: true` schreibt `AUSGELEGT` in die Split-Spalte (Portemonnaie J, sonst I); nur eins von beiden geht. Eigener Anteil 0: im Skript (`getZweckSummen_`) und im Sheet (Formel J2 in `Alle Buchungen`, von Hand).
- Was in welcher Etappe gebaut wurde (Etappen 0 bis 11, jeweils fertig, siehe Kopf dieser Datei), steht ausführlich in `docs/GESCHICHTE.md` (Teil 1).
  Die gültigen Regeln je Bereich stehen in Abschnitt 4. Bei Widerspruch gilt Abschnitt 4.
### 3.2 Offen

- Alle sechs Skripte sind im Editor auf dem Stand des Repos (eingefügt und bereitgestellt nach 0.8.4, 1.11.2026). `finanzen` ist seit 9.2 (1.1.4) auf dem Stand des Repos; ab 1.3.16 neue Fassung (feste Einnahmen, Aktion `buchungen`, Vermögensverlauf) einfügen und als neue Version bereitstellen. Ab 1.3.26 wieder neue Fassung (Zwischenspeicher, Spalte `monate`) einfügen und als neue Version bereitstellen. `leben`: ab 1.3.25 neue Fassung (Spalte `unklar`) einfügen, `einrichten` ausführen, als neue Version bereitstellen. Ab 1.3.30: `karte` und `gemeinsam` neue Fassung einfügen und als neue Version bereitstellen (erst nachdem 1.3.29 auf den Geräten ist). Ab 1.5.3: `leben` neue Fassung (Herbarium) einfügen, `einrichten` ausführen, als neue Version bereitstellen. Ab 1.5.8: `leben` wieder neue Fassung einfügen und als neue Version bereitstellen (kein `einrichten` nötig). Ab 1.6.0: `gemeinsam` neue Fassung (Bucket List) einfügen, `einrichten` ausführen, als neue Version bereitstellen. Ab 1.7.0: `leben` neue Fassung (Packlisten, Spalte `nutzungen`) einfügen, `einrichten` ausführen, als neue Version bereitstellen. Ab 1.6.2: `gemeinsam` wieder neue Fassung (Spalte `liste`) einfügen, `einrichten` ausführen, als neue Version bereitstellen. Ab 1.8.0: `gemeinsam` neue Fassung (Projekte) einfügen, `einrichten` ausführen, als neue Version bereitstellen. Ab 1.8.3: `gemeinsam` wieder neue Fassung (Partner*in schreibt in Uni und Bucket List) einfügen und als neue Version bereitstellen (kein `einrichten` nötig). Ab 1.9.0: `gemeinsam` neue Fassung (Bingo) einfügen, `einrichten` ausführen, als neue Version bereitstellen. Ab 1.12.4: neues Skript `aktivismus` im Sheet „Aktivismus“ einfügen, `APP_PIN` setzen, `einrichten` ausführen, als Web-App bereitstellen (Adresse kommt in 20.2 in die Einstellungen). Ab 1.12.5: Adresse von `aktivismus` unter Einstellungen → Aktivismus eintragen (erledigt, 4.12.2026). Ab 1.12.10: `aktivismus` neue Fassung einfügen und als neue Version bereitstellen (Fund 1 der Prüfung, kein `einrichten` nötig). Ab 1.13.0: `leben` neue Fassung (Traumtagebuch, Blatt `traeume`) einfügen, `einrichten` ausführen, als neue Version bereitstellen (erledigt, 4.12.2026). Ab 1.13.21: `finanzen` neue Fassung (Einstellungen in der App bearbeiten) einfügen und als neue Version bereitstellen (kein `einrichten` nötig). Ab 1.13.25 wieder neue Fassung (Rückzahlung legt ihren Zweck an, SMS-Suchwörter am Zweck, ab 1.13.26 Eigenanteil an der Kategorie, ab 1.13.27 Personen am Zweck) einfügen und als neue Version bereitstellen. Ab 1.13.33: `dsa` neue Fassung (3D-Modell, Spalte `modell`) einfügen, `einrichten` ausführen, als neue Version bereitstellen. Ab 1.13.36: `leben` neue Fassung (Spalte `groesse`) und neue Datei `Groesse.gs` einfügen, `einrichten` ausführen, `groessePruefen`, dann `groesseUebernehmen` ausführen, als neue Version bereitstellen. Ab 1.13.61: `gemeinsam` neue Fassung (Verbund, Spalten `projekt` in `bucketlist` und `bucket` in `bingo`) einfügen, `einrichten` ausführen, als neue Version bereitstellen. Ab 1.13.40: `finanzen` neue Fassung (Haken „Ausgelegt“) einfügen und als neue Version bereitstellen; im Sheet Formel J2 in `Alle Buchungen` ändern (`AUSGELEGT` = 0). Ab 1.13.54: `leben` neue Fassung (einmalige Packlisten) einfügen, `einrichten` ausführen, als neue Version bereitstellen. Ab 1.13.60: `tracking` neue Fassung (gleicher Tag wird ersetzt, Spalten `ab`, `bis` und `rolle`, Aktion `nachtragen`) einfügen und als neue Version bereitstellen (kein `einrichten` nötig).
- `leben`: ab 1.14.0 neue Fassung (Urlaube) einfügen, `einrichten` ausführen, als neue Version bereitstellen.
- **ToDo für die Person:** Beträge für feste Zwecke eintragen, ab 1.13.21 am einfachsten in der App unter Finanzen → Zahnrad (dort stehen auch Hinweise zu Zeilen, die die App so nicht lesen kann). Die Auswertung zeigt daraus „Feste Ausgaben“ (bezahlt, wenn im Monat eine Ausgabe mit diesem Zweck gebucht ist) und ab 1.3.14 „Feste Einnahmen“ (Zweck, dessen Kategorie es nur bei den Einnahmen gibt, zum Beispiel Job).

---

## 4. Festlegungen je Bereich

Diese Regeln gelten. Wer etwas daran ändert, ändert es hier mit. Ausnahmen von den Grundsätzen (1.2) stehen hier mit Grund.

- **Repo öffentlich** auf GitHub Pages, damit keine Kosten entstehen. Deshalb gelten die Regeln „Script-Adressen“ und „Persönliches“ in 1.5.
- **Tracking: Übersicht und Fazit** (Wunsch der Person, 25.12.2026, ab 1.13.56): Die Übersicht öffnet mit dem aktuellen Monat. Alle Spalten passen auf den Bildschirm, seitlich schieben muss man nicht (ab 1.13.66, Wunsch der Person, 27.12.2026): Sind sie zu schmal für die Feldnamen (unter 14 px), steht oben nur die Gruppe. Ein Tipp auf eine Zelle zeigt unten das Feld und die ganze Reihe des Tages (`.tracking-wert`, bleibt für den nächsten Tag offen); Felder ohne Eintrag fehlen dort, Werte ohne Farbe bekommen einen Strich statt eines Kreises (ab 1.13.67). Im Dropdown „Monat“ steht zuerst „Fazit <Jahr>“ (`js/views/tracking-fazit.js`): Zahl der Tage, „Was auffällt“ und je Feld ein Balken in den Farben der Tabelle. Gerechnet wird nur im Gerät aus der Antwort von `tabelle`, keine Feldnamen im Code. „Was auffällt“ (ab 1.13.57) vergleicht jedes Stimmungsfeld (Farbregel `skala` oder Auswahl mit mindestens fünf Zahlen) mit allen anderen Feldern: Haken Ja/Nein, Auswahl die beste und die schwächste Stufe, Zahl 0 oder mehr bzw. grün oder nicht. Gezeigt werden je Stimmungsfeld höchstens fünf Verbindungen, je Gruppe ab 5 Tagen, Abstand ab 0,5 (bei 1 bis 10) und ab dem doppelten Standardfehler.
- **Tracking: Felder mit „ab“ und „bis“** (ab 1.13.57, Wunsch der Person, 25.12.2026: neue Wertung ab 1.1.2027): Das Blatt `Einstellungen` darf zwei weitere Spalten `ab` und `bis` haben (Datum, leer = ohne Grenze). Dasselbe Feld darf dort zweimal stehen, einmal mit der alten, einmal mit der neuen Wertung. Das Formular zeigt die Felder, die am gewählten Tag gelten; `tabelle` liefert je Jahr nur die Felder dieses Jahres. Alte Jahre behalten so ihre Wertung und ihre Farben. Fehlen die Spalten, gilt alles immer.
- **Tracking: Zyklus im Fazit** (ab 1.13.58, Wunsch der Person, 25.12.2026; `js/views/tracking-zyklus.js`): Die Spalte `rolle` im Blatt `Einstellungen` sagt, welches Feld der Haken für die Periode ist (`zyklus`) und welche Felder je Phase verglichen werden (`phase: wert, wert` mit den schwierigen Werten, ab 1.13.62; die Farben sind dort ohne Wertung). Feldnamen stehen nicht im Code. Neuer Beginn = Haken nach mehr als 10 Tagen ohne Haken; Abstände unter 18 oder über 45 Tagen zählen nicht (fehlender Eintrag); Länge = Schnitt aller Zyklen aus dem Jahr und dem Vorjahr (ab 1.13.64, vorher die letzten sechs); im laufenden Jahr (ab 1.13.63) Vorhersage: oben groß, in wie vielen Tagen die nächste Blutung kommt, darunter ein beschrifteter Balken mit den fünf Phasen und einem Strich bei heute (Farben ohne Wertung, Blutung blutrot: `--blutung`), dann heute, nächste Phase, Durchschnittswerte und wahrscheinlicher Termin; den Rechenweg will die Person nicht (ab 1.13.64); bei heute und der nächsten Phase stehen die zwei häufigsten Werte der Felder mit Rolle `phase`, ab 5 Tagen und im laufenden Jahr samt Vorjahr; die Dauer der Periode ist der Schnitt aller mit mindestens zwei Haken, sonst 5 Tage; ohne vollständigen Zyklus werden 28 Tage angenommen, mehr als 45 Tage nach dem letzten Beginn gibt es keine Vorhersage. Derselbe Bereich steht im laufenden Jahr oben in der Übersicht zum Aufklappen und lädt erst beim Öffnen. Hinweise zu Verhütung und Studien will die Person nicht (27.12.2026). Phasen nach dem Abstand zum nächsten Beginn (12 bis 16 Tage davor = rund um den Eisprung). Das Vorjahr wird mitgeladen. Alles nur im Arbeitsspeicher.
- **Tracking: Nachtragen** (ab 1.13.60, Wunsch der Person, 25.12.2026): Ein Auswahlfeld mit der Rolle `nachtragen` hat die Werte 0 = nichts, 1 = offen, 2 = erledigt. Die Übersicht listet offene Tage des Jahres als Knöpfe; in der Karte einer offenen Zelle setzt ein Knopf (Text = Option 2) den Tag auf erledigt. Aktion `nachtragen` (`datum`, `feld`) ändert nur diese eine Zelle und nur von 1 auf 2.
- **Tracking: ein Tag, eine Zeile** (Wunsch der Person, 25.12.2026, ab 1.13.56): `eintragen` ersetzt die Zeile des Tages, wenn es ihn schon gibt (Antwort `ersetzt: true`), und legt sonst eine neue an. Bearbeiten alter Einträge in der App will die Person nicht.
- **Finanzen: Die Rechnung bleibt im Sheet** (Entscheidung der Person, 9.11.2026). Summen je Monat und Kategorie kommen aus den Formeln im Blatt `Analyse Monate`, damit das Sheet auch ohne App funktioniert. Die App rechnet nur aus diesen Summen weiter (Vergleich, Summe, Durchschnitt, Sparquote); kein Rechnen aus den einzelnen Buchungen. Prüfbericht und Plan der Schritte A1–A5: Projektdateien `pruefung/finanz-auswertung-bericht.md`.
- **Finanzen: `Analyse Monate` zählt alles** (Wunsch der Person, 22.12.2026). Rechts angehängt sind die Spalten AO bis AY: `Sonstiges-Out`, für jede Ausgaben-Kategorie eine Spalte `-In` und `Sonstiges-In`. „Sonstiges“ fängt alles auf, was in keiner Spalte steht (neue oder leere Kategorie), außer `Transfer` und Zeilen ohne Kategorie mit „Korrektur“ im Zweck. `Geschenke` zählt `Geschenk` und `Geschenke`. `Gesamtausgaben`, `Gesamteinnahmen` (mit Urlaub), `Monatsnetto` und `Monatsbilanz` rechnen alle Spalten mit. Neue Spalten nur rechts anhängen, nie einfügen; der Filter in Zeile 2 muss bis zur letzten Spalte reichen.
- **Finanzen: Fazit in der Auswertung** (Wunsch der Person, 22.12.2026): eigene Karte unter dem Vergleich (`js/views/finanzen-fazit.js`); alle Abbildungen bleiben. Beim aktuellen Monat und Jahr: wie viel noch übrig ist, „Dein normaler Monat“ (feste Einnahmen − Fixkosten − Ø übrige Ausgaben der letzten drei vollen Monate), ob es ohne einen Zuschuss geht, „Hier kannst du sparen“ (zuletzt teurer als in den Monaten davor). Immer: „Was auffällt“ und alle Zahlen je Kategorie. Feste Posten sind Zwecke mit Betrag im Blatt `Einstellungen`; als Zuschuss (Einnahme) gilt ein Posten ohne je gebuchte Ausgabe, den eine Rückzahlung ganz deckt. Je Kategorie werden Ausgaben und Einnahmen verrechnet (Rückzahlungen abgezogen). Gerechnet wird nur aus den Summen des Sheets, keine Namen im Code.
- **Finanzen: Monatsbudget mit Fixkosten** (Wunsch der Person, 22.12.2026): Das Budget (Spalte `Budget-Monat`) gilt für alles, auch Miete. Der Balken zeigt Fixkosten blau (noch offen blass, bezahlt kräftig, je eigener Anteil), übrige Ausgaben grün, über dem Budget rot, dazu „Noch … frei für Essen und Co.“ (`budgetTeile` in `js/views/finanzen-fazit.js`). Das Fazit nennt dieselbe Zahl. Deckt das Budget nicht einmal die Fixkosten, rechnet das Fazit mit den festen Einnahmen. „Bezahlt“ erkennt die App an den Buchungen des Monats: gleiche Kategorie und Zweck gleich dem Posten oder „<Posten> …“ (Ausnahme zu „kein Rechnen aus Buchungen“, nur für diesen Abgleich). Die Jahresansicht rechnet weiter mit `Monatsnetto`. Weiter kein Tagesbudget und kein Budget je Kategorie.
- **Finanzen: Bafög je Monat** (Wunsch der Person, 22.12.2026): Unter den drei Bafög-Kacheln stehen alle ausgezahlten Monate, je Jahr zum Aufklappen, das neueste oben und offen. Quelle ist das Blatt `Bafoeg` (Jahr, Monat, `Gesamt` ab Zeile 5), nicht die Buchungen. Monate ohne Betrag erscheinen nicht. Braucht die neue `apps-script/finanzen/Code.gs`.
- **Finanzen: Reihenfolge der Auswertung** (Wunsch der Person, 22.12.2026): 1. Auswahl und Bilanz, 2. Monatsbudget mit Fixkosten und Fix-Einnahmen, darunter die Kacheln mit Rückzahlungen, 3. Vergleich mit den Monaten davor. Danach Fazit, Ausgaben und Einnahmen als Listen mit Balken (statt Ringe), Ausgaben netto, Kategorien gegen Vorjahr, Kacheln der vier größten Kategorien mit Durchschnitt (statt fester Kacheln wie Bank und Allgemein), größte Ausgaben, letzte Buchungen, Jahresübersicht, Vermögen, Tabelle, Bafög. Personen ohne Soll-Betrag erscheinen bei den Rückzahlungen nur, wenn im Monat etwas gekommen ist.
- **Finanzen: Overlay „Abos: wer schuldet was?“** (Wunsch der Person, 22.12.2026, `js/views/finanzen-abos.js`): öffnet sich über die Kacheln mit Rückzahlungen und zeigt je Abo (feste Ausgabe mit Personen und Soll-Betrag, auch das Internet) Anteil, gezahlt und offen, oben die Summe je Person. Gerechnet wird aus den Buchungen des aktuellen und des letzten Jahres, ab der ersten Zahlung für das Abo, mit dem Soll-Betrag des jeweiligen Monats (zweite Ausnahme zu „kein Rechnen aus Buchungen“). Eine Zahlung zählt, wenn Kategorie, Abo (erstes Wort des Postens) und Name passen.
- **Finanzen: Preise mit „gilt ab“** (Wunsch der Person, 22.12.2026): Wer unter dem Zahnrad einen Betrag ändert (Posten oder Person), wählt den Monat, ab dem er gilt. Der alte Betrag bleibt für die Monate davor. Im Blatt `Einstellungen` steht beim Posten immer der neueste Betrag; das Skript legt den alten als Zeile mit `liste` = `frueher` ab (`name` = Zweck, `monate` = „bis 2026-12“, 0 = davor nichts fällig). Keine neuen Spalten. Diese Zeilen schreibt nur das Skript. Alles, was mit Soll-Beträgen rechnet (Budget, Fixkosten, Fazit, Overlay, Vorschläge beim Buchen und aus der SMS), nimmt den Betrag des Monats (`js/views/finanzen-preise.js`, im Skript `einstBetragAm_`). Zieht jemand aus: Betrag leeren, nicht die Person entfernen, sonst verschwinden offene Beträge.
- **Finanzen: Bafög, Monat und Nachzahlung** (Person, 22.12.2026): Das Bafög kommt jeweils Ende des Monats für den nächsten Monat. Im Blatt `Bafoeg` stehen nur die regelmäßigen Beträge beim Monat, für den sie gelten, Nachzahlungen nicht extra. Beträge für spätere Monate dürfen schon im Blatt stehen: Das Skript zählt sie erst ab ihrem Monat.
- **Finanzen: Bargeld-Spenden weitergeben** (Person, 22.12.2026): Bar gesammelte Spenden, die online weitergegeben werden, sind ein Nullspiel. Als Umbuchung Konto → Münzglas buchen (Kategorie `Transfer`), dann zählen sie nicht als Ausgabe.
- **Finanzen: Kreditkarte gibt es nicht mehr** (Person, 9.11.2026). Die App zeigt sie nicht mehr bei den Ständen und beim Buchen. Das Blatt `Kreditkarte` bleibt mit den alten Buchungen im Sheet und zählt in `Analyse Monate` weiter mit; das Skript kennt es weiter (`KONTEN_`). Die Einnahme `Zuhause` (Zuschuss) kommt nicht mehr, `Netto-Essen` (= `Zuhause-In − Essen-Out`) zählt darum ab jetzt wie die volle Essen-Ausgabe.
- **Finanzen: keine Finanzdaten öffentlich** (Wunsch der Person, 29.10.2026). Das Finanz-Skript darf ins Repo, weil es keine Daten,
  Beträge oder Geheimnisse enthält. Beträge, Kontostände, Buchungen und Namen erscheinen nie im Repo, auch nicht in Kommentaren,
  Beispielen oder Pull-Request-Texten.
- **Daten bleiben in den bestehenden Sheets.** Kein Export oder Import. Die neue App spricht dieselben Sheets an.
- **Jedes Skript bekommt beim Umzug eine neue Bereitstellung** (neue Adresse). Die alten Bereitstellungen sind seit dem Umstieg (1.11.2026) archiviert.
- **QR Code Generator** (`qrcode-generator` 1.4.4, Kazuhiko Arase, MIT) als lokale Datei `vendor/qrcode.js`, nur in der Visitenkarte geladen (Entscheidung der Person, 4.11.2026: kostenlos und dauerhaft, kein fremder Dienst sieht den Link).
- **Chart.js** (Finanz-Auswertung) als lokale Datei in `vendor/`, feste Version 4.4.1, statt aus dem Internet. Grund: keine fremden Server. Bestätigt von der Person am 29.10.2026 (Ringe wie bisher statt CSS-Balken; ab 1.13.47 auf Wunsch der Person vom 22.12.2026 statt der Ringe Listen mit Balken).
- **Icons** als eigene SVG-Dateien statt Google Fonts (Material Icons). Grund: keine fremden Server.
- **Erscheinungsbild** (entschieden am 29.10.2026):
  - Name Thetadex, Zeichen ϑ (kleines geschwungenes Theta, U+03D1), klassischer Serifenschnitt.
  - Icon: Karteikarte in Graphit mit weißem ϑ, sieben farbige Register-Reiter am rechten Rand, Hintergrund Kohle.
    Dateien `icons/thetadex-icon.svg` und `icons/thetadex-icon-512.png` (von der Person ins Repo kopiert).
  - Grundfarben: Kohle `#1C1B19` (Icon-Grund, Hintergrund dunkel), Graphit `#2A2826` (Kacheln dunkel), Karte im Icon `#3A3734`,
    Hintergrund hell `#F3F0EA`, Kacheln hell `#ECE8E1`, Linien hell `#D8D3CA` (seit 0.6.1 leicht beige-grau statt fast weiß, Wunsch der Person), Schrift auf Karte `#F4F2EE`.
  - Kopfzeile (Icon, Name, Einstellungen, Info) immer in Kohle `#1C1B19` mit heller Schrift, auch im hellen Modus (`--kopf-…` in `css/base.css`, Wunsch der Person, 31.10.2026).
    Die Leiste am Handy (`theme-color`) ist darum immer Kohle.
  - Pen & Paper zeigt einen W20 (`icons/w20.svg`, Flächen in Tönen der DSA-Farbe) vor der Überschrift (Wunsch der Person, wie 🥙 und 📦).
  - Bereichsfarben: Tracking `#E07A5F`, Finanzen `#8DB580`, DSA `#B5838D`, Einkauf/Essen `#D4B483`,
    Besitz `#7FA7A0`, Uni `#C9784A`, Döner `#E2A23B` (frühere Farbe von ToDos, der Reiter ist am 29.10.2026 entfallen). Blau ist erlaubt (bis 1.12.10 hieß es hier „Kein Blau“; Regel aufgehoben, Wunsch der Person, 4.12.2026).
    Damit gibt es wieder sieben Reiter, passend zum Icon.
    Ausnahme Visitenkarte (Wunsch der Person, 4.11.2026): eigene Farbe Olivgrün `#A8AE6E` (`--farbe-visitenkarte`, Kontrast 7,3:1 zur Schrift), nur für die Kachel, den Reiter und die Karte, nicht im Icon.
    Ausnahme Herbarium (Wunsch der Person, 22.11.2026): Moosgrün `#7A9455` (`--farbe-herbarium`, Kontrast 5,1:1 zur Schrift), 🌿 vor der Überschrift, Symbol Blatt, nicht im Icon.
    Ausnahme Karteikarten (Reiter ist Wunsch der Person, 28.12.2026, Farbe ist Vorschlag): Taubenblau `#7F9DC4` (`--farbe-karteikarten`, Kontrast 6,2:1 zur Schrift), 🗂️ vor der Überschrift, Symbol Kartenstapel (`icons/reiter/karteikarten.svg`), nicht im Icon.
    Ausnahme Urlaube (Reiter ist Wunsch der Person, 28.12.2026, Farbe ist Vorschlag): Meerblau `#6DB5C9` (`--farbe-urlaube`, Kontrast 7,5:1 zur Schrift), Symbol Flugzeug (`icons/reiter/urlaube.svg`, ab 1.14.4, Wunsch der Person, 28.12.2026; vorher Weltkugel), auch vor der Überschrift, nicht im Icon. Die Flaggen haben ihre echten Farben.
    Ausnahme Bucket List (Wunsch der Person, 23.11.2026): Rosé `#D98C9A` (`--farbe-bucketlist`, Kontrast 6,7:1 zur Schrift), 🎯 vor der Überschrift, Symbol Zielscheibe, nicht im Icon.
    Ausnahme Packlisten (Wunsch der Person, 23.11.2026): Flieder `#A99AC6` (`--farbe-packlisten`, Kontrast 6,7:1 zur Schrift), grüner Wanderrucksack vor der Überschrift (`icons/rucksack.svg`, ab 1.7.3 statt 🧳, Wunsch der Person), Symbol Rucksack, nicht im Icon.
    Ausnahme Projekte (Wunsch der Person, 23.11.2026): Taupe `#A39382` (`--farbe-projekte`, Kontrast 5,8:1 zur Schrift), vor der Überschrift ab 1.8.4 das eigene Bild `icons/werkzeug.svg` (Hammer und Schraubenschlüssel) statt 🛠️, weil das Emoji je nach Gerät anders aussah (am PC lila Schimmer, Wunsch der Person), Symbol Hammer, nicht im Icon. Dazu vier Statusfarben `--status-…` (Idee violett, Läuft sandgelb, Pausiert grau, Fertig grün) ab 1.8.9 als abgerundetes Feld rechts neben dem Titel mit dem Status als Wort in Schriftfarbe (Idee dafür kräftiger `#A47BD9`, Kontrast über 5:1), alle Felder gleich breit in einer Spalte (Fund 1 der Prüfung, Wunsch der Person).
    Ausnahme Aktivismus (bestätigt 30.11.2026): Lindgrün `#9DBF4E` (`--farbe-aktivismus`, Kontrast 8,2:1 zur Schrift), ✊ vor der Überschrift, Symbol Megafon (`icons/reiter/aktivismus.svg`), nicht im Icon.
    Ausnahme Traumtagebuch (Wunsch der Person, 4.12.2026): dunkles Lila, hell `#5B3A7E` mit heller Schrift darauf (`--traum-schrift`, 8:1), dunkel `#9A7BC2` mit dunkler Schrift (4,9:1); Symbol Traumfänger (`icons/reiter/traumtagebuch.svg`, Entwurf D), auch vor der Überschrift; nicht im Icon. Die Seitenleiste am PC ist dafür ab 1.13.1 196 px breit (vorher 180), lange Namen auf Kacheln trennen mit Strich.
    Die Symbole für Instagram, LinkedIn und Signal (`icons/social/`, selbst gezeichnet) haben ihre Markenfarben (Wunsch der Person, 4.11.2026).
  - Bereichsfarben auf hellem Grund nur als Fläche oder Marke, nicht als Schriftfarbe (zu wenig Kontrast nach WCAG AA).
  - Ausnahme (Wunsch der Person, 29.10.2026): Nach dem Speichern erscheint kurz ein Fenster mit grünem Haken (`--erfolg`).
    Die Tracking-Übersicht färbt Zellen mit eigenen Zellfarben (`--zelle-…` in `css/base.css`, hell und dunkel) nach Regeln
    aus dem Blatt `Einstellungen`, Spalte `farben`. Zahlen zeigt die Übersicht nicht; ab 1.13.56 zeigt ein Tipp auf eine Zelle den Wert.
  - Ausnahme (Wunsch der Person, 29.10.2026): Tracking zeigt 📊 vor der Überschrift. Finanzen zeigt 💶 vor der Überschrift, das Vermögen grün (positiv) oder rot (negativ),
    den Knopf „Ausgabe“ rot und „Einnahme“ grün (`--plus-schrift`, `--minus-schrift`, `--knopf-rot`, `--knopf-gruen`).
  - Ausnahme (Wunsch der Person, 29.10.2026): Der Reiter Döner zeigt das Emoji 🥙 vor der Überschrift und bewertet mit 10 kleinen 🥙
    statt einer Auswahlliste. Seine Knöpfe sind in der Döner-Farbe mit dunkler Schrift (`--schrift-auf-farbe`).
- **Wer sieht was** (Plan Version 1, 29.10.2026):
  | Bereich | Person | Partner*in | Ohne Passwort |
  | --- | --- | --- | --- |
  | Tracking, Finanzen, Besitz | lesen, ändern | – | – |
  | Einkauf und Essen | lesen, ändern | lesen, ändern | – |
  | Uni (alle Zeiten, auch Arbeit und Zug), Bucket List, Projekte | lesen, ändern | lesen, ändern (ab 1.8.3, vorher Uni und Bucket List nur lesen) | – |
  | DSA-Bögen | lesen, ändern | – | Gruppen-Link (ab 1.13.8): alle Bögen nur lesen; gespielte Abenteuer, Sessions und Bilder anlegen, ändern, weich löschen; nie DM und Ideen. Alte Links je Bogen: ein Bogen, nur lesen |
  | Visitenkarte | lesen, Links verwalten (eigenes Passwort `KARTE_PIN`); ändern nur im Sheet | – | eine Karte per Link, nur lesen; E-Mail und Telefon gleich sichtbar (ab 1.2.8) |
  | Amrum-Spaziergänge | lesen, laden, löschen | – (mit Familien-Passwort: alle sehen, eigene laden, nicht löschen) | – |
  | Döner | lesen, bewerten; löschen nur im Sheet | wie alle | lesen, bewerten |
- **Besitz: keine Daten öffentlich** (Wunsch der Person). Wie bei Finanzen: keine Gegenstände, Orte oder Preise im Repo.
  Auch die Namen bei „Ausgeliehen an“ stehen nur im Sheet „Leben“, nie im Repo, in Beispielen oder Pull-Request-Texten.
- **Besitz, Blatt `besitz` im Sheet „Leben“** (Etappe 3): Spalten `id, name, kategorie, ort, anzahl, kaufpreis, kaufdatum, notiz,
  erstellt_am, geaendert_am, geloescht, gehoert_zu, bild, ausgeliehen_an, ausgeliehen_anzahl, ausmisten`, dahinter die freiwilligen `unklar`, `nutzungen`, ab 1.13.36 `groesse`. Pflicht: Name (80), Kategorie (40), Ort (130, siehe Unterorte), Anzahl (0 bis 9999).
  Freiwillig: Kaufpreis (bis 1.000.000 €), Kaufdatum (nicht in der Zukunft), Notiz (300), Ausgeliehen an (60), davon ausgeliehen (ganze Zahl 1 bis Anzahl, leer = alle, nur mit „Ausgeliehen an“). `einrichten` ergänzt fehlende Spalten am Ende.
  Orte und Kategorien haben kein eigenes Blatt: Die Auswahl entsteht aus der Liste, Umbenennen im Sheet mit „Suchen und ersetzen“.
  Keine Summe der Kaufpreise (Wunsch der Person). Ändern schickt `geaendert_am` mit; ist die Zeile inzwischen anders, speichert das Skript nicht.
  Löschen ist weich (`geloescht = TRUE`, im Sheet zurückholbar); Zubehör einer gelöschten Hauptsache bleibt als eigene Sache.
  Unterorte (ab 1.3.20, Wunsch der Person, 15.11.2026): `ort` hat bis zu drei Ebenen, getrennt mit „ / “ (zum Beispiel „Zimmer / Regal / Kiste“).
  Im Formular drei Felder (Ort, Darin, Darin), je bis 40 Zeichen, die Auswahl zeigt nur Unterorte des gewählten Oberorts. Der Ort-Filter ist ein Baum:
  Ein Oberort zeigt auch alles in seinen Unterorten. Liste je Raum mit kleineren Überschriften je Unterort; Übersicht „Je Ort“ eingerückt.
  Ausmisten (ab 1.3.20): Spalte `ausmisten`, leer = nein, sonst `offen`, `verkaufen`, `verschenken`, `entsorgen` (prüft das Skript). Filter „Ausmisten“, Kachel und Tabelle in der Übersicht.
  Suche und Zubehör (ab 1.9.3, Wunsch der Person, 24.11.2026): Passt die Hauptsache zum Suchwort, steht ihr ganzes Zubehör aufgeklappt mit da, auch ohne das Suchwort (die übrigen Filter gelten weiter).
  Zubehör nur eine Ebene. Anzahl 0 heißt „nicht mehr da“: ausgeblendet, außer mit Zubehör oder mit „Items mit Anzahl 0“ im Filter Ausgeliehen / Ausmisten (bis 1.4.2 ein Haken).
  Liste kompakt (ab 1.3.21, Wunsch der Person): am Handy nur Name, rechts die Anzahl und die Zeile mit Zubehör, Bild, ausgeliehen, ausmisten; am PC Spalten Name, Anzahl, Kaufpreis, Kaufdatum.
  Ab 1.3.22 (Wunsch der Person, 16.11.2026): In der App heißen Sachen „Items“ (Spalten und Code bleiben `sachen`/`besitz`). Der Listenkopf (Titel, Unterreiter, Suche, Filter, Sortierzeile) scrollt mit (ab 1.3.27 wieder, Wunsch der Person: fest nahm er am PC zu viel Platz weg); nur die Kopfzeile der App bleibt angeheftet. Die Sortierzeile (Name, Anzahl, Kaufpreis, Kaufdatum) steht am PC einmal oben unter den Filtern, darunter die Orte als Überschriften.
  Zubehör bleibt aufklappbar, steht aber eingerückt in der Kachel der Hauptsache (am PC mit innerer Linie).
  Tipp auf ein Item zeigt erst seine Daten mit Bild; darin lassen sich Ausleihen (Haken und Name) und Ausmisten (Haken und Art) direkt ändern, „Übernehmen“ speichert. „Bearbeiten“ öffnet das Formular. Nach dem Speichern schließt es sich, der Ort bleibt stehen.
  Unklar (ab 1.3.25, Wunsch der Person, 16.11.2026): freiwillige Spalte `unklar` am Ende des Blatts, nur im Sheet gepflegt (die App ändert sie nie, Speichern verlangt sie nicht).
  Leer = klar, sonst ein kurzer Text, was zu klären ist. Die Kachel ist dann gelb (`--besitz-unklar`), das Fenster zeigt „Unklar“ mit dem Text, die Suche findet ihn.
  Nutzungen (ab 1.7.2, Wunsch der Person, 23.11.2026): freiwillige Spalte `nutzungen` am Ende des Blatts, ein Zähler (zum Beispiel beim Wasserfilter). Leer = kein Zähler. Das Fenster zeigt „Nutzungen“, das Formular kann die Zahl setzen (geschickt wird sie nur, wenn sie dort geändert wurde). + und − gibt es in den Packlisten.
  Größe (ab 1.13.36, Wunsch der Person, 12.12.2026): freiwillige Spalte `groesse` am Ende des Blatts (Text, höchstens 20 Zeichen, zum Beispiel XL, 42, W36/L34). Liste am PC: Spalten Name, Anzahl, Größe (Kaufpreis und Kaufdatum stehen nur noch im Fenster und im Formular, Wunsch der Person); am Handy steht die Größe klein rechts neben der Anzahl. Das Fenster zeigt „Größe“, die Suche findet sie, kein Filter (Wunsch der Person). Das Formular schickt `groesse` nur, wenn sie dort geändert wurde (wie `nutzungen`).
    Einmalige Übernahme aus der Notiz: eigene Datei `apps-script/leben/Groesse.gs` im selben Skript, Funktionen `groessePruefen` (ändert nichts, nur Protokoll) und `groesseUebernehmen`. Übernommen wird nur Eindeutiges (genau einmal „Größe X“, X ein Wort, danach höchstens eine Klammer); der Text „Größe …“ fällt dann aus der Notiz, `geaendert_am` wird neu gesetzt. Unklares bleibt in der Notiz, die Spalte leer.
  Nicht mehr im Besitz (ab 1.13.37, Wunsch der Person, 12.12.2026): heißt Anzahl 0, keine neue Spalte. Im Fenster Haken „nicht mehr im Besitz“ neben Ausleihen und Ausmisten (setzt die Anzahl auf 0, ohne Haken wieder auf 1). Die Liste zeigt solche Items mit Suchwort auch ohne Filter, mit dem Label „📭 nicht mehr im Besitz · verkauft“ (der Wert bei Ausmisten sagt, wie: offen = ausgemistet, verkaufen = verkauft, verschenken = verschenkt, entsorgen = entsorgt). Sie zählen nirgends als Items (Trefferzahl, Orts-Überschriften, Übersicht). Der Filterwert „Items mit Anzahl 0“ heißt jetzt „Nicht mehr im Besitz“.
  Übersicht zählt Items mit Anzahl über 0, Zubehör eingeschlossen, als Items und als Stück (ohne Hinweistext darunter). Ab 1.13.36 (Wunsch der Person): Tipp auf die Kachel „ausgeliehen“ bzw. „ausmisten“ öffnet die Liste mit dem Filter „Ausgeliehen“ bzw. „Ausmisten (alle)“ (Wert `mist:ja`, steht nur in der Auswahl, solange die Kachel ihn gesetzt hat).
  Trefferzahl (ab 1.13.5, Wunsch der Person, 4.12.2026): Mit Suche oder Filter steht neben der Suche „21 von 300 Items · 23 Stück“; Stück = Anzahlen der passenden Items zusammen (zum Beispiel alle T-Shirts, auch drei gleiche in einem Eintrag). Ab 1.13.6 stehen Items und Stück auch an jeder Orts- und Unterort-Überschrift der Liste („12 Items · 15 Stück“; ab 1.13.36 hier und neben der Suche in zwei Zeilen untereinander, Wunsch der Person): gezählt wird, was dort zu sehen ist, Zubehör eingeschlossen; eine Hauptsache, die nur wegen ihres Zubehörs dasteht, zählt nicht mit.
  Bild-Kacheln (ab 1.3.23, Wunsch der Person, 16.11.2026): Items der Kategorien Filme, Bücher (auch „Bücher und Hefte“) und Spiele stehen je Ort als Kacheln nebeneinander (Handy zwei, PC vier je Reihe), ab 1.3.24 nur, wenn oben im Filter diese Kategorie gewählt ist (sonst Zeilen wie alle anderen), oben das Bild (ohne Bild ein Zeichen 🎬 📚 🎲), darunter der Name.
  Erkannt am Anfang der Kategorie (`GALERIE` in `js/views/besitz.js`). Bilder lädt die Liste erst, wenn die Kachel fast zu sehen ist, höchstens drei gleichzeitig, nur im Arbeitsspeicher.
- **Herbarium, Sheet „Leben“** (Etappe 13, Plan eingearbeitet am 22.11.2026). Reiter `#/herbarium`, Skript `leben`, nur die Person (`APP_PIN`), kein Teilen, kein Partner-Zugang.
  Am Handy nur als Kachel, am PC auch in der Seitenleiste (`nurBreit`). Der Eintrag „Herbarium“ im Besitz bleibt; die Inhalte des Herbariums kommen nicht in den Besitz (Wunsch der Person).
  Ziel: Pflanzen kennen und lernen; das Herbarium aus Papier führt die Person weiter, die App zeigt je Pflanze, ob sie darin ist. Später sollen Tiere (Fauna) dazukommen können.
  - **Herbarium** (ab 1.13.68 ohne Unterreiter, die Karten haben einen eigenen Reiter, Wunsch der Person, 28.12.2026): Pflanzenliste A–Z (deutscher Name, lateinischer Name, rechts „Nr. 12“ oder „fehlt noch“), Suche, Filter Gruppe, Familie, Herbarium; Tipp zeigt alle Angaben, darin „Im Herbarium“ mit Nummer, Funddatum, Fundort direkt ändern („Übernehmen“). „+ Neue Pflanze“ und „Bearbeiten“ öffnen das Formular.
  - **Reiter Karteikarten** `#/karteikarten` (ab 1.13.68, Wunsch der Person, 28.12.2026; dieselbe Datei `js/views/herbarium.js`, `ctx.bereich.id` unterscheidet). Übersicht (ab 1.13.70, Wunsch der Person, 28.12.2026): eine Zeile je Fachbereich, zuerst SRE, Flora, Fauna, danach eigene A–Z, mit Zahl der Karten, „n dran“ und Balken „x % gekonnt“.
    Ein Fachbereich hat Unterbereiche: Im Blatt `karten` steht in `kategorie` „Fachbereich: Unterbereich“ (zum Beispiel „SRE: Baustile“), ohne Doppelpunkt ist es ein eigener Fachbereich ohne Unterbereiche. Fest sind „Pflanzenarten“ unter Flora und „Tierarten“ unter Fauna (Blatt `arten`, `reich` = `flora` bzw. `fauna`). Die Namen „Pflanzen“ und „Tiere“ sind für eigene Karten gesperrt.
    „Gemischt lernen“ im Fachbereich mischt die Karten aller Unterbereiche (Wunsch der Person: übt mehr); auf der Karte steht klein der Unterbereich. Ein Tipp auf einen Unterbereich zeigt dessen Karten, dort lässt er sich auch einzeln lernen.
    Gekonnt = Fach 5, also mindestens viermal hintereinander gewusst (`GEKONNT_AB`, Wunsch der Person, 28.12.2026), abgerundet. Der Balken im Bereich zählt immer alle Karten, auch mit Filter.
    Im Unterbereich: Filter Gruppe, Familie, Gattung (Pflanzen- und Tierarten) und Herbarium (nur Pflanzenarten), die fünf Fächer, „Lernen (n)“ und die Liste mit „+ Neue Pflanze“, „+ Neues Tier“ oder „+ Neue Karte“.
    Tiere haben dieselben Felder wie Pflanzen, nur ohne „Im Herbarium“. Sie stehen nur bei den Karteikarten, nicht im Reiter Herbarium.
  - **Lernen mit 5 Fächern** (Leitner, bestätigt): neu = Fach 1. „Gewusst“ = ein Fach weiter (höchstens 5), „Nicht gewusst“ = Fach 1. Dran: Fach 1 immer, Fach 2 nach 1 Tag, 3 nach 3, 4 nach 7, 5 nach 14 Tagen (`WARTEN_TAGE`); Haken „Alle Karten“. Reihenfolge: niedrige Fächer zuerst, darin gemischt.
    Vorne bei Pflanzen der deutsche Name, sonst die Vorderseite; „Umdrehen“ zeigt alles. Die Marke „im Herbarium · Nr.“ oder „fehlt noch“ steht auf beiden Seiten (Wunsch der Person).
    Antworten gehen im Hintergrund nacheinander an `herbar_gelernt`; nicht gesendete bleiben im Arbeitsspeicher mit „Nochmal senden“ (nichts im Gerät).
  - **Gattung** ist das erste Wort des lateinischen Namens (keine eigene Spalte). Gruppen mit Komma getrennt, bekannte zum Antippen.
  - Blatt `arten` (eine Zeile je Pflanze, später auch Tier): `id, reich` (`flora`, später `fauna`), `name` (Pflicht, 80), `latein` (80), `familie` (80), `gruppen` (200), `eigenschaften`, `merkmale`, `notiz` (je 3000, Zeilenumbrüche bleiben), `bilder` (JSON, höchstens 5), `im_herbar`, `herbar_nr` (Text, 20), `gefunden_am` (nicht in der Zukunft), `fundort` (100, kein GPS), `fach` (1 bis 5), `gelernt_am`, `erstellt_am, geaendert_am, geloescht`.
    Blatt `karten`: `id, kategorie` (Fachbereich, Pflicht, 40), `vorne` (Pflicht, 300), `hinten` (3000, Zeilenumbrüche bleiben), `bilder`, `fach`, `gelernt_am` + Standardspalten. Höchstens 3000 Zeilen je Blatt. Zu lange Texte lehnt das Skript ab.
    Warum zwei Blätter im Sheet „Leben“ statt eigenem Sheet (Frage der Person): Ein eigenes Sheet bräuchte ein eigenes Skript und eine neue Adresse und lohnt nur bei anderem Zugriff. Eine Zeile je Pflanze mit Herbarium-Angaben und Lernstand.
    Viele Pflanzen auf einmal: Zeilen direkt ins Blatt einfügen; fehlende `id` ergänzt `herbar` beim Laden.
  - Aktionen (nur `APP_PIN`, alle mit `LockService`): `herbar` (alles), `herbar_speichern` (`blatt`, ohne `id` neu, sonst mit `geaendert_am`; Felder, die nicht mitkommen, bleiben; `bilder` nur behaltene), `herbar_loeschen` (weich), `herbar_bild` (ein Bild anhängen, Ordner „Thetadex Herbarium“, Skripteigenschaft `HERBAR_ORDNER`), `herbar_gelernt` (`blatt`, `id`, `gewusst`; ändert nur `fach` und `gelernt_am`, nicht `geaendert_am`). `bild` liest auch Bilder aus `arten` und `karten`.
  - Datenschutz: Fundort und Funddatum nur als Text im Sheet „Leben“. Keine Pflanzenlisten, Karten oder Fundorte im Repo. Prüfung: `pruefung/etappe-13-herbarium-bericht.md` (zwei kleine Funde im Skript, zum nächsten Umbau von `leben`).
- **DSA teilen:** Jeder Bogen hat einen zufälligen, langen Freigabe-Schlüssel (Spalte `freigabe` im Blatt `boegen`).
  Der Link enthält die Skript-Kennung und diesen Schlüssel, nie das Passwort. „Neuen Link erstellen“ macht alte Links ungültig.
  Die geteilte Ansicht zeigt den ganzen Bogen, aber keine Knöpfe zum Ändern. Grund: Bögen sollen ohne Passwort an andere gehen.
  - **Gruppen-Link** (ab 1.13.8, Entscheidung der Person, 5.12.2026: „Bögen und Abenteuer immer öffentlich, Abenteuer darf jeder bearbeiten“, Weg „ohne Schlüssel“ wie Döner):
    `#/pnp/<skript>`. Ganz ohne Link geht es nicht, weil die Skript-Adresse nicht ins Repo darf. Der Knopf „🔗 Teilen“ zeigt den Link; neue Links je Bogen gibt es nicht mehr, alte gehen weiter, bis sie beendet sind („Alten Link beenden“).
    Alle Bögen nur lesen (ohne Notiz, Verlauf, Schlüssel; Zähler mit aktuellem Stand), gespielte Abenteuer mit Sessions und Bildern anlegen, ändern und weich löschen (zurückholbar im Sheet). Ändern überschreibt, es gibt keine alten Fassungen (Entscheidung der Person). Nie DM, nie Abenteuerideen.
    Schalter: Skripteigenschaft `OEFFENTLICH` = `ja` (an), alles andere oder fehlt = aus (Meldung „gerade nicht öffentlich“). Neue Adresse nur durch eine neue Bereitstellung des Skripts (Bereitstellungen verwalten → alte archivieren → neue Bereitstellung), dann in den Einstellungen die neue Adresse eintragen.
    Aktionen im Skript `dsa`: `offen` (lesen, mit `bild` = `bogen:<id>` oder Kennung eines Abenteuerbilds), `offen_abenteuer_speichern`, `offen_abenteuer_loeschen`, `offen_session_speichern`, `offen_session_loeschen`, `offen_abenteuer_bild`, `offen_abenteuer_bild_weg`.
    Grenzen für alle Besucher zusammen: 150 Änderungen je 10 Minuten, 40 Bilder je Stunde. Besucher bekommen nichts ins Gerät geschrieben (gewählter Bogen nur im Arbeitsspeicher).
- **Packlisten, Sheet „Leben“** (Etappe 15, Plan eingearbeitet am 23.11.2026). Reiter `#/packlisten`, Skript `leben`, nur die Person (`APP_PIN`), kein Teilen, kein Partner-Zugang.
  Am Handy nur als Kachel, am PC auch in der Seitenleiste (`nurBreit`). Hinweise im Code auf `docs/PLAN-ETAPPE-15.md` meinen diesen Abschnitt.
  - **Ziel:** feste Listen je Anlass (Wunsch der Person: keine Vorlagen, keine Kopien je Reise). Namen der Listen stehen nur im Sheet. Ab 1.13.54 wählt ein Dropdown die Liste (Wunsch der Person, 23.12.2026; vorher Unterreiter), Gruppen „Feste Listen“, „Einmalig“, „Geschlossen“. „+ Neue Liste“ legt eine feste Liste mit dem ersten Eintrag an.
  - **Einmalige Listen** (ab 1.13.54, Wunsch der Person, 23.12.2026) für einzelne Termine: „+ Neue Liste“ mit Haken „Einmalig“, nur der Name. Über der Liste (nicht im Fenster) steht eine Suchleiste: Item aus dem Besitz (Anzahl größer 0; ab 1.13.55 nur der Name, der Ort nur bei gleichen Namen), Anzahl, „Hinzufügen“. Gruppe = Kategorie im Besitz. Der Besitz wird nur gelesen, seine Anzahl ändert sich nie. Jedes Item nur einmal je Liste.
    „Liste schließen“ (Rückfrage, wenn Eingepacktes noch nicht zurück ist) oder von selbst, sobald alle Einträge „Zurück“ haben. Geschlossene Listen bleiben im Dropdown zum Ansehen, sind gesperrt und lassen sich „Wieder öffnen“. Eine leere Liste wird beim Schließen weich gelöscht. Der Zähler „Nutzungen“ steht hier nur bei Items, die im Besitz schon einen Zähler haben.
    Blatt `pack_listen`: `id, name, geschlossen_am, erstellt_am, geaendert_am, geloescht` (`geschlossen_am` leer = offen). Nur einmalige Listen stehen darin; umbenennen dann in beiden Blättern. Fehlt das Blatt, gehen die festen Listen weiter.
  - **Eintrag:** Name (Pflicht, 80), Gruppe (40), Anzahl (freiwillig, 1 bis 999), keine Notiz. Zwei Haken „Hin“ (eingepackt) und „Zurück“ (wieder eingepackt); ein Tipp speichert sofort, bei Fehler springt der Haken zurück.
    „Alle Haken weg“ (mit Rückfrage) leert eine Liste. Oben „Hin x / y · Zurück x / y“.
  - **Reihenfolge:** Gruppen und Einträge mit Pfeilen ^ v (gespeichert kurz nach dem letzten Tippen). Gruppen stehen in der Reihenfolge ihres ersten Eintrags. Neue Einträge kommen ans Ende ihrer Gruppe.
  - **Zähler „Nutzungen“** (Wunsch der Person, zuerst für einen Wasserfilter): freiwillige Spalte `nutzungen` im Blatt `besitz` (0 bis 1.000.000, leer = kein Zähler). Ein Eintrag kann im Formular auf ein Item im Besitz zeigen („Item aus dem Besitz“, Suchfeld mit Liste, Spalte `besitz_id`).
    Ist der Eintrag bei „Hin“ abgehakt, steht über der Liste „Name · Nutzungen 24“ mit − und + (Aktion `besitz_nutzung`, nie unter 0). Im Besitz zeigt das Fenster „Nutzungen“, das Formular setzt die Zahl (gesendet nur, wenn dort geändert). Ohne Netz siehe die Ausnahme unten.
  - **Blatt `packliste`:** `id, liste, gruppe, name, anzahl, hin, zurueck, reihenfolge, besitz_id, erstellt_am, geaendert_am, geloescht`. Feste Listen haben kein eigenes Blatt (Name als Text in `liste`, umbenennen mit „Suchen und ersetzen“). `hin`, `zurueck`: `TRUE` oder leer. Höchstens 50 Listen, 2000 Einträge (geschlossene zählen nicht mit). Löschen ist weich.
  - **Aktionen** (nur `APP_PIN`, alle mit `LockService`): `packliste` (lesen, mit Zählern der verknüpften Items; ohne Sperre, außer eingefügte Zeilen haben keine `id`), `pack_speichern`, `pack_haken`, `pack_loeschen`, `pack_zuruecksetzen`, `pack_reihenfolge` (eine Liste; ändert `geaendert_am` nicht), `besitz_nutzung`, ab 1.13.54 `pack_liste_neu` (`name`) und `pack_liste_schliessen` (`name`, `zu`). Haken und Zähler ändern `geaendert_am` nicht.
  - **Aussehen:** Flieder `#A99AC6` (siehe „Erscheinungsbild“), grüner Wanderrucksack `icons/rucksack.svg` vor der Überschrift, Reiter-Symbol Rucksack.
- **Bucket List, Sheet „Gemeinsam“** (Etappe 14, Plan eingearbeitet am 29.11.2026). Reiter `#/bucketlist`, Skript `gemeinsam`. Person und Partner*in dürfen alles (ab 1.8.3, Entscheidung der Person, 23.11.2026; vorher Partner*in nur lesen).
  Am Handy nur als Kachel, am PC auch in der Seitenleiste (`nurBreit`). Hinweise im Code auf `docs/PLAN-ETAPPE-14.md` meinen diesen Abschnitt.
  **Ab 1.13.53 kein eigener Reiter mehr** (Wunsch der Person, 23.12.2026): Die Listen sind Unterreiter im Reiter „Projekte & Bucket“ (siehe „Projekte“), im Rosé der Bucket List. `#/bucketlist` leitet nach `#/projekte/bucket` weiter. `js/views/bucketlist.js` liefert nur noch den Teil (`bucketTeil`), die Leiste baut `js/views/projekte.js`. Sheet und Skript bleiben gleich.
  - **Ziel:** Ziele mit Titel (Pflicht, 80), Notiz (1000, Zeilenumbrüche bleiben), Haken mit Datum „erreicht am“ und einem Bild. Höchstens 500 Ziele.
  - **Liste:** oben „Noch offen“, unten „Erreicht“ (mit Datum), beide mit Pfeilen ^ v sortierbar (wie die Abteilungen der Einkaufsliste; gespeichert kurz nach dem letzten Tippen, sonst „Nochmal speichern“). Neue Ziele und gerade erreichte stehen in ihrer Gruppe ganz oben.
    Haken abnehmen = zurück nach oben zu den offenen, Datum weg. „Erreicht am“ lässt sich im Formular von Hand ändern (nicht in der Zukunft, prüft die App).
    Ein Tipp auf den Titel klappt auf (Bild, Notiz, „erreicht am“, „Bearbeiten“), noch ein Tipp klappt zu. Formular: Titel, Notiz, Liste, Bild (hochladen oder Drive-Link, ×), „Erreicht am“ (leer = offen), Löschen.
  - **Weitere Listen** (ab 1.6.2, Wunsch der Person, 23.11.2026): Die Hauptliste heißt „Bucket List“ (Spalte `liste` leer; bis 1.13.52 „Meine“). Jede weitere Liste ist ein Unterreiter (ab 1.13.53 in der Leiste von „Projekte & Bucket“ nach der Hauptliste, A–Z).
    Eine neue Liste entsteht, wenn ein Ziel im Formular unter „Liste“ einen neuen Namen bekommt (groß und klein egal). Die Namen stehen nur im Sheet, nie im Repo.
  - **Blatt `bucketlist`:** `id, titel, notiz, erledigt_am, reihenfolge, bild, erstellt_am, geaendert_am, geloescht, liste`, ab 1.13.61 `projekt` (leer oder die `id` eines Projekts, siehe „Verbund“ unter Bingo). `erledigt_am` leer = offen, sonst `JJJJ-MM-TT`. `reihenfolge`: kleine Zahl = oben, offene und erreichte je Liste für sich. `bild`: eine Drive-Kennung oder leer. `liste` (40) leer = Hauptliste. Löschen ist weich.
  - **Bilder:** hochgeladene im privaten Drive-Ordner „Thetadex Bucket List“ der Person (Skripteigenschaft `BUCKET_ORDNER`, legt `einrichten` an). `bild` liest nur Bilder, die bei einem nicht gelöschten Ziel stehen. Nur im Arbeitsspeicher, nichts im Gerät.
  - **Aktionen** (beide Rollen, Schreiben mit `LockService`): `bucket` (lesen), `bucket_speichern` (ohne `id` neu, sonst mit `geaendert_am`; `liste` und `erledigt_am` fehlen = bleiben; `bild` nur behalten oder leer), `bucket_haken`, `bucket_bild`, `bucket_loeschen`, `bucket_reihenfolge` (ändert nur `reihenfolge`, nicht `geaendert_am`).
  - **Aussehen:** Rosé `#D98C9A` (siehe „Erscheinungsbild“), 🎯 vor der Überschrift, Reiter-Symbol Zielscheibe `icons/reiter/bucketlist.svg`.
  - Datenschutz: nur Ziele (Titel, Notiz, Datum, Bild) im Sheet „Gemeinsam“, das mit niemandem geteilt wird. Über die Partnerin oder den Partner wird nichts gespeichert. Keine Ziele, Listennamen oder Bilder im Repo.
- **Aktivismus, Sheet „Aktivismus“** (Etappe 20, Plan eingearbeitet am 4.12.2026). Reiter `#/aktivismus`, Skript `aktivismus`, nur die Person (`APP_PIN`), kein Partner-Zugang, kein Teilen.
  - **Wer schreibt:** Plan und Captions entstehen in einem anderen Claude-Projekt der Person. Es schreibt über die Google-Sheets-Anbindung direkt ins Sheet, Spalten A bis L (Entscheidung der Person, 30.11.2026; verworfen: JSON-Dateien im Drive, Notion/Airtable). Thetadex schreibt „gepostet am“ und Link (M, N) und ausnahmsweise die Plan-Felder, dann `geaendert_von` (O) = `thetadex`. Regeln, Stil, Hashtags und die Anleitung für das andere Projekt sind lebende Google Docs im Drive-Ordner der Person (nicht im Repo, Thetadex liest sie nicht). Sheet- und Ordner-Kennungen nie ins Repo.
  - **Blatt `uploadplan`**, Kopfzeile 1, eine Zeile je Beitrag **und Kanal** (Captions für Instagram und LinkedIn sind immer verschieden, Person 30.11.2026): `id` (3–40 Zeichen aus Buchstaben, Ziffern, `-`, `_`; `app-…` = in Thetadex angelegt), `datum` (`JJJJ-MM-TT`, leer = ohne Termin), `uhrzeit` (`HH:MM` oder leer), `kanal` (`instagram` oder `linkedin`; altes `instagram,linkedin` liest das Skript noch, die App zeigt ⚠), `art` (`post`, `karussell`, `reel`, `story`, `artikel`, `sonstiges`), `titel` (Pflicht, 100), `caption` (3000, Zeilenumbrüche bleiben), `hashtags` (500; LinkedIn höchstens 5 oder leer), `status` (`idee`, `entwurf`, `fertig`, `geplant`, `verworfen`), `serie` (60), `text_datei` (120, nur Hinweis), `notiz` (1000, Zeilenumbrüche bleiben), `gepostet_am`, `link` (nur `https://`, 300), `geaendert_von` (`plan` oder `thetadex`). B, C, M als Text formatiert. Texte mit `=`, `+`, `-`, `@` am Anfang mit Hochkomma. Keine Zeilen löschen, sondern `verworfen`. Höchstens 2000 Zeilen.
  - **Skript:** `ping`, `uploadplan` (alle außer `verworfen`, dazu `fehler` je Zeile mit Grund, `heute`, `zuViele`), `upload_gepostet` (`id`, `gepostet_am` leer = wieder offen, nicht in der Zukunft, `link`; schreibt nur M und N), `upload_speichern` (Plan-Felder ändern mit Fingerabdruck `stand` = MD5 von A bis L, sonst Fehler `veraltet` „Inzwischen geändert“; ohne `id` neue Zeile `app-…`). `einrichten` legt Blatt und fehlende Spalten an. Kein Drive-Zugriff.
  - **App:** Unterreiter „Uploadplan“ (weitere später, wenn die Person sie festlegt). Ab 1.12.6 ein **Board** mit den Spalten Idee, Entwurf, Fertig, Geplant (nach `status`) und Gepostet (nach `gepostet_am`, neueste oben, zuerst 10), ab 1.12.7 **eine Reihe je Kanal** (Instagram oben, LinkedIn darunter). Offene Karten nach Datum und Uhrzeit, ohne Termin zuletzt; überfällig (Datum vorbei, nicht gepostet) mit rotem Rand und Wort. Am PC alle Spalten nebeneinander (Seite ab 1024 px breiter), am Handy eine Spalte mit Knöpfen, Wischen wechselt. Kein Ziehen mit dem Finger. Filter Kanal.
    Ein Tipp öffnet den Beitrag: „← Zurück“ / „Weiter →“ und Auswahl „Status“ mit Knopf „Status setzen“ (ab 1.12.10, Fund 2 der Prüfung; schreibt `status` über `upload_speichern`; den Status pflegt meist das andere Projekt, in der App ändern geht trotzdem, Person 3.12.2026), „Caption kopieren“ (Caption, Leerzeile, Hashtags), „Gepostet“ (Datum, Link freiwillig), „Bearbeiten“, „+ Neuer Beitrag“. Unten „Fehler im Plan“. Daten nur im Arbeitsspeicher.
  - **Startseite** (ab 1.12.8, Wunsch der Person, 4.12.2026): Aktivismus nicht zwischen den Kacheln, sondern darunter als eigener Bereich „✊ Aktivismus“ mit einer Kachel je Unterreiter (`startBereich` in `BEREICHE`). Am PC in der Seitenleiste, am Handy nicht in der Leiste unten (`nurBreit`).
- **Traumtagebuch, Sheet „Leben“** (Etappe 21, Plan eingearbeitet am 4.12.2026). Reiter `#/traumtagebuch`, Skript `leben`, nur die Person (`APP_PIN`), kein Teilen, kein Partner-Zugang, keine eigene Sperre (Entscheidungen der Person).
  Kachel auf der Startseite ganz hinten (nach Packlisten), am PC auch in der Seitenleiste, am Handy nicht in der Leiste unten (`nurBreit`). Hinweise im Code auf `docs/PLAN-ETAPPE-21.md` meinen diesen Abschnitt.
  - **Ziel:** Träume nach dem Aufwachen aufschreiben und wiederfinden. Ein Eintrag hat genau zwei Felder: **Datum** (die Nacht, Tag des Aufwachens, Vorgabe heute, nicht in der Zukunft) und **Text** (Pflicht, 10.000 Zeichen, Zeilenumbrüche bleiben). Mehrere Träume in einer Nacht = mehrere Einträge.
  - **Schlafdauer:** Neben dem Datum steht „Schlaf: 7,5 h“, der Wert des Tracking-Felds „Schlaf“ (Zahl in Stunden) vom **selben Tag**: Die Person trägt abends ein, wie lange sie letzte Nacht geschlafen hat. Die App holt ihn beim Anzeigen mit der Tracking-Aktion `tabelle` (nur die Jahre, in denen Träume stehen), nur im Arbeitsspeicher und nur die Werte von „Schlaf“ (die übrigen Felder verwirft die App gleich nach dem Laden, ab 1.13.4, Fund 2); nichts wird kopiert, das Tracking-Skript bleibt unverändert. Kein Zusammenlegen von Tracking und Traumtagebuch in ein Sheet (Frage der Person, 4.12.2026: lohnt nicht). Feldname fest im Code, siehe Ausnahme unten.
  - **Liste:** oben „+ Neuer Traum“ (Formular Datum, Text, Cursor im Text), darunter Suche (Text und Datum, nur im Gerät) und die Träume, neueste Nacht zuerst, je Monat eine Überschrift. Je Traum Wochentag und Datum, Schlafdauer und zwei Zeilen Vorschau; ein Tipp klappt den ganzen Text auf mit „Bearbeiten“. Löschen im Formular (mit Rückfrage, weich). Das Fenster schließt nur mit ×, Abbrechen oder nach dem Speichern, nicht mit Escape oder der Zurück-Geste; ist schon etwas getippt, fragen × und Abbrechen „Den getippten Text verwerfen?“ (ab 1.13.4, Fund 1 der Prüfung).
  - **Blatt `traeume`:** `id, datum, text, erstellt_am, geaendert_am, geloescht`. `datum` als Text `JJJJ-MM-TT`, Text über `bereinigeLang_`. Höchstens 5000 Träume. Fehlende `id` (von Hand eingefügte Zeilen) ergänzt `traeume` beim Laden.
  - **Aktionen** (nur `APP_PIN`, Schreiben mit `LockService`): `traeume` (lesen, ohne Sperre, außer eine `id` fehlt), `traum_speichern` (ohne `id` neu, sonst mit `geaendert_am`), `traum_loeschen` (weich, mit `geaendert_am`).
  - **Aussehen:** dunkles Lila (siehe „Erscheinungsbild“), Traumfänger `icons/reiter/traumtagebuch.svg` als Reiter-Symbol und vor der Überschrift.
  - Datenschutz: Trauminhalte sind sehr privat. Nur im Sheet „Leben“, das mit niemandem geteilt wird; in der App nur im Arbeitsspeicher, nichts im Gerät. Keine Trauminhalte im Repo, in Beispielen oder Pull-Request-Texten. Wer das entsperrte Handy mit eingeloggter App hat, kann die Träume lesen (wie Tracking; eine eigene Sperre will die Person nicht).
- **Urlaube, Sheet „Leben“** (Etappe 22, Wunsch der Person, 28.12.2026). Reiter `#/urlaube`, Skript `leben`, nur die Person (`APP_PIN`), kein Teilen. Am Handy nur als Kachel, am PC auch in der Seitenleiste (`nurBreit`).
  - **Unterreiter Länder:** oben „n Länder auf n Kontinenten“, darunter je besuchtem Kontinent Umriss, Name und die Flaggen A–Z. Ein Tipp auf eine Flagge zeigt alle Reisen in das Land (wann und wo, neueste zuerst) mit „Ändern“ und „+ Weitere Reise“. Weitere Unterreiter kommen in `TEILE` in `js/views/urlaube.js`.
  - **Karte je Kontinent** (ab 1.14.1, Wunsch der Person, 28.12.2026): Ein Tipp auf den Umriss oder Namen des Kontinents öffnet ein Fenster mit allen Ländern als Umriss, besuchte grün gefüllt (`--erfolg`), die anderen leer. Sehr kleine besuchte Länder bekommen einen grünen Punkt. Stadt- und Zwergstaaten, die noch fehlen (Andorra, Liechtenstein, Malta, Monaco, San Marino, Vatikan, Singapur; `KLEINE_STAATEN`), bekommen einen leeren Kreis und stehen mit Namen darunter (ab 1.14.5, Wunsch der Person, 28.12.2026). Daten in `icons/karten/<kontinent>.json` (Natural Earth 1:50 Mio., vereinfacht), nicht in `HUELLE`, geladen beim ersten Öffnen. Russland steht auf den Karten Europa und Asien. Fehlt ein besuchtes Land auf der Karte (zum Beispiel Gibraltar), nennt es das Fenster darunter.
  - **Blatt `reisen`:** `id, land, ort, von, bis, erstellt_am, geaendert_am, geloescht`. Eine Zeile je Reise in ein Land. `land` = Kürzel (`NL`, `GB-SCT`), `ort` Freitext (200, auch mehrere Orte). `von` und `bis` als Text so genau wie bekannt: `JJJJ`, `JJJJ-MM` oder `JJJJ-MM-TT`; leer = unbekannt. Keine Reisen in der Zukunft. Höchstens 2000 Zeilen. Fehlende `id` ergänzt das Laden.
  - **Aktionen** (Schreiben mit `LockService`): `reisen`, `reise_speichern` (ohne `id` neu, sonst mit `geaendert_am`), `reise_loeschen` (weich).
  - **Länderliste** fest in `js/ui/laender.js`, jedes Land zählt zu genau einem Kontinent (Russland und Zypern Europa, Türkei und Georgien Asien, Mittelamerika und Karibik Nordamerika). England, Schottland, Wales und Nordirland gibt es zusätzlich zum Vereinigten Königreich, jedes zählt als eigenes Land.
  - **Flaggen** als Dateien in `icons/flaggen/`, weil Windows Flaggen-Emojis nicht anzeigt. **Ausnahme von „neue Dateien in `HUELLE`“ (1.5):** Die 254 Flaggen stehen nicht in `sw.js`, der Browser lädt nur die gezeigten.
  - **Unterreiter Amrum** (Schritt 22.2, ab 1.14.2, Wunsch der Person, 28.12.2026; auch `#/urlaube/amrum`): eigene Karte der Insel mit Wegen, Strand, Watt, Dünen, Wald, Orten und Häusern, ringsum nur Meer. Ziehen, Zoomen (Finger, Mausrad, Knöpfe, Tasten). Ansicht `js/views/amrum.js`.
    - **Aufzeichnen nicht in der Web-App** (Entscheidung der Person: nicht mit eingeschaltetem Bildschirm): Browser geben den Standort nur an sichtbare Seiten. Spaziergänge kommen als GPX-Datei aus einer Wander-App oder der eigenen Android-App „Amrum Spuren“ (Projektdateien `amrum/app/`). Punkte außerhalb der Karte und Sprünge (über 36 km/h) werden beim Laden weggelassen.
    - **Zählen:** Strand und Watt sind in feste Abschnitte von etwa 250 m geteilt (ab 1.14.3, Wunsch der Person, vorher 500 m) (Namen wie „Strand Norddorf 5“, von Nord nach Süd), Wege zählen von Kreuzung zu Kreuzung. Ein Abschnitt zählt ab 50 m, ein Weg ab drei Vierteln seiner Länge (höchstens 15 m daneben), beide je Spaziergang höchstens einmal. Farbe von hell nach dunkel = 1-, 2-, 3- bis 5-mal, öfter.
    - **Statistik:** km je Untergrund (Strand, Watt, Dünen, Wald, Ort, Wiesen und Felder; auf dem Wasser zählt nicht), häufigste Abschnitte und Wege, dazu ein Fazit in Sätzen (ab 1.14.7), gewählt nach Urlaub. Die Auswahl erscheint erst ab zwei Urlauben. Schutzgebiete zeigt die Karte nicht (Wunsch der Person, 29.12.2026). Ein Urlaub sind Spaziergänge mit höchstens 14 Tagen Abstand, er ergibt sich von selbst.
    - **Kartendaten** `icons/karten/amrum.json` (in `HUELLE`, geht ohne Netz): OpenStreetMap über Overture Maps, Stand 16.12.2026, ganze Meter ab der linken oberen Ecke (`lon0`, `lat0`, `mx`, `my`). Neue Daten brauchen einen neuen `stand`, dann wertet die App alle Spaziergänge neu aus. „© OpenStreetMap“ muss auf der Karte stehen (Lizenz ODbL).
    - **Speichern** (ab 1.14.3, Wunsch der Person, 28.12.2026): Skript `amrum`, eigenes Sheet „Amrum“, `APP_PIN`. Die unveränderte GPX-Datei liegt im privaten Drive-Ordner „Thetadex Amrum“ (Kennung in der Skripteigenschaft `GPX_ORDNER`; `einrichten` nimmt den eigenen Ordner mit diesem Namen oder legt ihn an).
      Blatt `spaziergaenge`: `id`, `start`, `ende` (Millisekunden, leer = Datei ohne Zeit), `spur`, `datei` (Drive-Kennung), `erstellt_am`, `geloescht`, ab 1.14.13 `name` (wer gelaufen ist, höchstens 40 Zeichen, von Hand änderbar). Kilometer und Abschnitte stehen nicht im Sheet, die App rechnet sie aus der Spur.
      `spur` ist die auf 3 m vereinfachte Linie in ganzen Metern ab der Kartenecke, als kurzer Text (`s1:` am Anfang, Teile mit `.` getrennt, Zahlen wie bei Source Maps; höchstens 49.000 Zeichen, eine Zelle fasst 50.000). Ändern sich `lon0`, `lat0`, `mx` oder `my` der Karte, passen alte Spuren nicht mehr.
      Aktionen: `ping`, `spaziergaenge`, `spaziergang_speichern` (dieselbe `id` nochmal ändert nichts), `spaziergang_loeschen` (weich, GPX-Datei in den Papierkorb von Drive), dazu die drei unten.
    - **Automatisch hochladen** (ab 1.14.6, Entscheidung der Person, 28.12.2026): „Amrum Spuren“ ab 1.2 schickt fertige Spaziergänge selbst an das Skript (`spaziergang_hochladen`), sobald Internet da ist. Sie nutzt ein zweites Passwort `AUFNAHME_PIN`, das nur diese Aktion und `ping` darf, nichts lesen und nichts löschen. Es steht im Handy außerhalb von Thetadex, darum nie `APP_PIN` nehmen. Ein richtiges `AUFNAHME_PIN` setzt die Fehlversuche nicht zurück.
      Hochgeladene Zeilen haben eine leere `spur`. Thetadex wertet sie beim nächsten Öffnen von Amrum aus (`gpx_lesen`, `spur_ergaenzen`). `spur` = `-` heißt: zählt nicht mit (nicht auf Amrum, schon von Hand geladen, zu lang), die GPX-Datei bleibt in Drive.
    - **Ausnahme von „Keine Offline-Schreibzugriffe“ (1.5):** Auf der Insel ist das Netz oft schlecht. Neue Spaziergänge liegen erst im Gerät (`thetadex_amrum`, GPX-Text in `thetadex_amrum_gpx_<id>`) und gehen beim nächsten Öffnen oder mit „Mit Drive abgleichen“ ins Skript, erst danach verschwindet der GPX-Text aus dem Gerät. „Abmelden“ warnt, solange etwas wartet. Löschen geht nur mit Netz.
    - **Familien-Link** (Schritt 22.3, ab 1.14.13, Entscheidung der Person, 28.12.2026: alle dürfen die Spuren von allen sehen): `#/amrum/<skript>` (`js/views/amrum-familie.js`), ohne Einrichtung, zeigt nur die Amrum-Karte. Verlangt einmal Name und Familien-Passwort `FAMILIE_PIN`, nie ohne Passwort, weil Standorte sehr privat sind. Das Passwort steht nie im Link. „Link für die Familie“ unter der Karte kopiert ihn.
      Rolle `familie`: `ping`, `spaziergaenge`, `spaziergang_speichern`, `spaziergang_hochladen`, `spur_ergaenzen` und `gpx_lesen` nur für noch nicht ausgewertete Dateien und nur mit den Punkten auf der Insel (`nurInsel_`): Wer versehentlich zu Hause aufzeichnet, verrät das der Familie nicht. Löschen darf nur die Person. Ein richtiges `FAMILIE_PIN` setzt die Fehlversuche nicht zurück. Sperren: `FAMILIE_PIN` ändern oder löschen, dann vergessen die Geräte das alte.
      Jeder Spaziergang trägt einen Namen; ab zwei Namen gibt es die Auswahl „Alle Personen“. „Amrum Spuren“ ab 1.3 schickt den Namen mit und nimmt Familien-Link und `FAMILIE_PIN` oder Script-Adresse und `AUFNAHME_PIN`.
      Im Gerät: `thetadex_amrum_familie` (Kennung, Passwort) und `thetadex_amrum_name`; „Von diesem Gerät abmelden“ löscht beides und die Spaziergänge.
  - Datenschutz: Reisen stehen nur im Sheet und im Arbeitsspeicher, nichts im Gerät, keine besuchten Länder im Repo. Amrum-Spaziergänge stehen im Sheet „Amrum“, in Drive und als Kopie im Gerät, nie im Repo; der Standort geht an keinen Kartendienst.
- **Projekte, Sheet „Gemeinsam“** (Etappe 16, Plan eingearbeitet am 23.11.2026). Reiter `#/projekte`, Skript `gemeinsam`. Person und Partner*in dürfen alles (Entscheidung der Person, 23.11.2026).
  **Ab 1.13.53 „Projekte & Bucket“** (Wunsch der Person, 23.12.2026): Unterreiter **Projekte · Bingo · Bucket List · weitere Listen** (Bucket-Unterreiter im Rosé). Kachel und PC-Seitenleiste zeigen Hammer und Zielscheibe (`zusatzSymbol` in `js/config.js`), die Leiste unten am Handy nur den Hammer. `#/projekte/bucket` öffnet die Bucket List. Die Bucket List lädt beim Öffnen mit, damit die Leiste ihre Listen kennt.
  In der Leiste unten am Handy (kein `nurBreit`). Hinweise im Code auf `docs/PLAN-ETAPPE-16.md` meinen diesen Abschnitt.
  - **Ziel:** eine schlichte Übersicht über größere Vorhaben (Bastelprojekte, Smart Home, die App, ein Haus). Nur Titel (Pflicht, 80), Notiz (1000, Zeilenumbrüche bleiben) und Status. Keine Aufgaben, keine ToDos, keine Fristen, keine Bilder, keine Verbindung zu anderen Reitern (Wünsche der Person).
  - **Abschnitte:** zweite Ebene unter einem Projekt (zum Beispiel Küche, Bad), mit Titel, Notiz und Status. Keine dritte Ebene.
  - **Status:** `idee` (violett), `laeuft` (sandgelb), `pausiert` (grau), `fertig` (grün), fest im Code. In der Liste ab 1.8.9 ein farbiges, abgerundetes Feld rechts neben dem Titel mit dem Status als Wort (`--status-…` in `css/base.css`), gleich breit, damit alle in einer Spalte stehen (Wunsch der Person, 23.11.2026). Vorher ein Kreis.
  - **Liste:** eine Liste, nicht nach Status gruppiert. Projekte und Abschnitte (je Projekt) mit Pfeilen ^ v, gespeichert kurz nach dem letzten Tippen. Neue stehen ganz oben. Ein Tipp auf den Titel klappt auf (Notiz, Abschnitte, „+ Abschnitt“, „Bearbeiten“), ohne Dreieck (ab 1.8.9, Wunsch der Person).
    Formular: Titel, Status, Notiz, Löschen (ein Projekt nimmt seine Abschnitte mit, mit Rückfrage).
  - **Blatt `projekte`:** `id, projekt, titel, notiz, status, reihenfolge, erstellt_am, geaendert_am, geloescht`. `projekt` leer = Projekt, sonst die `id` des Projekts (ein Blatt für beide Ebenen). `reihenfolge`: kleine Zahl = oben, Projekte für sich, Abschnitte je Projekt. Höchstens 500 Einträge. Löschen ist weich.
  - **Aktionen** (beide Rollen, Schreiben mit `LockService`): `projekte` (lesen), `projekt_speichern`, `projekt_loeschen`, `projekt_reihenfolge` (ändert `geaendert_am` nicht).
  - **Aussehen:** Taupe `#A39382` (siehe „Erscheinungsbild“), Bild `icons/werkzeug.svg` (Hammer und Schraubenschlüssel) vor der Überschrift, Reiter-Symbol Hammer (ab 1.8.10 Vorschlag E: Kopf mit abgeschrägter Seite, Wunsch der Person, 24.11.2026).
  - **Bingo** (Etappe 17, Plan eingearbeitet am 26.11.2026; Hinweise im Code auf `docs/PLAN-ETAPPE-17.md` meinen diesen Unterpunkt). Ab 1.9.1 hat der Reiter die Unterreiter **Projekte · Bingo** (`js/views/bingo.js`), der gewählte bleibt, solange die Seite offen ist.
    - **Ziel:** ein Jahres-Vorsatz-Bingo, je Jahr 5 × 5 = 25 Felder, die Mitte ist ein normales Feld. So viele Felder wie möglich im Jahr abhaken. Felder tauschen gibt es nicht (Entscheidung der Person, 24.11.2026).
      Ab 1.13.51 (Wunsch der Person, 23.12.2026): Jede volle Linie (5 Zeilen, 5 Spalten, 2 Diagonalen, also höchstens 12) bekommt einen grünen Rahmen (`--knopf-gruen`, SVG über dem Raster). Zeilen und Spalten einen Rahmen um die ganze Linie, Diagonalen einen Rahmen je Feld, an den Ecken mit einer schmalen Brücke verbunden (ab 1.13.52, Wunsch der Person, 23.12.2026). Über dem Raster steht „n Bingos · n von 25 geschafft“. Nur die App rechnet, Sheet und Skript bleiben gleich.
    - **Feld:** Bild, Textzeile (Pflicht, 40 Zeichen; im Raster höchstens zwei Zeilen) und ein Kästchen unten rechts (am Handy auf dem Bild, am PC im Feld). Abgehakt wird das Feld grau (Bild in Graustufen). Ohne Bild eine Fläche in Taupe.
      Über dem Raster das Jahr mit ‹ › (alle Jahre mit Feldern, dieses und das nächste) und „n Bingos · n von 25 geschafft“. Ein Tipp aufs Feld öffnet ein Fenster (großes Bild, Projekt mit Status, „Geschafft“, „Bearbeiten“), ein leeres Feld zeigt „+“.
      Formular: Ziel, Bild, Projekt, „Feld leeren“ (weich löschen). Alte Jahre bleiben und lassen sich ändern.
    - **Verbund** (ab 1.13.61, Wunsch der Person, 25.12.2026): Projekt, Ziel der Bucket List und Bingo-Karte können zusammengehören. Bingo-Karte → Projekt (`projekt`) und/oder Bucket-Ziel (Spalte `bucket`), Bucket-Ziel → Projekt (Spalte `projekt` in `bucketlist`). Wird eins davon erledigt (Projekt „Fertig“, Ziel erreicht, Karte abgehakt), erledigt das Skript die anderen mit (`verbundErledigt_`). Bei Bingo nur Karten des laufenden Jahres: eine alte, nicht geschaffte Karte bleibt offen. Haken abnehmen oder zurücksetzen wirkt nur dort, wo es passiert.
      Knöpfe: „Als Projekt anlegen“ beim aufgeklappten Bucket-Ziel (Projekt mit gleichem Titel, verknüpft), „Als Bingo-Karte“ beim aufgeklappten Projekt (Karte im Bingo dieses Jahres auf einem zufälligen freien Feld, verknüpft). Formulare: Bingo-Feld mit Auswahl „Ziel der Bucket List“, Bucket-Ziel mit Auswahl „Projekt“.
    - **Verknüpfung:** Ein Feld kann mit einem Projekt (nicht mit einem Abschnitt) verknüpft sein. Wird das Projekt auf „Fertig“ gesetzt, setzt das Skript den Haken der verknüpften Felder (ab 1.13.61 nur im laufenden Jahr, `verbundErledigt_`); ein neues Feld zu einem fertigen Projekt hat ihn gleich.
      Abhaken und Haken abnehmen geht immer auch von Hand, auch bei verknüpften Feldern; wird das Projekt zurückgesetzt, bleibt der Haken (Wunsch der Person, 24.11.2026).
    - **Bilder sofort da** (Wunsch der Person): Die App schneidet ein Bild im Gerät quadratisch zu und verkleinert es auf 240 × 240 Pixel (`quadratBild` in `js/ui/bild.js`, JPEG, etwa 13 bis 25 KB).
      Es steht als Text `data:image/jpeg;base64,…` direkt in der Spalte `bild` (höchstens 50.000 Zeichen, so viel fasst eine Zelle; das Skript prüft Form und Länge). Kein Drive. Ein ganzes Jahr kommt mit einer Anfrage.
      Das laufende Jahr liegt zusätzlich im Gerät (siehe „Bingo im Gerät“ unten). Ohne Netz bleiben die Knöpfe da, Ändern scheitert dann mit Meldung; das Skript prüft immer (Feld belegt, inzwischen geändert).
    - **Blatt `bingo`:** `id, jahr, feld, text, bild, projekt, erledigt, erstellt_am, geaendert_am, geloescht`, ab 1.13.61 `bucket`. `jahr` vierstellig (2000 bis 2100), `feld` 0 bis 24 (Zeile für Zeile von links oben), je Jahr und Feld höchstens ein Eintrag. `projekt` leer oder die `id` eines Projekts. Höchstens 50 Jahre. Löschen ist weich.
    - **Aktionen** (beide Rollen, Schreiben mit `LockService`): `bingo` (ein Jahr, leer = dieses; dazu die Liste der Jahre und die Projekte ohne Abschnitte), `bingo_speichern` (ohne `id` mit `jahr` und `feld`, das Feld muss frei sein; sonst mit `id` und `geaendert_am`; `bild` fehlt = bleibt, leer = weg), `bingo_haken` (nur `erledigt`, ändert `geaendert_am` nicht), `bingo_loeschen`.
    - **Bingo 2026:** Die Person hat ihr gedrucktes Bingo als Foto geschickt; die Tabelle zum Einfügen liegt nur in den Projektdateien (`projekte/bingo/bingo-2026.csv`), nicht im Repo.
- **Pen & Paper, Sheet „DSA“** (Etappe 6, Plan eingearbeitet am 1.11.2026). Reiter heißt „Pen & Paper“; Kennung `dsa`, Adresse `#/dsa`, Skript `dsa`
  und Sheet „DSA“ heißen weiter so. Eigenes Sheet und eigenes Skript: Ein Fehler beim Teilen kann nie andere Bereiche verraten (2.2).
  Nur `APP_PIN` (Rolle Person), `PARTNER_PIN` kennt das Skript nicht. Ohne Passwort nur `geteilt`.
  - **Keine Bögen im Repo:** keine Namen von Helden, keine Werte, keine Zauber-Texte, auch nicht in Beispielen, Tests oder Pull-Request-Texten.
    Im Repo stehen nur allgemeine Spielbegriffe als Vorlage (Kürzel wie MU, KL, Namen der Talent-Gruppen). Tabellen zum Einfügen nur in den Projektdateien.
  - **DnD wie DSA** (Entscheidung der Person, 31.10.2026): eine Vorlage für beide; Spalte `regelwerk` (`dsa`, `dnd`) zeigt nur die Marke. Eigenschaften,
    Gruppen und Zähler sind frei änderbare Listen. Braucht DnD Anpassungen, meldet die Person sie.
  - Alle Blätter haben zusätzlich `id, erstellt_am, geaendert_am, geloescht`; Löschen ist weich, Ändern schickt `geaendert_am` (Schutz vor Überschreiben).
    | Blatt | Spalten (Grenzen) |
    | --- | --- |
    | `boegen` | `name` (Pflicht, 80), `regelwerk`, `kopf` (JSON, je Feld 80), `eigenschaften` (JSON-Liste Kürzel, Name, Wert, Gruppe; höchstens 40), `zaehler` (JSON-Liste Kürzel, Name, Art `geld`/`leben`/`ap`/`zahl`, Start, Höchstwert; höchstens 6), `bild` (Drive-Kennung), `freigabe` (Schlüssel, setzt das Skript), `notiz` (1000), ab 1.13.18 hinten `geschichte` (Hintergrundgeschichte, 10000, Zeilenumbrüche bleiben, ab 1.13.19 auch geteilt), ab 1.13.33 `modell` (Drive-Kennung einer GLB-Datei); höchstens 20 Bögen |
    | `eintraege` | `bogen_id`, `abschnitt` (`vorteil`, `nachteil`, `sonderfertigkeit`, `gabe`, `talent`, `zauber`, `waffe`, `besitz`), `gruppe` (40), `name` (Pflicht, 80), `wert` (Text, 20), `probe` (30), `felder` (JSON, je Feld 200), `text` (3000), `reihenfolge` (0 bis 9999); höchstens 1000 je Bogen |
    | `verlauf` | `bogen_id`, `zaehler` (muss es am Bogen geben), `aenderung` (ganze Zahl, ±1.000.000; Geld in Kreuzern), `notiz` (100), `datum` (setzt das Skript), ab 1.13.9 hinten `abenteuer_id` (leer oder ein gespieltes Abenteuer dieses Bogens) und `tag` (JJJJ-MM-TT, Vorgabe heute; fehlt bei alten Zeilen = Tag aus `datum`) |
    | `abenteuer` | `bogen_id`, `art`, `titel` (80), `text` (10000), `abgeschlossen`, `bilder` (siehe unten), ab 1.13.11 hinten `dabei` (JSON-Liste weiterer Bögen, höchstens 20), `mitspieler` (Text, 200) und `kampagne` (Text, 80, freiwillig), ab 1.13.12 `datum` (JJJJ-MM-TT, freiwillig), ab 1.13.15 `meister` (Text, 80, freiwillig) |
    | `sessions` | `abenteuer_id`, `datum` (JJJJ-MM-TT), `text` (3000); höchstens 300 je Abenteuer |
  - Weitere Felder je Abschnitt (`felder`): Zauber Kosten, Zauberdauer, Wirkungsdauer, Reichweite, Technik, Merkmale, Hauszauber, Modifikationen (höchstens 20);
    Waffe Art, Kampftechnik (`talent`, ab 1.13.18), INI, AT, PA, TP, BE, Reichweite; Talent BE, Spezialisierung; Besitz Ort, Gewicht.
  - Warum eine Zeile je Eintrag statt JSON-Spalten: Eine Zelle fasst höchstens 50.000 Zeichen, lange Zauber-Texte kämen an die Grenze.
    So ist das Sheet lesbar, ein Eintrag lässt sich einzeln ändern, und Bögen lassen sich als Tabelle einfügen.
  - **Stand eines Zählers** = Startwert plus alle Änderungen; Leben und AsP nie über dem Höchstwert, Geld nie unter 0. Geld: 1 Dukaten = 10 Silbertaler
    = 100 Heller = 1000 Kreuzer. **AP** (Entscheidung der Person): „+“ gesammelt, „−“ ausgegeben; oben nur die gesammelten, im Verlauf beide.
    Verlauf löschen nur im Sheet (wie ein Kassenbuch).
  - **Verlauf je Session** (ab 1.13.9, Entscheidung der Person, 5.12.2026: „Nur eine Session wählen“): Im Fenster für „+“ oder „−“ steht „Session“: eine Auswahl „Datum · Titel des Abenteuers“ der gespielten Abenteuer des Bogens, neueste oben, dazu „ohne Session“. Vorgewählt ist die Session von heute; gibt es keine, steht oben „heute (neue Session)“ je Abenteuer, vorgewählt im zuletzt gespielten (jüngste Session). Dann legt das Skript die Session (leerer Text) beim Speichern an (`neue_session`). Gespeichert werden `abenteuer_id` und `tag` (= Datum der Session). Der Verlauf sortiert nach diesem Tag und zeigt den Titel des Abenteuers; im Abenteuer stehen die Änderungen unter ihrer Session (Tage ohne Session unter „Weitere Änderungen“). Im Gruppen-Link gibt es weiter keinen Verlauf. Fehlen die neuen Spalten (einrichten noch nicht ausgeführt), geht „+“/„−“ ohne Session weiter. Ab 1.13.10 steht in der Auswahl auch „heute · Neues Abenteuer …“ (vorgewählt, wenn der Bogen noch kein gespieltes Abenteuer hat): Ein Feld für den Titel erscheint, die App legt beim Speichern erst das Abenteuer, dann Session und Änderung an.
  - **Wer war dabei** (ab 1.13.11, Wunsch der Person, 5.12.2026): Im Formular eines gespielten Abenteuers wählt man, wer dabei war (seit 1.13.14 als Namen zum Antippen, siehe unten). Das Abenteuer steht dann bei jedem Charakter, der dabei war, mit der Zeile „Dabei: …“; der Verlauf jedes Charakters lässt sich mit seinen Sessions verbinden. Gilt auch im Gruppen-Link. Bis `einrichten` gelaufen ist, meldet Speichern mit Haken einen Hinweis.
  - **Kampagne** (ab 1.13.11, Wunsch der Person, 5.12.2026, freiwillig): Feld „Kampagne“ im Abenteuer-Formular, bekannte Kampagnen zum Antippen. Ein Abenteuer ist die ganze Geschichte, eine Session ein Spielabend, eine Kampagne fasst mehrere Abenteuer zusammen. In der Ansicht Abenteuer stehen die Abenteuer einer Kampagne unter „Kampagne: …“ zusammen (seit 1.13.14 eingerahmt an der Stelle ihres neuesten Abenteuers, ohne Überschrift „Ohne Kampagne“).
  - **Alle Abenteuer, Jahr, eigenes Datum** (ab 1.13.12, Wunsch der Person, 5.12.2026): Die Ansicht Abenteuer zeigt alle gespielten Abenteuer, nicht mehr nach Charakterbogen getrennt; oben ein Filter nach Jahr. Jedes Abenteuer hat ein freiwilliges eigenes Datum (für Abenteuer mit nur einem Spielabend, ohne Session). Das Jahr kommt vom neuesten Datum (eigenes Datum oder Session); ohne Datum stehen sie seit 1.13.14 unten. Bei +/− erscheint das eigene Datum in der Auswahl. Die Kopfleisten der Abenteuer sind nicht rosa (nur die Abschnitte im Bogen). Der Verlauf im Abenteuer nennt den Charakter.
  - **Kopfleiste mit Datum** (ab 1.13.13, Wunsch der Person, 5.12.2026): Rechts in der Kopfleiste eines Abenteuers steht sein Datum (eigenes Datum oder letzte Session) statt „+“ und Anzahl. „+ Session“ steht aufgeklappt oben über den Sessions. In den Sessions steht der Text links und das Datum rechts.
  - **Sortierung, Titelbild, Wer war dabei** (ab 1.13.14, Wunsch der Person, 5.12.2026): Erst die Abenteuer mit Datum, das neueste oben, danach die ohne Datum. Eine Kampagne steht eingerahmt dort, wo ihr neuestes Abenteuer stünde. Das erste Bild eines Abenteuers steht klein vorn in der Kopfleiste (Titelbild); im großen Bild setzt „Als Titelbild“ ein anderes nach vorn (Aktion `abenteuer_titelbild`, auch im Gruppen-Link). „Wer war dabei“: alle Namen, die schon vorkamen (Charaktere und Mitspieler*innen), zum Antippen, niemand vorgewählt, dazu „Neue Mitspieler*innen“. Der erste gewählte Charakter wird `bogen_id`, die übrigen `dabei`; ohne Charakter bleibt `bogen_id` leer (das Skript erlaubt das ab 1.13.14). Wird ein Charakter gelöscht, bleiben seine gespielten Abenteuer; er fällt nur aus „Wer war dabei“ heraus. Ab 1.13.15 etwas mehr Luft um das Titelbild und zwischen Kopfleiste und Inhalt (Klasse `dsa-ab-karte`).
  - **Wer hat gemastert** (ab 1.13.15, Wunsch der Person, 6.12.2026, freiwillig): unter „Wer war dabei“ ein eigener Teil mit einem Namen zum Antippen (Mitspieler*innen und frühere Meister*innen, keine Charaktere; noch einmal tippen nimmt ihn weg) und Feld „Neue*r Meister*in“. Spalte `meister`, im Abenteuer die Zeile „Gemastert: …“. Gilt auch im Gruppen-Link.
  - **Grenze fürs Lesen im Gruppen-Link** (ab 1.13.15, Fund 1 der Prüfung, Freigabe der Person 6.12.2026): höchstens 600 Abrufe (Liste und Bilder) je 10 Minuten für alle zusammen (`OFFEN_LESEN_MAX_`). Fund 2 (Titelbilder später laden) wollte die Person nicht.
  - **Ansicht des Bogens** (ab 1.13.18, Wunsch der Person, 7.12.2026): Reihenfolge Kopf, Hintergrundgeschichte (ab 1.13.20 direkt unter dem Kopf), Eigenschaften, „Vor- und Nachteile“ neben „Sonderfertigkeiten und Gaben“ (je halbe Breite, ab 600 px; am Handy untereinander, weil Knopf und Namen sonst abgeschnitten würden; Klasse `dsa-paar`), Talente, Zauber, Waffen, Besitz, ganz unten Verlauf.
  - **Waffen: AT und PA mit Rechnung** (ab 1.13.18, Wunsch der Person): In der Waffen-Tabelle steht der Wert und klein darunter Basiswert + Talentanteil (zum Beispiel „7 + 3“). Das Talent ist das Feld „Kampftechnik“ (Kampftechniken des Bogens zum Antippen), sonst das Talent mit dem Namen der Art. Den Anteil an AT und PA liest die App aus der Probe des Talents („AT 3 · PA 3“). Fernkampf (Art „Fernkampf“ oder eine Reichweite): FK-Basis + TaW, keine PA. Weicht ein eingetragener AT- oder PA-Wert ab, steht der Rest dahinter (zum Beispiel „− 1“ für einen WM); ohne eingetragenen Wert zeigt die App die Summe. Fehlt Basiswert oder Anteil, steht nur der eingetragene Wert.
  - **Hintergrundgeschichte** (ab 1.13.18, Wunsch der Person, 7.12.2026): eigener Abschnitt je Charakter mit ✎, Spalte `geschichte` im Blatt `boegen` (über `bogen_speichern`, nur wenn die App sie mitschickt). Ab 1.13.19 auch im Gruppen-Link und in alten Links je Bogen zu lesen, dort ohne ✎ und nur, wenn sie nicht leer ist (Entscheidung der Person, 7.12.2026: „die anderen Mitspieler sollen die Hintergrundgeschichte auf jeden Fall sehen“).
  - **3D-Modell** (ab 1.13.33, Wunsch der Person, 10.12.2026): Ein Bogen kann ein 3D-Modell haben (GLB-Datei, höchstens 8 MB, im Drive-Ordner „Thetadex DSA“, Spalte `modell` im Blatt `boegen`). Das Bild steht wie bisher im Kopf; ein Tipp auf das Bild zeigt dann das drehbare Modell (ziehen = drehen, zwei Finger oder Mausrad = zoomen, Doppeltipp = zurück; ab 1.13.35 zwei Finger ziehen, rechte Maustaste oder Umschalt + ziehen = verschieben, Zoom zur Stelle unter Maus bzw. Fingern, bis ganz nah ans Gesicht, Wunsch der Person), „Bild zeigen“ zeigt das Bild groß. Ohne Bild gibt es den Knopf „3D-Modell ansehen“. Im Formular „Kopf bearbeiten“: GLB-Datei wählen oder Drive-Link, „Modell entfernen“ (die Datei bleibt im Drive).
    Eigener kleiner Betrachter `js/ui/modell3d.js` mit WebGL 2, ohne fremde Bibliothek (1.5): Dreiecke, Knoten, Farbbild, `KHR_mesh_quantization`; keine Draco-Kompression, keine Animation. Licht ist fest, Normalen rechnet die App selbst.
    Aktionen: `modell` (mit Passwort, `bogen_id`) und im Gruppen-Link `offen` mit `modell` = Kennung des Bogens. Das Skript liest das Modell nur über die Kennung eines nicht gelöschten Bogens, nie über eine Drive-Kennung von außen, und prüft die Kennung „glTF“ am Dateianfang. Die alten Links je Bogen bekommen kein Modell. Das Modell lädt erst beim Tipp und bleibt nur im Arbeitsspeicher.
    Fertige Modelle aus KI-Diensten sind sehr groß (85 MB). Der Agent verkleinert sie vorher (etwa 85.000 Dreiecke, Farbbild 2048 px als JPEG, ohne Normalen- und Rauheitsbild, quantisiert; Ergebnis etwa 2,7 MB).
  - **Geteilt:** nie `freigabe` und `notiz`, kein Verlauf (nur aktuelle Werte, Entscheidung der Person), nichts von anderen Bögen, nie DM oder Ideen.
    Falsche Schlüssel zählen für eine Sperre (20 in 15 Minuten).
  - Im Gerät nur die Wahl des Bogens (`thetadex_dsa_bogen`), die eigenen Links (`thetadex_dsa_links`) und die Ansicht (`thetadex_dsa_modus`).
    Kein Bogen ohne Netz (Entscheidung der Person: online reicht). Fenster schließen nur mit × oder Abbrechen.
  - **Farbige Abschnitte** (ab 1.13.7, Wunsch der Person, 5.12.2026): Jeder aufklappbare Abschnitt (auch Abenteuer und DM) hat einen Streifen links und einen Hauch hinter der Überschrift, alle in der DSA-Farbe Rosa (kein Regenbogen, Wunsch der Person).
  - Abenteuer (0.6.8): Blatt `abenteuer` (`id, bogen_id, art, titel, text, abgeschlossen` + Standard), `art` = `spieler` (gehört zu einem Bogen),
    `dm` (ohne Bogen, mit `abgeschlossen`) oder `ideen` (genau eine Zeile, das Textfeld „Abenteuerideen“). Text höchstens 10000 Zeichen.
    Spalte `bilder` (ab 0.6.9): JSON-Liste von Drive-Kennungen, höchstens 30, nur bei `spieler`; Dateien im Ordner „Thetadex DSA“.
    `bild` (mit Passwort) liefert auch diese Bilder; `geteilt` mit `bild` nur Bilder der Abenteuer dieses Bogens.
    Blatt `sessions` (`id, abenteuer_id, datum, text` + Standard), nur zu `spieler`-Abenteuern, Datum JJJJ-MM-TT, Text höchstens 3000 Zeichen.
    Löschen eines Bogens löscht seine Abenteuer und Sessions mit (weich), Löschen eines Abenteuers seine Sessions.
    `geteilt` gibt nur `spieler`-Abenteuer des Bogens und ihre Sessions heraus, nie `dm` oder `ideen`. Fehlen die Blätter noch, läuft `liste` trotzdem.
- **Visitenkarte, Sheet „Visitenkarte“** (Etappe 10, Plan eingearbeitet am 4.11.2026). Eigenes Sheet und Skript `karte`: Ein Fehler hier kann nie andere Bereiche verraten (2.2).
  Die Online-Karte ist nur der Notfall, wenn keine Papierkarte dabei ist (Person). Kein Impressum, keine Datenschutzerklärung, kein Foto (Entscheidung der Person, 4.11.2026).
  - **Drei Karten** `privat`, `arbeit`, `aktivismus`, jede mit eigenem Link `#/karte/<skript>/<schluessel>` (Schlüssel 64 Zeichen). **Ein Link zeigt nur seine Karte**, Besucher haben keinen Umschalter.
    „Neuen Link erstellen“ macht alten Link und alte QR-Codes ungültig. Die Script-Adresse steht im Link, weil Besucher nichts eingerichtet haben; ohne Schlüssel gibt sie nichts heraus.
  - **Eigenes Passwort `KARTE_PIN`** (Fund 4 der Prüfung, Entscheidung der Person): Das Skript kennt `APP_PIN` nicht, die App schickt ihm nur `KARTE_PIN` (`eigenesPasswort` in `SKRIPTE`). Grund: Seine Adresse geht an Fremde.
  - Blatt `angaben`: `id, art, titel, wert, link, bild, karten, reihenfolge, erstellt_am, geaendert_am, geloescht, zusatz`. `art` = `name`, `status`, `email`, `telefon`, `adresse` (ab 1.2.10, im Block Kontakt, Link zu OpenStreetMap erst beim Tipp), `social`, `veroeffentlichung`, `text`;
    `titel` 60, `wert` 200, `link` nur `https://` (300), `bild` Drive-Link bei Veröffentlichungen (Vorschaubild) und beim Status (Logo der Gruppe, ab 1.2.8), oder die Wörter `hut` (Studentenhut, `icons/reiter/uni.svg`, ab 1.2.9) und `stift` (Stift, `icons/symbole/stift.svg`, ab 1.2.11) bei jeder Art: Symbol links vor dem Text, `karten` zum Beispiel `privat, aktivismus`. Höchstens 100 Angaben. Pflege nur im Sheet; fehlende `id` ergänzt das Skript.
    `zusatz` (ab 1.2.10, 200, freiwillig bis zum nächsten `einrichten`): steht beim Status direkt nach `wert`, aussehend wie eine Beschriftung (normale Größe, nicht fett, leise Farbe, ab 1.2.11). Kleine PNG, GIF, WebP (bis 400 KB) schickt das Skript als Datei selbst, damit durchsichtige Hintergründe bleiben.
    Blatt `links`: `id, karte, schluessel, erstellt_am, geaendert_am`.
  - **Öffentlich nur, was passt:** leere oder unbekannte `karten` = auf keiner Karte (Fund 2); E-Mail nur `name@domain`, Telefon nur Ziffern, `+`, Leerzeichen, `/`, `-` (Fund 3).
    Was nicht passt, steht in der Vorschau der Person unter „Erscheint auf keiner Karte“ mit Grund.
  - **Reihenfolge** (ab 1.2.8): Name und Status stehen immer oben. Danach stehen die Blöcke (jeder Text einzeln, Kontakt, Social Media, Veröffentlichungen) dort, wo ihre erste Angabe nach `reihenfolge` steht. Text mit kleiner Zahl = oben, mit großer Zahl (z. B. 99) = unten.
  - **Aktionen:** mit `KARTE_PIN` `ping`, `angaben`, `link`, `link_weg`, `bild`; ohne Passwort nur mit Schlüssel `karte` (ab 1.2.8 mit E-Mail und Telefon, ohne zweiten Tipp: Wunsch der Person, der Tipp schützte kaum; die alte Aktion `kontakt` ist seit 1.3.30 weg), `bild_karte` (Vorschaubild oder Logo einer Angabe dieser Karte).
    Ein gültiger Schlüssel geht immer durch (Fund 1); 20 falsche in 15 Minuten geben nur „gesperrt“. Obergrenze je Stunde für alle: 300 Karten, 60 Kontakte, 600 Bilder (ab 1.2.8 wegen der Logos). Kein Captcha (fremde Dienste, Entscheidung der Person).
  - **App:** Besucher-Ansicht ohne Reiterleiste und Kopf-Links, im Gerät der Besucher nichts. „Kontakt speichern“ erzeugt im Gerät eine vCard mit dem Link der Karte.
    Für die Person `#/visitenkarte` als Kachel, am PC auch in der Seitenleiste (Olivgrün, Icon und Register bleiben): Umschalter, Vorschau, am PC der Link-Kasten rechts (ab 1200 px), Link erstellen, kopieren, QR-Code (im Gerät, `vendor/qrcode.js`) zeigen und speichern, erneuern, nicht mehr teilen. Ab 1.13.17 (Wunsch der Person, 8.12.2026): Im Link-Kasten steht nur „QR-Code zeigen“ bzw. „Link erstellen“; „Link kopieren“, „Senden …“, „Neuen Link erstellen“ und „Nicht mehr teilen“ hinter dem Zahnrad; der Link selbst steht nicht mehr da.
  - Prüfungen: Plan (`pruefung/visitenkarte-plan-bericht.md`) und gebaut (`pruefung/etappe-10-visitenkarte-bericht.md`) in den Projektdateien, nichts offen.
- **Einkauf, Sheet „Gemeinsam“** (Etappe 4). Alle Blätter haben zusätzlich `id, erstellt_am, geaendert_am, geloescht`; Löschen ist weich.
  | Blatt | Spalten (Grenzen) |
  | --- | --- |
  | `lebensmittel` | `name` (Pflicht, 60, kein zweites Mal gleich), `abteilung` (40), `einheit` (20), `notiz` (200); ab 1.3.10 `packung` (Inhalt einer Packung als Text in g oder ml, zum Beispiel „1000 g“; Eingabe auch in kg oder l) |
  | `einkaufsliste` | `lebensmittel_id`, `anzahl` (0,01 bis 9999, bis zu zwei Stellen nach dem Komma; bis 1.3.7 halbe ab 0,5), `gericht_id` (leer = einzeln), `notiz` (100), `abgehakt_am` (setzt das Skript) |
  | `gerichte` (= Rezepte) | `name` (Pflicht, 60), `notiz` (300, alt, wird nicht mehr neu geschrieben), `link` (nur `https://`, 300); ab 1.3.4 `text` (20.000, Zeilenumbrüche bleiben), `personen` (ganze Zahl 1 bis 99 oder leer), `ergibt` (40), `bilder` (JSON-Liste von Drive-Kennungen, höchstens 10); höchstens 500 Rezepte |
  | `zutaten` | `gericht_id`, `lebensmittel_id`, `menge` (wie `anzahl`, bei Packung = Zahl der Packungen); ab 1.3.10 `rezept_menge` (g oder ml im Rezept, 0,01 bis 100.000, leer = keine); höchstens 50 je Gericht |
  | `vorrat` | `lebensmittel_id`, `ort` (Pflicht, 40), `menge` (0 bis 9999); eine Zeile je Lebensmittel und Ort, keine Zeile = nicht gepflegt |
  | `laden_reihenfolge` (ab 1.3.17, ohne Standardspalten) | `abteilung` (40); eine Zeile je Abteilung, oben = im Laden zuerst; `reihenfolge_speichern` ersetzt die ganze Liste (höchstens 100), auch im Sheet sortierbar |
  - Zwei Passwörter: `APP_PIN` (Rolle `person`) und `PARTNER_PIN` (Rolle `partner`, mindestens 12 Zeichen, anders als `APP_PIN`), gemeinsame Sperre
    nach 5 Fehlversuchen. Das Skript prüft je Aktion, was die Rolle darf (`ERLAUBT_`); in Einkauf dürfen beide alles. `PARTNER_PIN` kennt nur `gemeinsam`.
    Passwort ändern: neues `PARTNER_PIN` in den Skripteigenschaften, das alte gilt sofort nicht mehr.
  - `auf_liste` zählt zusammen, wenn dasselbe Lebensmittel für dasselbe Gericht (oder einzeln) schon offen draufsteht. Höchstens 100 Einträge je Anfrage.
  - **Abhaken erhöht den Vorrat** (Entscheidung der Person, 30.10.2026), wenn er gepflegt ist, an dem Ort mit der größten Menge. Doppelt abhaken schadet nicht.
  - **Zutaten mit genug Vorrat** sind bei einem Gericht nicht angehakt (Entscheidung der Person, 30.10.2026).
  - Ein Lebensmittel löschen nimmt es auch von der offenen Liste, aus Gerichten und aus dem Vorrat. Ein Gericht löschen lässt die Lebensmittel stehen.
  - Abteilungen in der **Reihenfolge im Laden** (ab 1.3.17, Wunsch der Person, 12.11.2026): kleine Pfeile ^ und v (mit CSS gezeichnet) an jeder Abteilungs-Überschrift der Einkaufsliste „Nach Abteilung“ und ab 1.3.18 auch bei Lebensmittel „Einzeln“ (kein eigener Knopf, kein Fenster; Entscheidung der Person). Ein Pfeil schiebt an der nächsten sichtbaren Abteilung vorbei. Verschieben wirkt sofort, gespeichert wird kurz nach dem letzten Tippen; klappt es nicht, bleibt die Reihenfolge stehen und „Nochmal speichern“ erscheint. Gilt für beide Zugänge und auch bei Lebensmittel „Einzeln“. Nicht eingeordnete Abteilungen danach A–Z, ohne Abteilung zuletzt. Kein „Ziehen nach unten“:
    Die Daten laden beim Öffnen, beim Zurückkehren in die App und mit „Neu laden“. Kein Knopf „Zufälliges Gericht“ (Entscheidung der Person).
  - Abgehakte bleiben grau und durchgestrichen stehen, bis „Einkauf fertig“ getippt wird; erst dann gehen sie ans Skript (Wunsch der Person, 30.10.2026).
  - Datenschutz: keine Preise, Läden oder Gesundheitsdaten. Über die Partnerin oder den Partner wird nichts gespeichert, auch nicht, wer etwas eingetragen hat.
    Das Sheet „Gemeinsam“ wird mit niemandem geteilt. Keine Lebensmittel, Gerichte oder Namen im Repo.
  - **Rezepte** (Etappe 11, Wunsch der Person, 7.11.2026; Plan eingearbeitet in 11.4). Gerichte heißen in der App „Rezepte“. Im Sheet und im Skript bleibt es bei
    `gerichte`, `gericht_id`, `gericht_speichern` und `gericht_loeschen` (Blätter und Spalten werden nie umbenannt).
    - Kein eigener Unterreiter: Unterreiter sind Einkaufsliste · Lebensmittel. Ganz oben bei Lebensmitteln der Umschalter „Einzeln | Rezepte“;
      die Auswahl angekreuzter Lebensmittel bleibt beim Umschalten erhalten. Die Einkaufsliste zeigt „Nach Abteilung | Nach Rezept“.
    - Rezept-Liste: Suche in Titel, Text und Zutaten (ohne Groß- und Kleinschreibung), „+ Neues Rezept“, nur Titel A–Z (📷 = hat Bilder). Keine Kategorien.
    - **Aufklappen** (1.3.7, Wunsch der Person vom 7.11.2026): Ein Tipp auf den Titel klappt das Rezept in der Liste auf, noch ein Tipp klappt es zu; immer nur eins offen.
      Nur „Bearbeiten“ öffnet ein Fenster. Nach dem Speichern ist das Rezept aufgeklappt, nach „Auf die Liste“ wieder zu.
    - Aufgeklapptes Rezept von oben: Bilder nebeneinander (Tipp zeigt groß), „für 4 Personen · ergibt 1 Blech“, alte Notiz (falls noch da), Rezepttext mit Zeilenumbrüchen, Link,
      „Personen diesmal“ (nur wenn Personen eingetragen), Zutaten mit Haken und Menge, „Auf die Liste“ und „Bearbeiten“.
    - **Umrechnen:** neue Menge = gespeicherte Menge × Personen diesmal ÷ Personen im Rezept, ab 1 gerundet auf halbe Einheiten (bestätigt), darunter auf zwei Stellen, mindestens 0,01 (ab 1.3.8).
      Ändert man die Personen, rechnen alle Mengen neu (auch von Hand geänderte). Der Vorrat-Haken prüft gegen die neue Menge. Gespeichert wird dabei nichts.
    - Bearbeiten: Titel, Bilder, für … Personen, ergibt, Rezepttext (nur Text mit Zeilenumbrüchen, keine fette Schrift), Link, Zutaten. Die alte Notiz steht beim Bearbeiten
      oben im Rezepttext und wandert beim Speichern dorthin (`notiz` danach leer). Bei „Inzwischen geändert“ bleibt alles im Fenster:
      „Inzwischen geändert. Text kopieren, neu laden, dann einfügen.“
    - **Bilder:** bis 10 je Rezept, hochgeladen (die App verkleinert auf höchstens 1600 px, JPEG) oder als Google-Drive-Link (nur drive.google.com oder docs.google.com).
      Hochgeladene liegen im privaten Drive-Ordner „Thetadex Rezepte“ der Person (Skripteigenschaft `BILD_ORDNER`), auch wenn die Partnerin oder der Partner hochlädt (bestätigt).
      × nimmt ein Bild vom Rezept, die Datei bleibt im Drive. Neue Bilder gehen nach dem Speichern einzeln über `rezept_bild` hoch; schlägt eins fehl, bleiben die übrigen im Fenster.
      Lesen über `bild` nur für Bilder, die bei einem nicht gelöschten Rezept stehen. Über `gericht_speichern` kann keine neue Kennung dazukommen (nur behaltene).
    - **Packung** (1.3.10, Wunsch der Person, 9.11.2026): Ein Lebensmittel kann eine Packung haben (zum Beispiel 1 kg). Im Rezept steht dann links die Menge in g oder ml,
      rechts die Packung (ändert sie beim Lebensmittel). Auf die Einkaufsliste kommt die Zahl der Packungen (1500 g bei 1 kg → 1,5), die Liste zeigt „1,5 Packung (1500 g)“.
      Vorrat zählt in Packungen. Umrechnen in g oder ml: ab 10 auf ganze, darunter auf zwei Stellen.
    - Nur mit Netz: Rezepte und Bilder nur im Arbeitsspeicher; die Einkaufsliste im Gerät hat nur den Namen des Rezepts.
    - Skript: Felder, die eine Anfrage nicht mitschickt (`notiz`, `text`, `personen`, `ergibt`, `bilder`), bleiben unverändert. Langer Text über `bereinigeLang_`
      (Zeilenumbrüche bleiben, höchstens zwei Leerzeilen, Formel-Schutz). Zu langer Text wird abgelehnt, nicht gekürzt. Höchstens 500 Rezepte.
- **Uni, Sheet „Gemeinsam“** (Etappe 5, Plan eingearbeitet am 31.10.2026). Alle Daten-Blätter haben zusätzlich `id, erstellt_am, geaendert_am, geloescht`;
  Löschen ist weich. Daten und Uhrzeiten stehen als Text (`JJJJ-MM-TT`, `HH:MM`, `TEXT_SPALTEN_`); hat das Sheet doch ein Datum daraus gemacht, wandelt das Skript es zurück.
  - `semester`: `name` (40, nicht doppelt), `beginn`, `ende` (höchstens ein Jahr), `vorlesung_beginn`, `vorlesung_ende` (im Semester).
    Semesterferien = Zeit im Semester außerhalb der Vorlesungszeit, berechnet, nicht eingetragen. Die Person trägt Semester in der App ein.
  - `module`: `name` (80), `kuerzel` (20), `bereich` (40), `pflicht` (`pflicht`, `wahlpflicht`, `auflage`), `ects` (0 bis 60, halbe), `status` (`offen`, `laeuft`, `bestanden` = „Fertig“),
    `semester_id` (belegt oder geplant), `notiz` (200). **Keine Noten** (stehen auf der Uni-Plattform).
  - `kurse`: `modul_id` (Pflicht), `name` (80), `ects`, `semester_id` (leer = wie das Modul), `tag` (1 = Montag … 7), `von`, `bis` (alle drei oder keins),
    `ort` (Raum, 60), `dozent` (60, freiwillig), `pruefungsleistung` (alt, nur noch zum Leeren sichtbar), `notiz`. Höchstens 300.
  - `termine`: `titel` (80), `art` (`vorlesung`, `pruefung`, `arbeit`, `zug`, `urlaub`, `hobby`, `sonstiges`; die alte Art `frei` gibt es nicht mehr, seit 0.7.2 kennt die App sie nicht), `beginn`, `ende` (leer = eintägig,
    höchstens 366 Tage), `von`, `bis` (beide oder keine = ganztägig), `tage` (Wochentage als Text, zum Beispiel `1,3`; dann ist `ende` Pflicht), `ort` (60),
    `modul_id`, `kurs_id` (der Kurs bestimmt das Modul), `stunde_id`, `bestanden` und `leistung` (Art der Prüfung, 80; beide nur bei Prüfungen), `notiz`. Höchstens 3000.
  - `uni_einstellungen` (`name`, `wert`): `ects_ziel`, `einrichten` legt 120 an; ändern im Sheet.
  - `stundenplan`: alt (bis 0.5.5), in 0.5.6 nach `termine` umgezogen. Seit 0.7.3 kennt das Skript das Blatt nicht mehr.
  - Aktionen: `uni` (beide Rollen, alles in einer Antwort), `uni_speichern` (`blatt` = `semester`, `module`, `kurse`, `termine`; ändern mit `geaendert_am`)
    und `uni_loeschen` (nur `person`). Modul löschen nimmt seine Kurse mit; Kurs oder wiederkehrender Termin seine Ausnahmen.
    Prüfungen und andere Termine bleiben, sie werden nur ausgetragen. Semester löschen trägt es bei Modulen und Kursen aus.
  - **Kalender:** Jede Woche gelten Kurse mit Tag und Zeit (in der Vorlesungszeit ihres Semesters, Art Vorlesung) und Termine mit `tage` (vom ersten bis zum letzten Tag).
    An Urlaubstagen fallen sie weg. „Einmal anders“: ein Termin mit `stunde_id` (Kurs oder wiederkehrender Termin) ersetzt ihn an seinem Tag,
    mit Uhrzeit = andere Zeit, ohne = fällt aus; „Wieder wie immer“ löscht ihn. Jeder Eintrag zeigt Zeit, Titel und Raum; im Raster wird zu Langes mit „…“ gekürzt
    (kurze Einträge nur Titel), ein Tipp zeigt alles. Eine rote Linie zeigt in der Woche die aktuelle Uhrzeit (Spalte heute). Start: Woche mit heute.
  - **Arbeitsstunden** rechnet die App aus allen Einträgen der Art Arbeit mit Uhrzeit (Woche, Monat, vier Wochen der Liste); nichts davon wird gespeichert.
  - **Fertig:** Ein Kurs ist fertig, wenn eine seiner Prüfungen bestanden ist (ein zweiter Versuch zählt). Ein Modul ist fertig, wenn jeder Kurs mit Prüfung
    fertig ist (und Prüfungen ohne Kurs bestanden sind), mindestens einer, oder wenn die Person „Fertig“ wählt. Fertige Module zählen zum Ziel;
    ohne ECTS am Modul die Summe seiner Kurse. **Auflagen vom Bachelor** zählen nicht zum Ziel, sie müssen nur bestanden sein (eigene Zeile).
  - Module als Karten mit Kursen und Prüfungen; je Modul, Kurs und Prüfung ein Knopf ✎, bei Prüfungen „bestanden?“. Ein Knopf „+ Prüfung“ je Modul
    (Kurs im Formular wählen). Beim Anlegen von Modul und Kurs kann gleich eine Prüfung mit (ohne Datum keine).
  - Fenster im Reiter Uni schließen nur mit × oder Abbrechen (kein Tipp daneben, keine Escape-Taste); in Einkauf und Besitz bleibt es wie es ist (Entscheidung der Person, 31.10.2026).
  - Partner*in sieht alles, auch die Module, und darf ab 1.8.3 auch ändern (Wunsch der Person, 23.11.2026; vorher ohne Knöpfe). Dozent*in-Namen stehen nur im Sheet, nie im Repo.
- **Ausnahme von „keine Tracking-Felder im Repo“ (1.5), nur Traumtagebuch** (ab 1.13.2, Entscheidung der Person, 4.12.2026): Der Name des Tracking-Felds `Schlaf` steht fest in `js/views/traumtagebuch.js` (`SCHLAF_FELD`). Das Traumtagebuch zeigt dessen Wert vom selben Tag („Schlaf: 7,5 h“), geholt mit der Tracking-Aktion `tabelle`, nur im Arbeitsspeicher. Grund: Die Auswahl des Felds je Gerät war umständlich und zeigte alle Zahlenfelder. Alle anderen Tracking-Felder bleiben aus dem Repo. Heißt das Feld im Sheet einmal anders, hier und im Code mitändern.
- **Reiter nach Script-Adressen** (Entscheidung der Person, 30.10.2026): Ein Reiter erscheint nur mit der Adresse seines Skripts (siehe 2.1).
  Die App speichert keine Rolle; die Rechte prüft immer das Skript.
- **Farben der Arten im Uni-Kalender** (Wunsch der Person, Plan 7.2 und Etappe 5): Vorlesung, Prüfung, Arbeit, Zug, Urlaub, Hobby, Sonstiges und Semesterferien
  haben je eine Farbe (`--art-…` in `css/base.css`, hell und dunkel). Nur als Fläche, Streifen oder Punkt, Schrift darauf `--schrift-auf-farbe`.
  Die Farben sind nach Helligkeit gestaffelt, damit sie auch ohne Farbsehen unterscheidbar sind (Wunsch der Person, 31.10.2026):
  Prüfung (Dunkelrot) und Hobby (Dunkelgrün) dunkel mit heller Schrift (`--art-…-schrift`), dann Vorlesung, Zug, Arbeit, Sonstiges, Urlaub immer heller. Kästen haben einen feinen Rand.
  Knöpfe im Reiter Uni mindestens 44 px hoch, Schrift im Raster am Handy mindestens 0,7 rem. Linie „jetzt“ in Schriftfarbe (hell schwarz, dunkel weiß), nicht rot, damit sie auch ohne Farbsehen erkennbar ist (Wunsch der Person, 31.10.2026).
- **Fertige Module leicht grün** (ab 1.13.41, Wunsch der Person, 20.12.2026): Karten fertiger Module unter Uni → Module haben einen grünen Hauch als Hintergrund (`--zelle-gruen` zu 18 % in `--kachel`, `css/components.css`). Der Haken „✓ Fertig“ bleibt, damit es auch ohne Farbsehen erkennbar ist.
- **Uni-Daten im Gerät** (Wunsch der Person, 30.10.2026): Die zuletzt geladenen Uni-Daten liegen im Gerät (`thetadex_uni`, ohne Rolle),
  damit Kalender und Module ohne Netz da sind. Dann steht „Stand von …“ da und es gibt keine Knöpfe zum Ändern. Abmelden löscht sie.
  Folge: Wer das entsperrte Handy hat, sieht den Uni-Kalender ohne Passwort (auch bei Partner*in).
- **Bingo im Gerät** (ab 1.9.2, Wunsch der Person, 24.11.2026, damit die Bilder sofort da sind): Das laufende Jahr des Bingos liegt mit seinen kleinen Bildern im Gerät (`thetadex_bingo`, ohne Rolle, etwa 0,1 bis 0,7 MB).
  Beim Öffnen steht es sofort da, dann lädt die App frisch. Ohne Netz steht „Stand von …“ da; Ändern prüft das Skript. Abmelden löscht es.
  Folge: Wer das entsperrte Handy hat, sieht das Bingo ohne Passwort (auch bei Partner*in).
- **Ausnahme von „Keine Offline-Schreibzugriffe“ (1.5), nur Einkaufsliste:** Die Liste liegt zusätzlich im Gerät.
  Abhaken geht auch ohne Netz. Abgehakte Einträge werden gesendet, sobald wieder Netz da ist. Bis dahin zeigt die App „noch nicht gesendet“.
  Grund: Wunsch der Person, im Laden gibt es oft kein Netz. Abhaken ist harmlos: doppelt senden schadet nicht.
- **Ausnahme von „Keine Offline-Schreibzugriffe“ (1.5), nur Zähler „Nutzungen“ in den Packlisten** (ab 1.7.4, Wunsch der Person, 23.11.2026):
  + und − zählen sofort im Gerät. Ohne Netz bleiben die Schritte im Gerät (`thetadex_pack_zaehler_offen`, nur Kennung des Items und Zahl) und werden nachgetragen,
  sobald wieder Netz da ist (beim nächsten Tipp, beim Laden, beim Zurückkehren in die App). Bis dahin steht „noch nicht gesendet (+2)“ da.
  Grund: unterwegs (Trekking) gibt es oft kein Netz. Folge: Bricht eine Antwort nach dem Speichern ab (Zeitüberschreitung), kann ein Schritt doppelt zählen; die Zahl lässt sich im Besitz-Formular korrigieren.
  Ab 1.7.5 merkt sich das Gerät auch die Zähler, die zuletzt über einer Liste standen (`thetadex_pack_zaehler_geraet`: Kennung, Name des Items, Zahl).
  Wird die App ohne Netz neu geöffnet, zeigt der Reiter nur diese Zähler mit − und +. Die Packliste selbst liegt weiter nur im Arbeitsspeicher (Wunsch der Person: nur der Zähler offline).
- **Im Gerät (Ergänzung zu 5):** die Einkaufsliste (`thetadex_einkaufsliste`), abgehakte vor „Einkauf fertig“ (`thetadex_einkauf_haken`)
  und die noch nicht gesendeten Haken (`thetadex_einkauf_offen`), die noch nicht gesendeten Zähler-Schritte der Packlisten (`thetadex_pack_zaehler_offen`, ab 1.7.4) und die zuletzt gezeigten Zähler (`thetadex_pack_zaehler_geraet`, ab 1.7.5), die Uni-Daten (`thetadex_uni`), das laufende Jahr des Bingos (`thetadex_bingo`, ab 1.9.2); bei Besuchern die Kennung des
  geteilten Döner-Skripts (`thetadex_oeffentlich`). Sonst nichts Neues.
- **Döner öffentlich** (Wunsch der Person, 29.10.2026): Jede Person mit dem Link kann Bewertungen sehen und abgeben.
  Ändern und Löschen geht nur im Sheet durch die Person. Es werden keine Namen von Bewertenden gespeichert.
  Schutz gegen Spam und böse Eingaben im Skript: feste Längen (Laden 60, Begründung 300 Zeichen), Sterne nur ganze Zahlen 1 bis 10 oder leer,
  Datum setzt das Skript selbst, `bereinigeText_`, höchstens 30 neue Bewertungen pro Stunde für alle zusammen (`CacheService`),
  ein verstecktes Lockfeld gegen Bots, `LockService`. Die App zeigt alle Texte nur mit `textContent`.
  Ehrlich: Apps Script kennt keine IP-Adressen. Wer es darauf anlegt, kann im Rahmen der Grenze Unsinn eintragen. Die Person löscht das dann im Sheet.
- **Bilder bei Besitz** (Entscheidung der Person, 30.10.2026): Bild hochladen (die App verkleinert auf höchstens 1600 px, JPEG) oder
  Google-Drive-Link einfügen. Die Datei liegt im Drive der Person (hochgeladene im privaten Ordner „Thetadex Besitz“), im Sheet nur ihre Kennung.
  Das Skript liest sie als die Person und gibt sie nur mit Passwort und nur für eingetragene Bilder als Text heraus (`data:`-Bild).
  Nichts wird öffentlich geteilt, die Content-Security-Policy bleibt gleich. Das Skript `leben` braucht dafür einmal die Drive-Erlaubnis.
- **Bilder** (DSA, Entscheidung der Person, 31.10.2026): wie bei Besitz im Google Drive der Person (privater Ordner „Thetadex DSA“), im Sheet nur die Kennung.
  Ein geteilter Bogen zeigt sein Bild über das Skript als `data:`-Bild. Die Content-Security-Policy bleibt gleich (`img-src 'self' data:`).
- **Würfel** (W4, W6, W8, W10, W12, W20) rechnen nur im Gerät mit `crypto.getRandomValues`, ohne Verzerrung (passende Würfe werden neu gezogen). Nichts wird gespeichert.
- **Woche am Handy:** im Hochformat ein schmales Raster mit 7 Spalten (nur Titel), darunter die Liste je Tag; im Querformat und am PC nur das Raster (Wunsch der Person, 31.10.2026).
  Eine Web-App kann das Drehen nicht erzwingen, darum ein Hinweis „Für die Woche das Handy drehen“.
- **Kontowecker (Etappe 9, fertig 1.11.2026):** Eine Web-App kann keine SMS lesen, E-Mail geht beim Kontowecker nicht. Die Person nutzt Android.
  - **Weg:** Die Handy-App „SMS to URL Forwarder“ (offen, ohne Werbung und Tracker, über F-Droid; Entscheidung der Person) schickt jede SMS
    des Kontowecker-Absenders (nur dieser Absender, nie `*`) per HTTPS an die Adresse des Finanz-Skripts. Regel in der App: URL = Adresse des Finanz-Skripts
    (endet auf `/exec`), Header-Feld `{}` (leer lehnt die App ab), JSON-Vorlage
    `{"action":"sms","schluessel":"…","von":"%from%","text":"%text%","zeit":%sentStamp%}`, gerade Anführungszeichen. Akku: „Nicht eingeschränkt“.
  - **Schlüssel:** eigener `SMS_SCHLUESSEL` (64 Zeichen, `smsSchluesselErzeugen` im Editor; neuer Schlüssel = alter ungültig). Er kann nur eine SMS als „offen“ ablegen,
    nichts lesen, nichts buchen. Keine Sperre nach Fehlversuchen: nicht zu erraten, und eine Sperre ließe Fremde echte SMS blockieren.
    Kopfzeilen (`X-Signature`) liest Apps Script nicht, darum steht der Schlüssel im Inhalt.
  - **Skript:** Blatt `SMS` (siehe 2.3), doppelte SMS über Prüfsumme erkannt, höchstens 50 am Tag, Zeilen der SMS mit „ | “ getrennt.
    Enthält eine SMS mehrere Umsatz-Zeilen, legt das Skript je Umsatz eine eigene Zeile an („Teil 1/2 | …“, Prüfsumme mit „-1“, „-2“; ab 1.1.8).
    Die Weiterleitungs-App zeigt immer „erfolgreich“; ob das Skript angenommen hat, steht im Editor unter „Ausführungen“ („SMS angenommen“ / „SMS abgelehnt: <Grund>“).
  - **App:** Finanzen → „Noch zuordnen“: am Handy und unter 1200 px eigener Umschalter „SMS (n)“, ab 1200 px rechts neben dem Formular, ohne offene SMS unsichtbar
    (Wunsch der Person: „Buchen“ passt auf einen Bildschirm). „Übernehmen“ füllt das Formular, gebucht wird erst mit Ausgabe oder Einnahme (immer mit Prüfung, Entscheidung der Person).
    Die Liste lädt neu beim Öffnen des Reiters, beim Tippen auf „SMS“, wenn die Seite wieder sichtbar wird, und alle 5 Minuten (ab 1.1.7). „Verwerfen“ erledigt ohne Buchung. Nach Buchen oder Verwerfen löscht das Skript Text und Absender (Entscheidung der Person).
    Ab 1.13.40 (Wunsch der Person, 18.12.2026): Nach einer Buchung aus einer SMS springt die App zurück zu „SMS“, solange noch SMS offen sind (am PC ab 1200 px ändert sich nichts, die Liste steht daneben).
  - **Vorschlag:** erste Zeile `<Gegenseite>: <Betrag> EUR` ohne „Saldo“; Minus = Ausgabe, sonst Einnahme; Zweck = Gegenseite oder Suchwort-Treffer
    (Blatt `Einstellungen`, `liste` = `sms`); Datum der SMS; immer Konto `Konto` (nur Girokonto). Bankname und echte SMS stehen nie im Repo.
  - Prüfung Sicherheit und Datenschutz: Bericht `pruefung/etappe-9-kontowecker-bericht.md` in den Projektdateien, nichts zu bauen.

---

## 5. Technik-Merkzettel

- **Hilfsmodule** vor dem Neubauen suchen und wiederverwenden. Lies die Datei, bevor du sie benutzt. Rate keine Signaturen.
  Liste: `js/ui/dom.js` (`el`, `leeren`, `sichereUrl`, `heute`, `kalenderBeiKlick`, ab 1.3.29 `MONATE`, `euro`, `vergleiche`, `datumText`), `js/ui/kalender.js` (`plusTage`, `wochenStart`, `monatsRaster`, `eintraegeAm`, `tageListe`, `kursSemester`, `istFrei`, `spuren`, `arbeitsMinuten`, `stundenText` …), `js/ui/auswahl.js` (`auswahlFeld`), `js/ui/overlay.js` (`zeigeGespeichert`), `js/ui/farben.js` (`farbRegeln`), `js/ui/aussehen.js` (`wendeAussehenAn`, `setzeAussehen`), `js/ui/bild.js` (`verkleinereBild`, `bildAdresse`, ab 1.3.29 `bildSpeicher(skript)` mit `.hole(id)`, ab 1.4.0 `bildFeld({ id, alt, bilder })` = ein Bild-Feld mit Datei, Drive-Link und Vorschau für Besitz und Pen & Paper), `js/ui/wuerfel.js` (`wurf`, `wuerfelKnopf`), `js/store.js` (`lesen`, `schreiben`, `abmelden`, `istEingerichtet`),
  `js/api.js` (`api(skript, action, daten)`, `apiOeffentlich(adresse, action, daten)` ohne Passwort, `ApiFehler` mit `code`; ab 1.3.29 bricht jede Anfrage nach 60 Sekunden ab, mit Bild nach 180, Code `zeit`).
- **GitHub Pages hängt** (Erfahrung 4.11.2026): Bleibt „pages build and deployment“ auf „Queued“ oder bricht mit „Timeout reached“ ab, liegt es an GitHub, nicht am Code.
  Erst „Re-run all jobs“; hilft das nicht, startet die nächste Änderung auf `main` einen neuen Lauf, der hängende wartende Läufe ersetzt.
- **Ein Syntaxfehler** in einer Datei lässt die Ansicht ausfallen. Dann zuerst die zuletzt geänderten Dateien auf fehlende oder doppelte Klammern prüfen.
- **Skript `gemeinsam`:** `tabelle_` liest jedes Blatt je Anfrage nur einmal (ab 1.3.30). Wer nicht über `neu_` oder `aendere_` ins Blatt schreibt, ruft danach `vergiss_(name)` auf.
- **Skript:** Keine `appsscript.json` im Repo. Bewährte Helfer aus dem Finanz-Skript wiederverwenden:
  `jsonOut_`, `pruefePin_`, `bereinigeText_`, `pruefeEingabe_`, `LockService`-Muster.
- **Skripteigenschaften** (nur im Editor, je Skript): `APP_PIN`; im Skript `gemeinsam` zusätzlich `PARTNER_PIN`; im Skript `karte` statt `APP_PIN` nur `KARTE_PIN` (eigenes Passwort, mindestens 12 Zeichen, ab 10.1; die App speichert es als `thetadex_karte_passwort` und schickt es nur an `karte`); im Skript `amrum` zusätzlich `AUFNAHME_PIN` und `FAMILIE_PIN` (ab 1.14.13, mindestens 12 Zeichen, sonst gilt es nicht); im Skript `finanzen` zusätzlich `SMS_SCHLUESSEL` (nur für die Aktion `sms`, legt die Funktion `smsSchluesselErzeugen` an, ab 9.1); im Skript `dsa` ab 1.13.8 `OEFFENTLICH` (`ja` = Gruppen-Link an, von Hand); in den Skripten `leben`, `dsa` und `gemeinsam` (ab 1.3.4) legt `einrichten` selbst `BILD_ORDNER` an (Kennung des Bild-Ordners); im Skript `leben` ab 1.5.3 zusätzlich `HERBAR_ORDNER` (Ordner „Thetadex Herbarium“); im Skript `gemeinsam` ab 1.6.0 zusätzlich `BUCKET_ORDNER` (Ordner „Thetadex Bucket List“, legt `einrichten` an).
- **Im Gerät (localStorage):** nur Passwort, Script-Adressen, geladene Einstellungen, zuletzt bekannte Kontostände, die Wahl beim Aussehen (`thetadex_aussehen`),
  die offene Einkaufsliste (`thetadex_einkaufsliste`, nur Einträge mit Namen, Abteilung, Einheit), abgehakte Einträge vor „Einkauf fertig“ (`thetadex_einkauf_haken`)
  und noch nicht gesendete Haken (`thetadex_einkauf_offen`), die zuletzt geladenen Uni-Daten (`thetadex_uni`, ab 0.5.3), der gewählte Bogen bei Pen & Paper (`thetadex_dsa_bogen`, nur die Kennung, ab 0.6.1), die selbst erstellten Links zum Teilen (`thetadex_dsa_links`, Bogen-Kennung → Schlüssel, ab 0.6.6), die gewählte Ansicht bei Pen & Paper (`thetadex_dsa_modus`, ab 0.6.8), bei der Visitenkarte das eigene Passwort (`thetadex_karte_passwort`, ab 10.1), die selbst erstellten Schlüssel (`thetadex_karte_links`, Karte → Schlüssel) und die gewählte Karte (`thetadex_karte_wahl`, ab 10.3), die geladenen Amrum-Spaziergänge (`thetadex_amrum`, ab 1.14.2) und die GPX-Texte, die noch nicht in Drive sind (`thetadex_amrum_gpx_<id>`, ab 1.14.3).
  Schlüssel mit Vorsilbe `thetadex_`. Keine Tracking-Einträge im Gerät speichern. Abmelden löscht alles.
  Die Tracking-Felder hält die App nur im Arbeitsspeicher (10 Minuten), damit das Formular schnell da ist.
- **Kopfzeile angeheftet** (ab 1.3.22, Wunsch der Person, 16.11.2026): `.kopf` ist `position: sticky`. `js/app.js` schreibt ihre Höhe in `--kopf-hoehe`; andere feste Leisten nutzen `top: var(--kopf-hoehe, 0px)`.
- **Fremder Rahmen** (ab 0.8.0): Läuft die Seite eingebettet in einer anderen Seite, zeigt `js/app.js` nur einen Hinweis (Schutz vor Klick-Fallen; `frame-ancestors` geht auf GitHub Pages nicht).
- **Neu laden** nach einem Update nur, wenn auf dieser Seite „Jetzt neu laden“ getippt wurde (`js/app.js`). Sonst lud die Seite
  beim ersten Besuch von selbst neu, weil der Service Worker die Seite übernimmt (`clients.claim`), und Formulare waren weg.
- **Service Worker** (`sw.js`): App-Dateien zwischenspeichern (`<name>-<VERSION>`, beim Installieren mit `cache: 'reload'` frisch vom Server, ab 0.8.2), Daten nicht im Service Worker,
  Anfragen an die Skripte nie aus dem Zwischenspeicher. Auf `#/karte/…` meldet `js/app.js` keinen Service Worker an (Besucher, ab 1.3.29). Jede geänderte Datei braucht eine neue VERSION, sonst bekommen Geräte sie nicht.
- **Barrierefreiheit beim Bauen:** genau eine `h1` je Seite, jedes Feld mit Beschriftung, Fenster mit `role="dialog"` und `aria-modal="true"`,
  Überschriften ohne Sprung.

---

## 6. Dateiübersicht

- Hauptordner: `CLAUDE.md` (zeigt nur hierher), `README.md`, `LIZENZEN.md` (Lizenztexte von Chart.js, @kurkle/color, Feather-Zahnrad; neue fremde Teile hier eintragen), `index.html`, `manifest.webmanifest`, `sw.js`, `.nojekyll` (GitHub Pages ohne Jekyll).
- `css/`: `base.css` (Farben, hell und dunkel), `layout.css` (Kopf, Reiterleiste unten am Handy, links am PC), `components.css`.
- `js/`: `app.js` (Routing, Reiterleiste, Update-Hinweis), `config.js` (VERSION, `features`, `BEREICHE`, `SKRIPTE`), `api.js`, `store.js`, `ui/dom.js`.
- `js/views/`: `start.js` (Kacheln), `einstellungen.js`, `info.js`, `nichtgefunden.js`, `doener.js`, `tracking.js`, `tracking-fazit.js` (Jahres-Fazit in der Übersicht, ab 1.13.56), `tracking-zyklus.js` (Zyklus im Fazit, ab 1.13.58, und oben in der Übersicht, ab 1.13.63), `finanzen.js`, `finanzen-auswertung.js`, `finanzen-fazit.js` (Fazit in der Auswertung, ab 1.13.43), `finanzen-preise.js` (Beträge mit „gilt ab“, ab 1.13.50), `finanzen-abos.js` (Overlay „Abos: wer schuldet was?“, ab 1.13.49), `finanzen-sms.js` (Noch zuordnen, Vorschlag aus der SMS, ab 9.2), `finanzen-einstellungen.js` (Blatt `Einstellungen` bearbeiten, mit Hinweisen je Zeile, ab 1.13.21), `besitz.js`, `einkauf.js`, `uni.js`, `uni-kalender.js` (Kalender zeichnen), `dsa.js` (Pen & Paper), `dsa-abenteuer.js` (Ansichten Abenteuer und DM, ab 0.6.8), `karte.js` (Visitenkarte für Besucher und `zeichneKarte` für die Vorschau, ab 10.2), `visitenkarte.js` (Vorschau, Links und QR-Code für die Person, ab 10.3), `herbarium.js` (Reiter Herbarium, ab 13.2, und Reiter Karteikarten, ab 1.13.68), `bucketlist.js` (Bucket List, ab 14.2; ab 1.13.53 Teil von „Projekte & Bucket“), `projekte.js` (Reiter Projekte, ab 16.2), `bingo.js` (Unterreiter Bingo im Reiter Projekte, ab 17.2), `packlisten.js` (Reiter Packlisten, ab 15.2), `aktivismus.js` (Reiter Aktivismus mit Uploadplan, ab 20.2, Board ab 1.12.6), `traumtagebuch.js` (Reiter Traumtagebuch, ab 21.2), `urlaube.js` (Reiter Urlaube, ab 1.14.0; Länder und Kontinente in `js/ui/laender.js`). `vendor/qrcode.js`: QR Code Generator 1.4.4. `icons/social/`: Symbole für Instagram, LinkedIn, Signal (ab 1.2.8). `js/ui/kalender.js`: Rechenhelfer für den Kalender. `vendor/chart.umd.js`: Chart.js 4.4.1, nur in der Auswertung geladen. `js/ui/auswahl.js`: Auswahlfeld mit Freitext (Zweck, Kategorie, Ort, ausgeliehen an); Tipp ins Feld öffnet die Liste. `js/ui/overlay.js`: Fenster „Gespeichert“. `js/ui/farben.js`: Farbregeln der Tracking-Übersicht. `js/ui/aussehen.js`: Hell, Dunkel, Wie Gerät. `js/ui/bild.js`: Bilder verkleinern. `js/ui/wuerfel.js`: Würfel (Pen & Paper und geteilter Bogen). `js/ui/modell3d.js`: 3D-Betrachter für GLB-Dateien (Pen & Paper, ab 1.13.33). `js/ui/wischen.js`: Wischen wechselt den Unterreiter (ab 1.13.39).
- `icons/`: `thetadex-icon.svg`, `thetadex-icon-512.png`, `-192.png`, `-180.png` (Apple), `thetadex-icon-maskable-512.png` (Android-Startbildschirm, füllt die Form aus). `icons/reiter/<id>.svg`: Symbole der Reiter (Farbe per CSS-Maske). `icons/einstellungen.svg`: Zahnrad in der Kopfzeile. `icons/thetadex-karte.svg`: Karteikarte ohne Grund (Startseite). `icons/w20.svg`: W20 bei Pen & Paper. `icons/reiter/visitenkarte.svg`: Kachel Visitenkarte (ab 10.3). `icons/reiter/herbarium.svg`: Blatt, Reiter Herbarium (ab 13.2). `icons/reiter/karteikarten.svg`: Kartenstapel, Reiter Karteikarten (ab 1.13.68). `icons/reiter/bucketlist.svg`: Zielscheibe, Reiter Bucket List (ab 14.2). `icons/reiter/projekte.svg`: Hammer, Reiter Projekte (ab 16.2). `icons/reiter/aktivismus.svg`: Megafon, Reiter Aktivismus (ab 20.2). `icons/reiter/traumtagebuch.svg`: Traumfänger, Reiter Traumtagebuch (ab 21.2). `icons/reiter/urlaube.svg`: Flugzeug, Reiter Urlaube, dazu `icons/flaggen/` und `icons/kontinente/` (ab 1.14.0). `icons/werkzeug.svg`: Hammer und Schraubenschlüssel vor der Überschrift Projekte (ab 1.8.4).
- `docs/`: `STAND.md` (diese Datei), `GESCHICHTE.md` (Rückblick, nur bei Bedarf lesen); während einer Etappe ihr Plan (`PLAN-ETAPPE-<n>.md`, zurzeit `PLAN-ETAPPE-18.md`).
- `apps-script/tracking/Code.gs` (ohne PIN), `apps-script/finanzen/Code.gs` (Passwort in den Skripteigenschaften),
  `apps-script/doener/Code.gs` (öffentlich, ohne Passwort, Funktion `einrichten`), `apps-script/leben/Code.gs` (Besitz, Herbarium, ab 1.7.0 Packlisten, mit Passwort, Funktion `einrichten`), ab 1.13.36 daneben `apps-script/leben/Groesse.gs` (einmalig Größe aus der Notiz übernehmen),
  `apps-script/gemeinsam/Code.gs` (Einkauf und Uni, `APP_PIN` und `PARTNER_PIN`, Funktion `einrichten`), `apps-script/dsa/Code.gs` (Pen & Paper, mit Passwort, ohne nur `geteilt`, Funktion `einrichten`),
  `apps-script/karte/Code.gs` (Visitenkarte, mit `KARTE_PIN`, ohne nur `karte`, `bild_karte` mit Schlüssel, Funktion `einrichten`, ab 10.1),
  `apps-script/aktivismus/Code.gs` (Uploadplan, nur `APP_PIN`, Funktion `einrichten`, ab 20.1).

---

## 7. Pläne

### 7.1 Etappe 0 „Start“ (0.0.x) – fertig

- 0.0 Sichern (Sheets kopiert, alte Repos als ZIP), 0.1 App-Gerüst, 0.2 Skripte vereinheitlicht (Passwort `APP_PIN`, neue Bereitstellungen),
  0.3 Plan Version 1 (7.2). Einzelheiten in `docs/GESCHICHTE.md` und in den Pull Requests #1 bis #6.


### 7.2 Plan Version 1 (alle Etappen fertig)

Der Plan Version 1 mit den Etappen 1 bis 11 ist ganz umgesetzt. Sein Text steht in `docs/GESCHICHTE.md` (Teil 2, früher hier als 7.2).
Hinweise im Code wie „STAND.md 7.2, Etappe 2“ meinen diesen Teil. Neue Etappen bekommen wieder einen eigenen Plan (`docs/PLAN-ETAPPE-<n>.md`).

---

## 8. Geschichte

Die Geschichte aller Versionen steht in `docs/GESCHICHTE.md` (Teil 3). Nach jedem Schritt kommt dort unten eine kurze Zeile dazu.
Letzte Versionen:

- **1.13.4** Schritt 21.4: Funde der Prüfung behoben (Formular schließt nicht aus Versehen, nur Schlafwerte im Speicher).
- **1.13.5** Besitz: Trefferzahl bei Suche und Filter zeigt auch die Stück.
- **1.13.6** Besitz: Items und Stück auch an jeder Orts- und Unterort-Überschrift.
- **1.13.7** Pen & Paper: farbige Abschnitte in Rosa (Streifen links, Hauch hinter der Überschrift).
- **1.13.8** Pen & Paper: Gruppen-Link ohne Passwort, Bögen nur lesen, Abenteuer darf jede*r ergänzen.
- **1.13.9** Pen & Paper: jede Änderung am Verlauf gehört zu einer Session.
- **1.13.10** Pen & Paper: neues Abenteuer direkt im Fenster für „+“ oder „−“.
- **1.13.11** Pen & Paper: „Wer war dabei“ und Kampagne bei gespielten Abenteuern.
- **1.13.12** Pen & Paper: alle Abenteuer in einer Liste, Filter nach Jahr, eigenes Datum, Kopfleisten nicht rosa.
- **1.13.13** Pen & Paper: Datum rechts in der Kopfleiste der Abenteuer, „+ Session“ im Abenteuer.
- **1.13.14** Pen & Paper: neueste Abenteuer oben, Titelbild in der Kopfleiste, „Wer war dabei“ als Namen zum Antippen.
- **1.13.15** Pen & Paper: mehr Luft in den Abenteuern, „Wer hat gemastert“, Grenze fürs Lesen im Gruppen-Link, Aufräumen; Prüfung 1.13.7 bis 1.13.14 (`pruefung/pnp-ausweiten-bericht.md`).
- **1.13.16** Geteilte Links: am Handy keine Leiste unten, wenn dort nur „Start“ stünde (Besucher von Gruppen-Link und Döner-Link).
- **1.13.17** Visitenkarte: Link-Kasten schlanker, nur „QR-Code zeigen“ bzw. „Link erstellen“, der Rest hinter dem Zahnrad, ohne Zeile mit dem Link.
- **1.13.18** Pen & Paper: Verlauf ganz unten, Vor-/Nachteile neben Sonderfertigkeiten/Gaben, Waffen mit Basiswert + Talent, Hintergrundgeschichte.
- **1.13.19** Pen & Paper: Hintergrundgeschichte auch im Gruppen-Link.
- **1.13.20** Pen & Paper: Hintergrundgeschichte direkt unter dem Kopf mit Bild.
- **1.13.21** Finanzen: Blatt „Einstellungen“ in der App bearbeiten (Umschalter „Einstellungen“), mit Erklärung je Art und Hinweisen zu falschen Zeilen.
- **1.13.22** Finanzen: Einstellungen hinter einem Zahnrad rechts über dem Bereich, Maske schlanker.
- **1.13.24** Finanzen-Einstellungen: Rückzahlung und ihr fester Zweck zusammen, nur noch an einer Stelle pflegen.
- **1.13.25** Finanzen-Einstellungen: SMS-Suchwörter direkt beim Zweck bzw. bei der Rückzahlung.
- **1.13.26** Finanzen-Einstellungen: Eigenanteil als Feld „Dein Anteil“ bei der Kategorie.
- **1.13.27** Finanzen-Einstellungen: ein Formular je festem Posten, „Wer zahlt dir davon zurück?“ legt die Rückzahlungen an.
- **1.13.28** Finanzen: dieselbe Person darf in einer Kategorie für mehrere Zwecke zurückzahlen.
- **1.13.29** PC: Seitenleiste bleibt beim Blättern stehen und blättert für sich.
- **1.13.30** Finanzen-Einstellungen: Übersicht kürzer, Blöcke Posten, Kategorien, Noch zuordnen.
- **1.13.32** Finanzen-Einstellungen: „Wer zahlt zurück?“ mit Namensvorschlägen und eigenen SMS-Wörtern je Person.
- **1.13.33** Pen & Paper: 3D-Modell je Bogen, Tipp auf das Bild zeigt es drehbar.
- **1.13.35** Pen & Paper: 3D-Modell verschieben und zur Stelle unter Maus bzw. Fingern zoomen.
- **1.13.37** Besitz: Haken „nicht mehr im Besitz“ (Anzahl 0), mit Suchwort sichtbar mit Label, zählt nicht mit.
- **1.13.36** Besitz: Spalte Größe (mit Extra-Skript zum Übernehmen aus der Notiz), Kaufpreis und Kaufdatum aus der Liste, Items und Stück zweizeilig, Kacheln der Übersicht setzen den Filter.
- **1.13.39** Überall: Wischen nach links oder rechts wechselt den Unterreiter der ersten Ebene.
- **1.13.40** Finanzen: nach einer Buchung aus einer SMS zurück zu „SMS“; neuer Haken „Ausgelegt“ (Geld kommt ganz zurück).
- **1.13.41** Uni: Karten fertiger Module leicht grün.
- **1.13.42** Finanzen-Auswertung: lange Zwecke in „Größte Ausgaben“ und „Letzte Buchungen“ werden gekürzt, statt die Seite am Handy breiter als den Bildschirm zu machen.
- **1.13.43** Finanzen-Auswertung: Fazit mit fertigen Zahlen (Satz, Ausgaben und Einnahmen je Kategorie, „Was auffällt“).
- **1.13.44** Finanzen-Auswertung: Fazit zeigt, was übrig bleibt, wo sich sparen lässt und ob der Zuschuss nötig ist; „Eingenommen“ und „Ausgegeben“ sind wieder da.
- **1.13.45** Finanzen-Auswertung: Monatsbudget mit Fixkosten (offen blass, bezahlt kräftig) und dem, was noch für Essen und Co. frei ist.
- **1.13.46** Finanzen-Auswertung: Bafög-Zahlungen je Monat unter den Kacheln (neue `Code.gs` im Finanz-Skript nötig).
- **1.13.47** Finanzen-Auswertung: neue Reihenfolge (Budget als Zweites), Listen mit Balken statt Ringe, Kacheln der größten Kategorien mit Durchschnitt.
- **1.13.48** Finanz-Skript: Bafög-Beträge für spätere Monate zählen erst ab ihrem Monat (neue `Code.gs` nötig).
- **1.13.49** Finanzen-Auswertung: Overlay „Abos: wer schuldet was?“ über die Kacheln Abos und Wohnen.
- **1.13.50** Finanz-Einstellungen: geänderte Beträge mit „gilt ab“, alte Monate behalten den alten Betrag (neue `Code.gs` nötig).
- **1.13.51** Bingo: volle Reihen und Spalten bekommen einen grünen Rahmen, bei einer vollen Diagonale jedes Feld einen eigenen; oben steht die Zahl der Bingos.
- **1.13.52** Bingo: die Rahmen einer Diagonale sind an den Ecken mit einer schmalen Brücke verbunden.
- **1.13.53** Projekte und Bucket List sind ein Reiter „Projekte & Bucket“ mit den Unterreitern Projekte, Bingo, Bucket List und den weiteren Listen.
- **1.13.54** Packlisten: Dropdown statt Unterreiter; einmalige Listen mit Suchleiste aus dem Besitz und „Liste schließen“ (neue `Code.gs` im Skript `leben` und `einrichten` nötig).
- **1.13.55** Packlisten: Die Suche im Besitz zeigt nur den Namen, den Ort nur bei gleichnamigen Items.
- **1.13.56** Tracking: Übersicht startet mit dem aktuellen Monat, Tipp zeigt den Wert, Fazit je Jahr; ein zweiter Eintrag für denselben Tag ersetzt den ersten (neue `Code.gs` im Skript `tracking` nötig).
- **1.13.57** Tracking: Felder können ab und bis zu einem Tag gelten; das Fazit vergleicht auch Stufen und Zahlen (gleiche neue `Code.gs` wie 1.13.56).
- **1.13.58** Tracking: Zyklus im Jahres-Fazit (letzter Beginn, Länge, nächster Termin, Vergleich je Phase), Spalte `rolle` im Blatt `Einstellungen` (neue `Code.gs`).
- **1.13.60** Tracking: Tage mit offenem Nachtrag stehen in der Übersicht und lassen sich dort auf erledigt setzen (Rolle `nachtragen`, neue `Code.gs`). 1.13.61 gehört zu einem anderen Pull Request.
- **1.13.61** Verbund: Projekt, Bucket-Ziel und Bingo-Karte gehören zusammen, eins erledigt erledigt alle (Bingo nur laufendes Jahr); Knöpfe „Als Projekt anlegen“ und „Als Bingo-Karte“ (neue `Code.gs` im Skript `gemeinsam`, `einrichten` nötig).
- **1.13.62** Tracking: neue Zellfarben Orange und Violett; schwierige Werte im Zyklus-Vergleich stehen in der Spalte `rolle`, nicht mehr in den Farben.
- **1.13.63** Tracking: Zyklus oben in der Übersicht zum Aufklappen, Vorhersage mit Datum, Rechenweg und Phasen-Balken.
- **1.13.64** Tracking: Zyklus vereinfacht, große Zahl für die nächste Blutung, beschrifteter Balken, Durchschnittswerte statt Rechenweg.
- **1.13.65** Tracking: Die Seite lässt sich in der Übersicht nicht mehr über den Rand wischen.
- **1.13.66** Tracking: Die Tabelle passt ganz auf den Bildschirm, ein Tipp zeigt die ganze Reihe des Tages.
- **1.13.67** Tracking: In der Karte des Tages steht bei Werten ohne Farbe ein Strich statt eines leeren Kreises.
- **1.13.68** Karteikarten: eigener Reiter mit Übersicht der Fachbereiche, neu mit Tieren; das Herbarium zeigt nur noch die Pflanzenliste.
- **1.13.69** Karteikarten: Balken je Fachbereich, wie viel Prozent der Karten gekonnt sind (ab Fach 4).
- **1.13.70** Karteikarten: Fachbereiche SRE, Flora und Fauna mit Unterbereichen, gemischt lernen; gekonnt zählt erst ab Fach 5.
- **1.14.0** Urlaube: neuer Reiter mit Unterreiter „Länder“, Flaggen je Kontinent, ein Tipp zeigt wann und wo.
- **1.14.1** Urlaube: Ein Tipp auf einen Kontinent zeigt seine Karte, besuchte Länder grün.
- **1.14.2** Urlaube: Unterreiter „Amrum“ mit Inselkarte, GPX-Dateien laden, zählen, wie oft wo gelaufen.
- **1.14.3** Amrum: Abschnitte von 250 m, GPX-Dateien in Drive, Spuren im neuen Sheet „Amrum“.
- **1.14.4** Urlaube: Symbol des Reiters ist ein Flugzeug.
- **1.14.5** Urlaube: Stadt- und Zwergstaaten, die noch fehlen, stehen als leerer Kreis auf der Karte.
- **1.14.6** Amrum: „Amrum Spuren“ lädt Spaziergänge selbst hoch, Thetadex wertet sie beim Öffnen aus.
- **1.14.7** Amrum: Fazit in Sätzen, Knöpfe unter der Statistik, Schutzgebiete nicht mehr auf der Karte.
- **1.14.8** Einstellungen: je Skript eine aufklappbare Zeile mit Zustand statt einer langen Liste von Adressfeldern.
- **1.14.10** Einstellungen: Das Passwort steht in den aufklappbaren Zeilen (1.14.9 gehört zu einem anderen Pull Request).
- **1.14.12** Einstellungen: zwei Hinweissätze entfernt, die Prüfung sagt „steht“ statt „klappt“ (1.14.11 gehört zu einem anderen Pull Request).
- **1.14.13** Amrum: Familien-Link mit eigenem Passwort, Name je Spaziergang.
