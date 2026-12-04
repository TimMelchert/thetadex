# Plan Etappe 21 „Traumtagebuch“ (1.13.x)

Stand: 4.12.2026, nach den Antworten der Person (4.12.2026, 11:20).
Ins Repo gekommen mit Schritt 21.1. Am Ende der Etappe wird er in `docs/STAND.md` eingearbeitet und gelöscht.
Nummer 19 bleibt für den Bollerwagen frei, darum 21 und Version 1.13.x.

## 1. Ziel

Ein neuer Reiter **„Traumtagebuch“**: Träume nach dem Aufwachen aufschreiben und später wiederfinden.

- **Kachel** auf der Startseite wie alle anderen, sie öffnet den Reiter. Steht ganz hinten, nach Packlisten (Wunsch der Person). Am PC zusätzlich in der Seitenleiste, am Handy nicht in der Leiste unten (`nurBreit`).
- Ein Eintrag hat genau zwei Felder (Wunsch der Person):
  - **Datum** (Pflicht, Vorgabe heute, nicht in der Zukunft).
  - **Text** (Pflicht, Freitext, bis 10.000 Zeichen, Zeilenumbrüche bleiben).
- **Schlafdauer aus Tracking** (Wunsch der Person): Gibt es im Tracking an diesem Datum einen Wert für die Schlafdauer, zeigt der Traum ihn an („Schlaf: 7,5 h“). Er wird **nicht** ins Traumtagebuch kopiert, sondern beim Anzeigen aus Tracking geholt. Ohne Tracking-Adresse oder ohne Wert steht einfach nichts da.
- Mehrere Träume in einer Nacht = mehrere Einträge mit demselben Datum.
- Nur die Person sieht die Träume. Kein Teilen, kein Partner-Zugang, keine zusätzliche Passwort-Abfrage (Antworten der Person).

## 2. Aufbau in der App (Schritt 21.2)

- Name „Traumtagebuch“, Adresse `#/traumtagebuch`, Kennung `traumtagebuch`, Skript `leben` (erscheint nur mit dessen Adresse, wie Besitz, Herbarium, Packlisten).
- Kachel in `START` (`js/config.js`) ganz am Ende.
- **Farbe dunkles Lila** (Wunsch der Person), `--farbe-traumtagebuch`:
  hell `#5B3A7E` mit heller Schrift darauf (Kontrast 8:1), dunkel `#9A7BC2` mit dunkler Schrift darauf (4,9:1; zur Kachel in Graphit 4,2:1).
  Weil alle anderen Bereichsfarben dunkle Schrift tragen, bekommt das Traumtagebuch eine eigene Schriftfarbe auf der Farbe (`--traum-schrift`).
- **Symbol: Traumfänger** (Entwurf D aus `traumtagebuch/symbol-entwuerfe.png` in den Projektdateien, Wahl der Person, 4.12.2026), `icons/reiter/traumtagebuch.svg`, auch vor der Überschrift.
- **Oben:** großer Knopf „+ Neuer Traum“ (Formular mit Datum heute, Cursor gleich im Textfeld).
- **Darunter:** Suche im Text und die Liste, neueste Nacht zuerst, gruppiert nach Monat. Je Eintrag Datum, Schlafdauer (falls da) und die ersten Zeilen des Texts. Ein Tipp klappt den ganzen Text auf, darin „Bearbeiten“. Noch ein Tipp klappt zu (wie Rezepte und Projekte).
- Formular: Datum, Text, Löschen (mit Rückfrage, weich).
- **Welches Tracking-Feld die Schlafdauer ist,** steht nicht im Repo (Tracking-Felder sind privat, Regel 1.5). Beim ersten Mal fragt der Reiter einmal: „Welches Feld aus Tracking ist die Schlafdauer?“ (Auswahl aus den Zahlenfeldern von Tracking, oder „keins“). Die Wahl liegt nur im Gerät (`thetadex_traum_schlaffeld`), je Gerät einmal, änderbar über einen kleinen Knopf im Reiter.
- Die Schlafwerte holt die App mit der vorhandenen Tracking-Aktion `tabelle` (je Jahr, nur für die Jahre, in denen Träume stehen), nur im Arbeitsspeicher. **Das Tracking-Skript bleibt unverändert.**
- Nur mit Netz (Regel 1.5). Träume nur im Arbeitsspeicher, **nichts im Gerät** (sehr private Daten, wie Tracking). Schlägt das Speichern fehl, bleibt der Text im Formular stehen und eine Meldung erscheint.

## 3. Sheet „Leben“, Blatt `traeume` (Schritt 21.1)

Spalten: `id, datum, text, erstellt_am, geaendert_am, geloescht`. `einrichten` legt das Blatt an. Löschen ist weich.

- `datum` als Text `JJJJ-MM-TT`. Höchstens 5000 Träume.
- Langer Text über `bereinigeLang_` (Zeilenumbrüche bleiben, Formel-Schutz). Zu langer Text wird abgelehnt, nicht gekürzt.
- Aktionen (nur `APP_PIN`, Schreiben mit `LockService`): `traeume` (lesen), `traum_speichern` (ohne `id` neu, sonst mit `geaendert_am` als Schutz vor Überschreiben), `traum_loeschen` (weich).
- Warum Sheet „Leben“ statt eigenem Sheet: „Leben“ sieht schon heute nur die Person und wird mit niemandem geteilt. Ein eigenes Sheet bräuchte ein eigenes Skript und eine neue Adresse, ohne mehr Schutz.
- Den einen alten Traum trägt die Person selbst ein.

## 4. Regel „Kein Blau“ fällt weg (Schritt 21.1, Wunsch der Person, 4.12.2026)

In `docs/STAND.md` 4 „Erscheinungsbild“ wird „Kein Blau.“ gestrichen; Blau ist als Bereichsfarbe künftig erlaubt. Die Ausnahme für die Social-Media-Symbole wird damit überflüssig und fällt mit weg. An bestehenden Farben ändert sich nichts.

## 5. Datenschutz und Sicherheit

- Neue Daten: Trauminhalte, **sehr privat**. Nur Person, nur `APP_PIN`, nichts im Gerät, kein Teilen, keine neuen Adressen nach außen.
- Im Gerät neu nur der Name des gewählten Tracking-Felds (`thetadex_traum_schlaffeld`), keine Werte. Abmelden löscht ihn.
- Schlafwerte werden nicht doppelt gespeichert, sondern nur aus Tracking gelesen (dieselben Rechte wie der Reiter Tracking).
- Keine Trauminhalte oder Feldnamen im Repo, in Beispielen oder Pull-Request-Texten.
- Folge, ehrlich: Wer das entsperrte Handy mit eingeloggter App hat, kann die Träume lesen (wie Tracking). Die Person will keine eigene Sperre.

## 6. Schritte

- **21.1** Skript `leben`: Blatt `traeume`, Aktionen, `einrichten`; Plan ins Repo; Regel „Kein Blau“ streichen (1.13.0). „Von Hand zu erledigen“: `leben` einfügen, `einrichten` ausführen, neue Version bereitstellen.
- **21.2** Reiter in der App: Kachel, Liste, Formular, Suche, Schlafdauer aus Tracking, Farbe, Symbol (1.13.1).
- **21.3** Abschluss: Prüfung Datenschutz und Sicherheit (Bericht `pruefung/etappe-21-traumtagebuch-bericht.md` in den Projektdateien), Plan in `docs/STAND.md` einarbeiten.

## 7. Abhängigkeit

21.1 baut auf Schritt 20.4 (Pull Request #151, 1.12.10) auf, damit `VERSION` in `js/config.js` und `sw.js` nicht kollidiert. Erst #151 mergen, dann 21.1.

## 8. Antworten der Person zu 21.2 (4.12.2026)

1. Symbol: D (Traumfänger).
2. Die Schlafdauer steht im Tracking-Sheet als Zahl (zum Beispiel 7,5). Die App zeigt „Schlaf: 7,5 h“.
3. Die Person trägt abends den ganzen Tag ein, also auch, wie lange sie letzte Nacht geschlafen hat. Darum zeigt der Traum vom 4.12. den Tracking-Wert vom 4.12.
4. Tracking und Traumtagebuch werden nicht in einem Sheet zusammengelegt: Die App verbindet sie nur beim Anzeigen, nichts zieht um.
