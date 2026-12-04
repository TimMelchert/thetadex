# Plan Etappe 20 „Aktivismus“ (1.12.x)

Stand: 30.11.2026, Schritt 20.0 (1.12.3: eine Zeile je Kanal, Anleitung als Google Doc, Farbe bestätigt). Grundlage: Wünsche und Antworten der Person (29. und 30.11.2026). Am Ende der Etappe wird dieser Plan in `docs/STAND.md` eingearbeitet und gelöscht.
Die Nummer 19 bleibt frei für die Etappe „Bollerwagen“, die noch offen ist (Hinweis der Person, 29.11.2026).

## 1. Ziel

Ein neuer Reiter **„Aktivismus“** für die politische und aktivistische Arbeit der Person in Social Media (Instagram und LinkedIn).
Die Captions für Instagram und LinkedIn sind immer verschieden. Darum steht **jeder Kanal in einer eigenen Zeile** (Antwort der Person, 30.11.2026).
Schritt 1 ist der **Uploadplan**: Welche Beiträge sind geplant, wann, auf welchem Kanal, mit welcher Caption, und was ist schon gepostet.
Weitere Punkte im Reiter kommen später (die Person legt sie noch fest).

- Plan und Texte entstehen **in einem anderen Claude-Projekt** der Person, nicht in Thetadex.
- Thetadex **liest im Normalfall nur**: Stand und geplante Beiträge. Bearbeiten ist erlaubt, aber die Ausnahme.
- In Thetadex markiert die Person einen Beitrag als **„gepostet“** (mit Datum und, wenn sie will, Link zum Beitrag).
- Nur die Person. Kein Partner-Zugang, kein Teilen (Antwort der Person, 29.11.2026).

## 2. Wie die Daten fließen

```
Anderes Projekt ──Google-Sheets-Anbindung──▶ Sheet „Aktivismus“, Blatt „uploadplan“ ◀──Skript „aktivismus“── Thetadex
```

- **Ein gemeinsames Sheet „Aktivismus“** im Ordner „TM Aktivismus“ (der Ordner gehört dem Aktivismus-Google-Konto der Person und ist mit ihrem Hauptkonto geteilt; das Sheet gehört dem Hauptkonto). Am 30.11.2026 mit Kopfzeile und Blatt `uploadplan` angelegt. Das andere Projekt liest und schreibt es direkt über die **Google-Sheets-Anbindung** von Claude
  (Entscheidung der Person, 30.11.2026; vorher geplant: JSON-Dateien über die Drive-Anbindung, die keine Zellen ändern kann).
- Thetadex liest und schreibt es über das Skript `aktivismus`, das an dieses Sheet gebunden ist (wie bei allen anderen Reitern).
- **Jede Seite schreibt nur in ihre eigenen Spalten** (siehe 3). So überschreibt keine Seite die andere. Ausnahme: Ändert die Person in Thetadex ausnahmsweise Plan-Felder, schreibt das Skript sie und setzt `geaendert_von` auf `thetadex`.
- **Regeln und Texte** (Ton, Hashtag-Regeln, längere Texte, Hintergrund) liegen als eigene Google Docs im Ordner, damit alle Projekte sie lesen können. Thetadex liest sie nicht.
- Alle Docs im Ordner sind **lebende Dokumente**: Sie werden fortgeschrieben, nicht als neue Fassung mit Datum angelegt (Vorschlag des anderen Projekts, 30.11.2026). Die Anleitung für das andere Projekt ist seit 1.12.3 ebenfalls ein Google Doc.
- **Navigationsdatei `00-LIESMICH`** im Ordner (Antwort auf die Frage der Person: ja): welche Datei wofür ist, wer was schreibt.

## 3. Sheet „Aktivismus“, Blatt `uploadplan`

Eigenes Sheet mit eigenem Skript (Antwort der Person, 29.11.2026; Grund wie STAND.md 2.2: getrennt nach „Wer darf das sehen?“). Kopfzeile in Zeile 1, eine Zeile je Beitrag.

| Spalte | Wer schreibt | Inhalt (Grenze) |
| --- | --- | --- |
| A `id` | Plan | feste Kennung (Buchstaben, Ziffern, `-`, `_`, 3 bis 40); Vorsilbe `app-` = in Thetadex angelegt |
| B `datum` | Plan | `JJJJ-MM-TT`, leer = noch ohne Termin |
| C `uhrzeit` | Plan | `HH:MM` oder leer |
| D `kanal` | Plan | `instagram` oder `linkedin` (eine Zeile je Kanal; das alte `instagram,linkedin` liest das Skript noch, die App zeigt dann einen Hinweis) |
| E `art` | Plan | `post`, `karussell`, `reel`, `story`, `artikel`, `sonstiges` |
| F `titel` | Plan | Arbeitstitel (Pflicht, 100) |
| G `caption` | Plan | fertiger Text zum Kopieren (3000, Zeilenumbrüche bleiben) |
| H `hashtags` | Plan | mit Leerzeichen getrennt (500); bei LinkedIn höchstens 5 oder leer (der Person dort nicht wichtig) |
| I `status` | Plan | `idee`, `entwurf`, `fertig`, `geplant`, `verworfen` |
| J `serie` | Plan | Reihe oder Thema (60) |
| K `text_datei` | Plan | Name einer Datei im Ordner mit mehr Text (120), nur als Hinweis |
| L `notiz` | Plan | Hinweise zu Bild, Material, Ablauf (1000, Zeilenumbrüche bleiben) |
| M `gepostet_am` | Thetadex | `JJJJ-MM-TT`, leer = noch nicht gepostet |
| N `link` | Thetadex | Link zum fertigen Beitrag, nur `https://` (300) |
| O `geaendert_von` | beide | `plan` oder `thetadex`: wer die Plan-Felder zuletzt geändert hat |

- Löschen: keine Zeilen löschen, sondern `status` = `verworfen` (die App zeigt sie dann nicht). Höchstens 2000 Zeilen.
- Das Sheet wandelt Eingaben wie die Sheets-Oberfläche um (Datum wird Datumswert, `=` wird Formel). Die Spalten B, C und M sind darum als Text formatiert; das Skript liest Daten und Zeiten trotzdem wie bei Uni zurück (`JJJJ-MM-TT`, `HH:MM`).
  Texte, die mit `=`, `+`, `-` oder `@` beginnen, schreibt das andere Projekt mit einem Hochkomma davor (`'`). Das Skript zeigt sie ohne Hochkomma.
- Fehlerhafte Zeilen (Pflichtfeld leer, falscher Wert, zu lang) lässt die App nicht still weg, sondern zeigt sie unter „Fehler im Plan“ mit Grund.

## 4. Skript `aktivismus` (Schritt 20.1)

An das Sheet gebunden (Erweiterungen → Apps Script), Datei `apps-script/aktivismus/Code.gs`.

- Nur `APP_PIN` (Rolle `person`), Sperre wie überall, alle Schreibzugriffe mit `LockService`. `PARTNER_PIN` kennt das Skript nicht.
- Aktionen: `ping`; `uploadplan` (alle Zeilen außer `verworfen`, mit Fehlern je Zeile);
  `upload_gepostet` (`id`, `gepostet_am` leer = wieder offen, `link`; schreibt nur M und N);
  `upload_speichern` (Plan-Felder einer Zeile ändern oder eine neue Zeile mit `id` `app-…` anlegen; setzt O = `thetadex`; schützt Texte mit `bereinigeText_`/`bereinigeLang_`).
- Gegen Überschreiben: `uploadplan` liefert je Beitrag einen Fingerabdruck `stand` der Spalten A bis L. `upload_speichern` schickt ihn mit. Sind die Plan-Felder im Sheet inzwischen anders (das andere Projekt hat geändert), speichert das Skript nicht und meldet „Inzwischen geändert“.
- `upload_gepostet` lehnt ein Datum in der Zukunft ab (wie Fund 1 der Prüfung zu Etappe 14). `uploadplan` liefert auch `heute` (Zeitzone des Skripts), damit „Überfällig“ in der App richtig rechnet.
- `einrichten` legt das Blatt `uploadplan` mit Kopfzeile an, falls es fehlt (vorhandene Spalten bleiben, fehlende kommen ans Ende).
- Kein Drive-Zugriff nötig (das Skript liest nur sein Sheet).

## 5. Reiter in der App (Schritt 20.2)

- Name „Aktivismus“, Adresse `#/aktivismus`, Kennung `aktivismus`, Skript `aktivismus` (erscheint nur mit dessen Adresse).
  Kachel auf der Startseite und am PC in der Seitenleiste, am Handy nicht in der Leiste unten (`nurBreit`).
  Ab 1.12.8 auf der Startseite ein **eigener Bereich** unter den anderen Kacheln: Überschrift „✊ Aktivismus“, darunter eine Kachel je Unterreiter, zurzeit „Uploadplan“ (Wunsch der Person, 4.12.2026).
- Farbe: **Lindgrün `#9DBF4E`** (bestätigt 30.11.2026) (`--farbe-aktivismus`, Kontrast 8,2:1 zur dunklen Schrift), ✊ vor der Überschrift, Symbol Megafon. Wie die anderen neueren Reiter eine Ausnahme von den sieben Farben, nicht im Icon.
- Unterreiter (für die späteren Punkte vorbereitet): zunächst nur **Uploadplan**.
- Ab 1.12.6 ein **Board** (Wunsch der Person, 3.12.2026, statt der Listen aus 1.12.5): Spalten **Idee, Entwurf, Fertig, Geplant** (nach `status`) und **Gepostet** (nach `gepostet_am`, neueste oben, zuerst nur 10).
  Offene Karten nach Datum und Uhrzeit, ohne Termin zuletzt. Überfällige Karten (Datum vorbei, nicht gepostet) mit rotem Rand.
  Am PC alle Spalten nebeneinander (Seite ab 1024 px breiter), am Handy eine Spalte mit Knöpfen darüber; Wischen zur Seite wechselt die Spalte. Kein Ziehen mit dem Finger (unzuverlässig, nicht barrierefrei).
  Ab 1.12.7 **eine Reihe je Kanal** (Wunsch der Person, 4.12.2026): oben Instagram, darunter LinkedIn, jede mit allen fünf Spalten; am Handy zeigen beide Reihen die gewählte Spalte. Eine alte Zeile für beide Kanäle steht in beiden Reihen.
  Filter Kanal (Alle, Instagram, LinkedIn; blendet die andere Reihe aus). Je Karte Kanal-Symbol (`icons/social/`), Art, Titel, Termin.
- Ein Tipp öffnet den Beitrag im Fenster: **„← Zurück“ / „Weiter →“** (einen Status früher oder später; nach „Geplant“ kommt das Fenster „Gepostet“, bei Gepostet heißt Zurück „Wieder offen“) und die Auswahl **Status** (auch „Verworfen“, mit Rückfrage).
  Der Status wird über `upload_speichern` mit allen Plan-Feldern und `stand` geschrieben (Schutz gegen Überschreiben). Den Status pflegt meist das andere Projekt; in der App ändern geht trotzdem (Antwort der Person, 3.12.2026).
  Dazu Caption mit Zeilenumbrüchen, Hashtags, Knopf **„Caption kopieren“** (Caption, Leerzeile, Hashtags), Serie, Notiz, Name der Textdatei, Knopf **„Gepostet“** (Datum heute, änderbar, Link freiwillig) und „Bearbeiten“ (selten).
- Unten **„Fehler im Plan“** (Zeilen, die das Skript nicht lesen kann, mit Grund).
- Nur mit Netz: Daten nur im Arbeitsspeicher, nichts im Gerät.

## 6. Datenschutz und Sicherheit

- Neue Daten: geplante Beiträge der Person (werden später ohnehin veröffentlicht, bis dahin privat). Über andere Personen nur, was in einer Caption steht.
- Das Sheet liegt im Drive der Person (Ordner zwischen ihren beiden eigenen Google-Konten geteilt) und wird mit keinem anderen Menschen geteilt. Die Person gibt es bewusst ihren Claude-Projekten frei (Google-Sheets- und Google-Drive-Anbindung).
  Diese Anbindungen sehen alle Sheets der Person, nicht nur dieses; das ist eine Entscheidung der Person (30.11.2026), keine Freigabe durch Thetadex.
- Im Repo stehen keine Beiträge, Captions, Sheet- oder Ordner-Links. Script-Adresse nur im Gerät (1.5).
- Keine neuen Adressen nach außen, die Content-Security-Policy bleibt gleich. „Caption kopieren“ nutzt nur die Zwischenablage des Geräts.

## 7. Schritte

- **20.0** Dieser Plan (1.12.0; Nachbesserungen 1.12.1 bis 1.12.3). Anleitung für das andere Projekt und `00-LIESMICH` liegen im Drive-Ordner (nicht im Repo).
- **20.1** Skript `aktivismus` (1.12.4), im Repo seit 30.11.2026.
- **20.2** Reiter in der App (1.12.5; Board 1.12.6; Reihen je Kanal 1.12.7; Bereich auf der Startseite 1.12.8).
- **20.3** Abschluss: Prüfung, Plan in `docs/STAND.md` einarbeiten, diese Datei löschen.
- Später (eigene Schritte, wenn die Person sie festlegt): weitere Unterreiter im Reiter Aktivismus.

## 8. Rückfragen (aus 20.0, geklärt)

1. Spalten: Das andere Projekt hat am 30.11.2026 zwölf Zeilen ohne Änderung der Spalten geschrieben. Die Spalten bleiben. Neu: eine Zeile je Kanal.
2. Farbe Lindgrün `#9DBF4E`, ✊ und Symbol Megafon: bestätigt (30.11.2026).
