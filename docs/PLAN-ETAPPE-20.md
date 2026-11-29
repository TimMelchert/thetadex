# Plan Etappe 20 „Aktivismus“ (1.12.x)

Stand: 29.11.2026, Schritt 20.0 (1.12.1). Grundlage: Wünsche und Antworten der Person (29.11.2026). Am Ende der Etappe wird dieser Plan in `docs/STAND.md` eingearbeitet und gelöscht.
Die Nummer 19 bleibt frei für die Etappe „Bollerwagen“, die noch offen ist (Hinweis der Person, 29.11.2026).

## 1. Ziel

Ein neuer Reiter **„Aktivismus“** für die politische und aktivistische Arbeit der Person in Social Media (Instagram und LinkedIn).
Schritt 1 ist der **Uploadplan**: Welche Beiträge sind geplant, wann, auf welchem Kanal, mit welcher Caption, und was ist schon gepostet.
Weitere Punkte im Reiter kommen später (die Person legt sie noch fest).

- Plan und Texte entstehen **in einem anderen Claude-Projekt** der Person, nicht in Thetadex.
- Thetadex **liest im Normalfall nur**: Stand und geplante Beiträge. Bearbeiten ist erlaubt, aber die Ausnahme.
- In Thetadex markiert die Person einen Beitrag als **„gepostet“** (mit Datum und, wenn sie will, Link zum Beitrag).
- Nur die Person. Kein Partner-Zugang, kein Teilen (Antwort der Person, 29.11.2026).

## 2. Wie die Daten fließen

```
Anderes Projekt ──schreibt──▶ Drive-Ordner „TM Aktivismus“: uploadplan-<Zeit>.json, Regeln, Texte, 00-LIESMICH
                                   │
Skript „aktivismus“ ──liest JSON──▶ Sheet „Aktivismus“ (liegt im selben Ordner), Blatt „uploadplan“
                                   │
Thetadex (Reiter) ◀──liest/ändert── Skript „aktivismus“
Anderes Projekt ◀──liest Sheet── (sieht Status „gepostet“ und Änderungen aus Thetadex)
```

- **Warum eine JSON-Datei statt direkt ins Sheet:** Das andere Projekt erreicht Drive nur über die Google-Drive-Anbindung von Claude.
  Damit kann es Dateien lesen und neue anlegen, aber keine Zellen in einem Sheet ändern. Darum legt es je neuem Stand eine Datei
  `uploadplan-JJJJ-MM-TT-HHMM.json` in den Ordner. JSON statt CSV, weil Captions Zeilenumbrüche, Kommas und Emojis haben.
  Die Datei enthält nur neue und geänderte Beiträge (spart Tokens im anderen Projekt); alles andere bleibt im Sheet stehen.
- **Das Sheet ist die eine Quelle für die App.** Das Skript übernimmt die neuen JSON-Dateien ins Blatt `uploadplan` (siehe 4).
- **Das andere Projekt liest das Sheet zurück** (die Anbindung kann Sheets lesen). So sieht es, was gepostet ist und was in Thetadex geändert wurde,
  bevor es eine neue Datei schreibt.
- **Regeln und Texte** (Ton, Hashtag-Regeln, längere Texte zu Karussells, Hintergrund) liegen als eigene Dateien im Ordner, damit alle Projekte sie lesen können.
  Thetadex liest sie nicht; das Blatt nennt höchstens den Dateinamen (`text_datei`).
- **Navigationsdatei `00-LIESMICH`** im Ordner (Antwort auf die Frage der Person: ja). Sie sagt, welche Datei wofür ist und wer was schreibt.
  Jedes Projekt liest sie zuerst. Das Skript liest sie nicht.

## 3. Sheet „Aktivismus“, Blatt `uploadplan` (Schritt 20.1)

Eigenes Sheet mit eigenem Skript `apps-script/aktivismus/Code.gs` (Antwort der Person, 29.11.2026). Grund wie in STAND.md 2.2: getrennt nach „Wer darf das sehen?“.
Das Sheet liegt im Drive-Ordner „TM Aktivismus“. Kopfzeile in Zeile 1. Eine Zeile je Beitrag.

| Spalte | Wer schreibt | Inhalt (Grenze) |
| --- | --- | --- |
| `id` | Plan | feste Kennung des Beitrags, vergibt das andere Projekt (Buchstaben, Ziffern, `-`, `_`, 3 bis 40) |
| `datum` | Plan | `JJJJ-MM-TT`, leer = noch ohne Termin (Idee) |
| `uhrzeit` | Plan | `HH:MM` oder leer |
| `kanal` | Plan | `instagram`, `linkedin` oder beide mit Komma (`instagram,linkedin`) |
| `art` | Plan | `post`, `karussell`, `reel`, `story`, `artikel`, `sonstiges` |
| `titel` | Plan | kurzer Arbeitstitel (Pflicht, 100) |
| `caption` | Plan | fertiger Text zum Kopieren (3000, Zeilenumbrüche bleiben) |
| `hashtags` | Plan | Hashtags mit Leerzeichen getrennt (500) |
| `status` | Plan | `idee`, `entwurf`, `fertig`, `geplant`, `verworfen` |
| `serie` | Plan | Reihe oder Thema, zum Beispiel „Einstieg in die Orgaarbeit“ (60) |
| `text_datei` | Plan | Name einer Datei im Ordner mit mehr Text (120), nur als Hinweis |
| `notiz` | Plan | Hinweise zum Bild, Material, Ablauf (1000, Zeilenumbrüche bleiben) |
| `gepostet_am` | Thetadex | `JJJJ-MM-TT`, leer = noch nicht gepostet |
| `link` | Thetadex | Link zum fertigen Beitrag, nur `https://` (300) |
| `geaendert_in_app` | Thetadex | `TRUE`, wenn Plan-Felder in Thetadex geändert wurden (Hinweis fürs andere Projekt) |
| `erstellt_am`, `geaendert_am`, `geloescht` | Skript | Standardspalten |

Dazu ein Blatt `import` (`zeit, datei, neu, geaendert, unveraendert, fehler`): eine Zeile je Übernahme. So sieht das andere Projekt im Sheet, ob seine Datei angekommen ist.
Höchstens 2000 Beiträge. Zu lange Texte lehnt das Skript für diesen Beitrag ab (Zeile in `import` unter `fehler`), die übrigen kommen trotzdem.

## 4. Übernahme der JSON-Datei (Schritt 20.1)

- Form der Datei (genau beschrieben in der Anleitung für das andere Projekt):
  `{ "format": 1, "erstellt_am": "<Zeitpunkt>", "beitraege": [ { "id", "datum", "uhrzeit", "kanal", "art", "titel", "caption", "hashtags", "status", "serie", "text_datei", "notiz" } ] }`
- Das Skript sucht im Ordner (Skripteigenschaft `AKTIV_ORDNER`, legt `einrichten` an oder fragt die Kennung ab) alle Dateien, deren Name mit `uploadplan-` beginnt und auf `.json` endet (Dateien in `archiv` nicht).
  Es übernimmt sie der Reihe nach, älteste zuerst (nach dem Namen), weil jede Datei nur neue und geänderte Beiträge enthält. Das geschieht bei jedem Laden des Reiters (Aktion `uploadplan`) mit `LockService`, oder von Hand mit der Funktion `uebernehmen` im Editor.
- **Je Beitrag nach `id`:** neu → neue Zeile. Schon da → nur die Plan-Felder (Spalte „Plan“ in 3) werden ersetzt. `gepostet_am` und `link` bleiben immer.
  Fehlt ein Beitrag in der Datei, bleibt seine Zeile (nichts geht verloren). Weg kommt ein Beitrag nur mit `status` `verworfen`; die App zeigt ihn dann nicht.
- Danach verschiebt das Skript jede übernommene Datei in den Unterordner `archiv` (legt es an). Gelöscht wird nichts.
- Alle Texte laufen durch `bereinigeText_` bzw. `bereinigeLang_` (Formel-Schutz; Captions dürfen mit `@` oder `-` beginnen, das Hochkomma nimmt die App beim Anzeigen wieder weg).
- Das Skript liest nur Dateien in diesem einen Ordner, nie anderswo im Drive.

## 5. Aktionen im Skript `aktivismus` (Schritt 20.1)

Nur `APP_PIN` (Rolle `person`), Sperre wie überall, alle Schreibzugriffe mit `LockService`. `PARTNER_PIN` kennt das Skript nicht.

- `ping`, `uploadplan` (übernimmt zuerst eine neue JSON-Datei, liefert dann alle nicht gelöschten Beiträge und die letzte Zeile aus `import`),
  `upload_gepostet` (`id`, `geaendert_am`, `gepostet_am` leer oder Datum, `link`; ändert nur diese beiden Felder),
  `upload_speichern` (Plan-Felder ändern oder einen Beitrag neu anlegen, mit `geaendert_am`; setzt `geaendert_in_app = TRUE`; neue Beiträge bekommen eine `id` mit Vorsilbe `app-`).
- `einrichten` legt die Blätter an und fragt die Ordner-Kennung ab (im Editor als Skripteigenschaft `AKTIV_ORDNER` eintragen; die Kennung steht nie im Repo).

## 6. Reiter in der App (Schritt 20.2)

- Name „Aktivismus“, Adresse `#/aktivismus`, Kennung `aktivismus`, Skript `aktivismus` (erscheint nur mit dessen Adresse).
  Kachel auf der Startseite und am PC in der Seitenleiste, am Handy nicht in der Leiste unten (`nurBreit`).
- Farbe: Vorschlag **Lindgrün `#9DBF4E`** (`--farbe-aktivismus`, Kontrast über 7:1 zur dunklen Schrift), ✊ vor der Überschrift, Symbol Megafon. Wie die anderen neueren Reiter eine Ausnahme von den sieben Farben, nicht im Icon.
- Unterreiter (für die späteren Punkte vorbereitet): zunächst nur **Uploadplan**.
- Liste **„Geplant“** (mit Datum ab heute, nach Datum und Uhrzeit), darunter **„Ohne Termin“** (Ideen und Entwürfe ohne Datum), **„Gepostet“** (neueste oben, eingeklappt) und **„Überfällig“** oben, wenn ein Datum vorbei ist und noch nicht gepostet.
  Filter Kanal (Alle, Instagram, LinkedIn). Je Zeile: Datum und Uhrzeit, Symbol des Kanals (`icons/social/`), Art, Titel, Status als Wort.
- Ein Tipp klappt auf: Caption mit Zeilenumbrüchen, Hashtags, Knopf **„Caption kopieren“** (Caption und Hashtags in die Zwischenablage, im Gerät), Serie, Notiz, Hinweis auf `text_datei`,
  Knopf **„Gepostet“** (Datum heute, änderbar, Link freiwillig) und „Bearbeiten“ (selten, Hinweis: „Das andere Projekt sieht die Änderung im Sheet.“).
- Oben „Stand: Datei vom … übernommen“ aus dem Blatt `import`, mit Fehlern, falls es welche gab.
- Nur mit Netz: Daten nur im Arbeitsspeicher, nichts im Gerät.

## 7. Datenschutz und Sicherheit

- Neue Daten: geplante Beiträge (Texte, Termine) der Person. Sie werden später ohnehin veröffentlicht, sind bis dahin aber privat. Keine Daten über andere Personen außer dem, was in einer Caption steht.
- Neues Sheet „Aktivismus“ und neuer Ordner, beide nur im Drive der Person. Die Person gibt den Ordner bewusst für ihre Claude-Projekte frei (Google-Drive-Anbindung). Mit Menschen wird nichts geteilt.
- Im Repo stehen keine Beiträge, Captions, Ordner-Kennungen oder Links. Script-Adresse nur im Gerät (1.5).
- Neue Adressen nach außen: keine. Die Content-Security-Policy bleibt gleich. „Caption kopieren“ nutzt nur die Zwischenablage des Geräts.
- Das Skript bekommt die Drive-Erlaubnis, liest aber nur den einen Ordner (Skripteigenschaft).

## 8. Schritte

- **20.0** Dieser Plan (1.12.0, Nachbesserung 1.12.1: Datei nur mit neuen und geänderten Beiträgen). Anleitung für das andere Projekt und `00-LIESMICH` liegen im Drive-Ordner (nicht im Repo).
- **20.1** Skript `aktivismus`: Blätter `uploadplan` und `import`, Übernahme der JSON-Datei, Aktionen, `einrichten` (1.12.2).
- **20.2** Reiter in der App (1.12.3).
- **20.3** Abschluss: Prüfung, Plan in `docs/STAND.md` einarbeiten, diese Datei löschen.
- Später (eigene Schritte, wenn die Person sie festlegt): weitere Unterreiter im Reiter Aktivismus.

## 9. Rückfragen (aus 20.0)

1. Spalten des Uploadplans: Die Person fragt das andere Projekt, ob die Spalten in 3 passen. Änderungen kommen vor 20.1 in diesen Plan.
2. Farbe Lindgrün `#9DBF4E`, ✊ und Symbol Megafon: passt das?
3. Nummer 20 statt 19, weil „Bollerwagen“ noch offen ist: passt das?
