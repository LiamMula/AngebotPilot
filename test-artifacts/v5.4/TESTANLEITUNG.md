# AngebotPilot V5.4 Beta auf iPad und Desktop testen

**Nur erfundene Daten verwenden.** Dieser Test läuft lokal im Browser. Er benötigt weder Supabase noch einen KI-Schlüssel. Die Simulation ist gekennzeichnet. Die veröffentlichte V4.2 bleibt getrennt.

## Start am Desktop

1. ZIP entpacken und im Ordner app die Datei AngebotPilot.html im aktuellen Browser öffnen. Bei gesperrtem Dateispeicher die lokale Vorschau unten verwenden.
2. Unter Einstellungen muss „V5.4 Beta · Offline“ stehen. Für einen sauberen Durchlauf einen eigenen Browserprofilbereich ohne vorhandene Projekte verwenden. Keine vorhandenen Daten löschen.
3. Für eine geschützte Vorschau auf demselben Rechner mit installiertem Node 24 ein privates Terminal im entpackten Ordner app öffnen und `node scripts/private-preview.mjs` ausführen. Im Browser http://127.0.0.1:8754/ aufrufen. Benutzer beta und das im Terminal angezeigte zufällige Passwort verwenden. Zum Beenden im Terminal Strg+C drücken. Jeder Start erzeugt ein neues Passwort. Es gilt für die gesamte Laufzeit. Den Rechner nicht unbeaufsichtigt lassen.

## Start auf dem iPad

Die Dateien-App kann HTML nur als Vorschau anzeigen und dabei Skripte oder dauerhaften Speicher blockieren. Für den verlässlichen Test den separat freigegebenen HTTPS-Link in **Safari** öffnen. 127.0.0.1 zeigt auf dem iPad auf das iPad selbst. Der Desktop-Server ist absichtlich nicht im WLAN sichtbar. Ohne freigegebene Adresse ist der geräteübergreifende Online-Test noch offen.

Safari im normalen Modus verwenden. Für den Speichertest dieselbe Adresse und dasselbe Browserprofil beibehalten. Ein Adresswechsel oder das Löschen von Websitedaten kann den lokalen Stand unzugänglich machen. Nur in einem eigenen Profil testen. Abmelden vom vorgeschalteten Zugang löscht den lokalen Datenspeicher nicht.

## Durchlauf mit Sollwerten

| Schritt | Eingabe oder Aktion | Erwartung |
|---|---|---|
| 1 | „Neues Projekt erstellen“ wählen. Projektname Testzimmer, Angebotsnummer AP-54. | Der Übergang beginnt beim angetippten Button. |
| 2 | Betriebsprofil aufklappen. Testbetrieb, Testweg 1, 12345 Teststadt eintragen. Im Kundenbereich Testkunde mit derselben Adresse eintragen. | Felder sind mit Bildschirmtastatur erreichbar. |
| 3 | Betriebliche Preisliste öffnen und eine eigene Leistungsvorlage anlegen. Exakt „Decke streichen“, m², Festpreis 12,00 €. | Es gibt nur einen passenden Tarif. |
| 4 | Weiter, Raum hinzufügen. Salon, Länge 5 m, Breite 4 m, Höhe 2,5 m. | Wand brutto 45 m², Decke 20 m². |
| 5 | Öffnung hinzufügen, Fenster 2 m breit. Zunächst 25 m Höhe eintragen, dann auf 1 m korrigieren. | Negatives Ergebnis sperrt die Übernahme. Nach Korrektur bleiben 43 m². |
| 6 | „Wände übernehmen“ zweimal antippen. Die Decke hier nicht übernehmen. | Nur eine Wandposition entsteht. Die zweite Aktion meldet die bestehende Übernahme. |
| 7 | Als Betreff Renovierung und als Beschreibung nur „20 m² Decke streichen“ eingeben. „Vorschau simulieren · ohne KI“ wählen. | Der Beleg und 12,00 €/Einheit erscheinen. Erst nach Bestätigung wird die Position übernommen. |
| 8 | Vorschläge übernehmen. Erste Position in „Wände streichen“ ändern. Preis zunächst leer lassen und weitergehen. | PDF bleibt gesperrt. |
| 9 | Mit dem Pfeil einen Schritt zurück. Wandpreis 10,00 € eingeben. | Wand 430,00 €, Decke 240,00 €. |
| 10 | Weiter, alle Werte prüfen, Freigabe ankreuzen. | 670,00 € netto, 127,30 € MwSt. bei 19 %, **797,30 € brutto**. |
| 11 | „PDF erstellen / drucken“ wählen. Auf dem iPad in der Druckvorschau die Vorschau öffnen oder mit zwei Fingern vergrößern. Über Teilen in Dateien sichern. | Die gespeicherte Datei erneut öffnen. Zwei Positionen, Anschriften, Beträge und vollständige Fußzeile prüfen. Die Bedienung hängt von der iPadOS-Version ab. |

## Navigation und Gerätetest

- Im Hochformat und Querformat testen. Bei 820 Pixeln und auf dem Desktop steht die Navigation links. Unter 721 Pixeln steht sie unten. Vorlagen und Preisliste dann über Einstellungen aufrufen. In Split View die Breite ändern.
- In Textfeldern ganz unten die Tastatur öffnen und schließen. Prüfen, ob Eingabefeld, Zurück und Weiter erreichbar bleiben. Zahlen mit Komma ausprobieren. Beim Drehen sollen Eingaben und aktueller Schritt erhalten bleiben.
- Vom Editor einmal vom linken Safari-Bildschirmrand nach rechts wischen. Erwartet wird die vorherige Seite. Der Browser-Verlauf speichert die Seite mit dem letzten Schritt. Für einzelne Schritte die Pfeile im Editor benutzen. Mit der Vorwärtsgeste zum Projekt zurückkehren. Einen Wisch auf halbem Weg abbrechen und auf doppelte Übergänge achten.
- Neu laden und das Projekt über Projekte erneut öffnen. Projektname Testzimmer, Kunde, Raum und Positionen müssen erhalten bleiben. Die Druckfreigabe erneut erteilen. Unter Aufmaß das Projekt öffnen. Es soll direkt zum Rechner führen.
- Unter iPad-Einstellungen → Bedienungshilfen → Bewegung „Bewegung reduzieren“ aktivieren. Projekt erneut öffnen. Die große Öffnungsanimation soll entfallen. Anschließend die persönliche Einstellung wiederherstellen.
- Optional dasselbe fiktive Projekt in zwei Tabs öffnen. Im ersten Tab umbenennen, danach im zweiten bearbeiten. Eine Konfliktwarnung soll das Überschreiben verhindern. Den zweiten Tab neu laden. Nicht gespeicherte Änderungen sind nur im jeweiligen Tab vorhanden.

## Separate Online-Version vorbereiten

Die aktuelle Cloud-Umgebung hat keinen eingerichteten HTTP-Vorschaulink. Der lokale Testserver bindet nur an die Loopback-Adresse. **Keinen offenen Port ins Internet oder WLAN weiterleiten.**

1. Vor Hosting eine separate Freigabe einholen. Eigene Testdomain und getrenntes Hostingziel ohne automatische Git-Veröffentlichung wählen. Keine Verbindung zum produktiven Sites-Projekt. Auch ein anderer Pfad auf der Live-Domain wäre wegen des gemeinsamen Browser-Speichers ungeeignet.
2. Entweder nur app/AngebotPilot.html als index.html hinter einem HTTPS-Zugangsschutz bereitstellen oder einen authentifizierenden HTTPS-Proxy auf demselben Host vor den lokalen Vorschauprozess schalten. Keine weiteren Dateien, Verzeichnislisten oder Quelltexte bereitstellen. Bei einem Proxy sicherstellen, dass dessen Anmeldung nicht mit der lokalen Basic-Anmeldung kollidiert.
3. Vor dem Hochladen den Zugriff auf namentlich zugelassene Tester beschränken, bei Möglichkeit MFA aktivieren, öffentliche Ursprungsadressen sperren, Caching deaktivieren. Nur eine Testkopie verwenden. Den Zugriff ohne Anmeldung und mit nicht zugelassenem Konto separat prüfen. Der HTML-Inhalt darf dabei nicht abrufbar sein.
4. Mit zugelassenem Testkonto am iPad und Desktop prüfen. Die Offline-Beta synchronisiert nicht zwischen Geräten. Für Tests am echten Backend gilt zusätzlich BETA_V5.4.md.
5. Nach dem Test Testzugänge entziehen und Testhosting entfernen. Nur Websitedaten der separaten Testdomain löschen, falls die Testprojekte nicht mehr benötigt werden.

## Rückmeldung

Gerät, Betriebssystem, Browser, Orientierung, Schritt, Eingabe, Sollwert und tatsächliches Verhalten notieren. Nur Screenshots fiktiver Inhalte ohne Zugangsdaten weitergeben. Bei Datenverlust, unberechtigtem Zugriff oder abweichenden Summen den Test stoppen und den aktuellen Stand nicht überschreiben.

## Technische Wiederholung

Im Quellordner app mit Node 24, Bun, Chromium und Playwright-WebKit. Für die fertige HTML-Datei sind keine Paketinstallationen nötig. Diese Befehle gelten für Entwickler, die den Build und die automatisierten Tests wiederholen möchten.

```sh
bun install --frozen-lockfile
npm run build:offline
npm test
node_modules/.bin/tsc --noEmit
node --test scripts/preview.test.mjs
node scripts/access.mjs
node scripts/practice.cjs
node scripts/practice.cjs --webkit
node scripts/storage.cjs
node scripts/storage.cjs --webkit
```

CHROMIUM und WEBKIT können auf lokale Browserprogramme verweisen. Die Skripte für den Praxis- und Speichertest verwenden isolierte Browserkontexte mit lokal beantworteten Anfragen. Der Zugangstest ruft den geschützten Server kurz über Loopback auf. Chromium erzeugt PDFs, WebKit prüft den Druckaufruf. Die Verlaufsprüfung nutzt Browser-Zurück und -Vorwärts. Sie kann die physische Safari-Randgeste nicht bestätigen.
