# AngebotPilot V3.1 für Malerbetriebe

## Gestaltung und Bedienung in V3.1

Eigene generierte Handwerkerfotografie mit direktem Blickkontakt. Zwei responsive WebP-Dateien (rund 25 und 58 KB), lokal ausgeliefert und in der portablen HTML-Datei eingebettet. Asymmetrischer Bildbereich, typografisch abgesetzte Überschrift, reduzierte Rahmen und neu gefasste Schnellzugriffe. Kurze Ansichts- und Schrittwechsel, Menüübergänge und animierte Bestätigungsdialoge berücksichtigen „Bewegung reduzieren“. Aufklappanimationen sind abhängig von der CSS-Unterstützung des Browsers. Systemdialoge für Mikrofon, Dateien und Druck folgen der jeweiligen Plattform. Speicherung und Kalkulation verwenden das V3-Modell.


Die Übersicht öffnet Projekte, Aufmaß, Vorlagen, Preisliste und Einstellungen. Unter Einstellungen lassen sich die drei Farbpaletten umschalten. Über „Neues Projekt“ beginnt der vierstufige Angebotsablauf. Ältere Projekte im selben Browser-Ursprung behalten ihre IDs, Werte und Status. Die private Vorschau hat ihren eigenen Browserspeicher.

## Start in einer Minute

ZIP vollständig entpacken und **AngebotPilot.html** in einem aktuellen Browser öffnen. Die HTML-Datei enthält die Anwendung einschließlich Schriften-Fallback, Symbolen und React-Laufzeit. Für diese Version werden weder Installation noch Anmeldung benötigt. Auf einem Smartphone, dessen Dateivorschau kein JavaScript ausführt, die Datei über einen statischen Webserver im Browser öffnen. Auf einem Entwicklungsrechner genügt im entpackten Ordner `python3 -m http.server 8080 --bind 127.0.0.1` und der Aufruf von `http://localhost:8080/AngebotPilot.html`.

## Ein Angebot anlegen

1. **Betrieb & Kunde.** Betriebsdaten und optional ein Logo hinterlegen und „Als Betriebsprofil für neue Angebote speichern“ wählen. In der betrieblichen Preisliste eigene Leistungen anlegen. „Meine Projekte“ öffnet die Projektübersicht. Status, Kopie und Löschung stehen im ersten Projektschritt bereit. Der Beispielauftrag legt einen eigenen Entwurf an.
2. **Auftrag.** Beschreibung eingeben oder nach Einwilligung diktieren. Für jeden Raum Maße oder direkte Messwerte eintragen, Öffnungen und Teilflächen ergänzen. Wände und Decke einzeln übernehmen. „Weiter“ führt direkt zu den Positionen, auch ohne Textanalyse. Die lokale Textprüfung ist optional.
3. **Positionen.** Für eine übernommene Fläche eine passende Betriebsleistung wählen oder den konkreten Leistungsumfang, die Einheit und den EP selbst eintragen. Platzhalter wie „Wandflächen bearbeiten“ müssen konkretisiert werden. Positionsnotizen helfen bei Rückfragen. Abgestimmte Details in den angebotenen Leistungstext übernehmen. Vorschläge werden erst durch bewusste Auswahl berechnet.
4. **Prüfen & PDF.** Baustellenadresse, Ausführungszeitraum, Zahlungsbedingungen, Voraussetzungen und Ausschlüsse hinterlegen. Bei leerer Baustellenadresse erscheint die Rechnungsadresse. Steuerbehandlung prüfen, bei abweichendem Satz eine Begründung angeben. Nach fachlicher Freigabe den Druckdialog öffnen und als PDF speichern. Browser-Kopf- und Fußzeilen für den Ausdruck ausschalten.

## Kalkulation und Speicherung

- Die geometrische Wandfläche beträgt bei rechteckigen Räumen 2 × (Länge + Breite) × Höhe. Netto werden zusätzliche Wandflächen addiert und Öffnungen/Abzüge subtrahiert. Direktwerte ersetzen die zugehörige Rechteckberechnung. Es gibt keine automatische vertragliche Übermessung. Eine abweichende Abrechnungsmenge lässt sich in der Position eingeben. Ein erneuter Aufmaßtransfer fragt vor dem Ersetzen nach.
- Vorlagen unterstützen einen festen Netto-EP mit optional enthaltenem Materialanteil oder die Kalkulation aus Verbrauch × Materialpreis und Minuten × Stundenverrechnungssatz / 60. Material- und Lohnbetrag werden je Leistungseinheit auf Cent gerundet, der einmalige Zuschlag auf deren Summe. Ein kalkulierter Stundensatz kann Gemeinkosten bereits enthalten. Die Kalkulationsbasis wird bei der Übernahme in die Position kopiert.
- Die ursprünglichen Musterpreise sind rein fiktiv. Für Positionssummen wird der EP zunächst auf Cent gerundet, anschließend die Menge (bis drei Nachkommastellen) multipliziert. Die Umsatzsteuer wird einmal aus der Nettosumme berechnet.
- Betriebsprofil und Preisbuch sind im lokalen Speicher unabhängig von den Angebotssnapshots abgelegt. Das Profil wird für neue Angebote übernommen. Entwürfe speichern automatisch. Ein alter Lovable-Einzelentwurf unter demselben Browser-Ursprung wird beim ersten Start des neuen Bestands übernommen. Die alte separate HTML-Arbeitskopie hat ein anderes Datenformat.
- Browser, Profil und Adresse des App-Aufrufs bestimmen den Speicherort. Ein ZIP-Download enthält die Software, keine gespeicherten Kundenangebote. Beim Löschen der Browserdaten gehen Entwürfe verloren. Fotos bleiben bis zum Angebotswechsel oder Neuladen im Arbeitsspeicher. Ein aktueller Entwurf kann mit Logo und Fotos gedruckt werden.

## Projekt und Entwicklung

Ausgangsbasis ist der originale Lovable-Quellstand `4ab84a00123268b1c2253370326777d1a9063692` des Projekts AngebotPilot Maler. Die HTML-Arbeitskopie aus dem Eingangspaket wurde zum Vergleich gelesen. Weiterentwickelt wurden die vorhandenen React-/TypeScript-Komponenten, die Cent-Kalkulation, die Druckansicht und die bestehende vierstufige Navigation. Die portable Ausgabe verwendet dieselben fachlichen Komponenten ohne Serverroute. Das Favicon wurde als lokales SVG mit dem Dokument-Signet umgesetzt.

- `src/components/quote/QuoteApp.tsx` enthält den bestehenden Eingabeablauf und die lokale Entwurfsverwaltung.
- `src/components/quote/Workshop.tsx` enthält Aufmaß, Vorlagen, Archiv und Rückfragen. `src/lib/workshop.ts` enthält die zugehörigen Rechenfunktionen.
- `src/lib/quote.ts` enthält Positionsmodell, Validierung, Summen, fiktive Daten und die lokale Textprüfung.
- `src/components/quote/PrintQuote.tsx` rendert das Druckdokument erst nach Freigabe.
- `src/lib/quote.functions.ts` und `quote-ai.server.ts` enthalten die serverseitige Textanbindung. Nur den geheimen Schlüssel im Serverbetrieb konfigurieren. Die App fragt vor jeder Übertragung des fiktiven Beschreibungstextes nach. Ohne Schlüssel oder in der portablen Datei ist die KI-Schaltfläche ausgeblendet. Fehler vom Gateway werden angezeigt.
- Entwicklung mit aktuellem Node und Bun: `bun install --frozen-lockfile`, dann `bun run dev`. Testlauf: `bun run test`. Server-Build: `bun run build`. Portable Datei aus den installierten Projektabhängigkeiten neu erzeugen: `bun run build:offline`.

## Stand für den Betriebstest

Die Lieferung ist ein lokal testbarer Angebotsassistent für fiktive Aufträge. Es gibt keine Benutzerkonten, Gerätesynchronisation, externe Datensicherung oder Zahlungsabwicklung. Für den Einsatz mit Echtdaten sind insbesondere Zugriffsrechte, Löschung und Sicherung, Datenschutz und die betriebsspezifischen Angebotsbedingungen zu prüfen. Es wurde kein Hosting geändert.

Die Fotoaufnahme dient der Dokumentation und dem Ausdruck. Eine spätere Fotoanalyse benötigt eine eigene, standardmäßig deaktivierte Serverfunktion, zweckbezogene Einwilligung vor dem Upload sowie geprüfte Speicherung und Löschung. Eine solche Analyse darf keine scheinbar gemessenen Flächen ableiten. Es werden derzeit keine Fotos zu einem KI-Dienst übertragen.
