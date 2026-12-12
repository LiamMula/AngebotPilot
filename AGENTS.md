# AngebotPilot

## Ausgangsstand und Auftrag

AngebotPilot ist eine deutschsprachige Angebotsanwendung für Malerbetriebe. Die veröffentlichte V4.2 basiert auf Commit `843ef9436781c29e28283bcd79918fe6279ed44d`. Der isolierte V5.0-Prototyp kam mit Commit `0ab68fb9fd07e86176d2d77ad3d58761965caf5e` hinzu. Der Import ergänzt die Dokumentation und erhält beide Stände samt Git-Historie.

Die bestehende Website ist unter https://angebotpilot-werkstatt-v3.aheadmeadow4.chatgpt.site erreichbar. Das private Codex-Repository ist ein separater Entwicklungsstand. Eine Veröffentlichung auf der bestehenden Site braucht einen eigenen Auftrag. Für Website-Updates liefere den direkt aufrufbaren Link und eine passende Datei zum Download. Kennzeichne den Versionsstand und Funktionsumfang jeder Fassung.

## Produkt und Design

- Entwickle die vorhandene React-Anwendung weiter. Respektiere die vorhandene Ordnerstruktur und die Regeln in `app/AGENTS.md` für Lovable, generierte Dateien und den Rechenkern.
- Erhalte Farben, Designvarianten, Typografie, Wortmarke und das eingebettete Malermotiv. Die Startseite verwendet eine breite Arbeitsfläche mit asymmetrischem Hero, freigestelltem Foto, Projektkarten, Schnellzugriff und kurzem Ablauf. Oben auf der Startseite hat der Hero den primären Projekt-Button.
- Desktop und Tablet nutzen die linke Seitenleiste. Auf dem Smartphone liegt die Hauptnavigation am unteren Rand mit Startseite, Projekten, Aufmaß und Einstellungen. Vorlagen und Preisliste bleiben mobil über die betrieblichen Werkzeuge erreichbar. Sicheren Bildschirmrand, Tastaturposition und Platz für die Schrittleiste berücksichtigen.
- Der Editor hat vier Schritte. Betrieb und Kunde, Auftrag, Positionen, Prüfen und PDF. Der sichtbare Zurück-Pfeil nennt das Ziel. Der Browser-Verlauf übernimmt Zurück und Vorwärts einschließlich nativer Gesten unterstützter Browser. Direkte Links brauchen einen sinnvollen Rücksprung. Aus dem Aufmaß-Projektverzeichnis führt die Projektauswahl direkt zum Rechner.
- Behalte den Übergang von der ausgelösten Schaltfläche in den Projekteditor und die dezenten Seitenanimationen. Respektiere die Systemeinstellung für reduzierte Bewegung. Prüfe Desktop, Tablet, Smartphone und für mobilkritische Änderungen möglichst Safari auf echten Geräten.

## Bestehende Funktionen und Daten

- Projekte anlegen, bearbeiten, kopieren, verwalten und erneut öffnen. Status, Kundendaten, Baustelle, Firmenprofil, Logo und Angebotsbedingungen im bestehenden Modell erhalten. Projektvorschläge für Namen laufen lokal. Manuell geänderte Namen bleiben bei Folgeänderungen geschützt.
- Auftragsbeschreibung, browserabhängige Spracheingabe, Sitzungsfotos, Raumaufmaß für Wände und Decken mit Fenster- und Türabzügen, Vorlagen, individuelle Preisliste und Bearbeitung von Positionen.
- Betriebliche Material- und Lohnkalkulation mit deterministischer Netto-, Steuer- und Bruttoberechnung. Rechenkern in `app/src/lib/quote.ts` und `app/src/lib/workshop.ts` verwenden. Mengen und Preise bleiben bei fehlenden Angaben offen. Die Druckansicht wird nach Validierung und ausdrücklicher Freigabe über den Browserdialog ausgegeben.
- Die Live-Anwendung speichert Projekte browserlokal. Speicherformat, Schlüssel und Import älterer Bestände beibehalten, bis eine getestete, ausdrücklich freigegebene Migration vorliegt. Fotos im Auftrag gehören zur Sitzung. Cloud-Synchronisation, Nutzerkonten und dauerhafte Fotodaten sind erst geplant.
- Live-V4.2 verwendet die lokale, regelbasierte Verarbeitung. Der TanStack-Servermodus hat einen optionalen Lovable-Gateway-Pfad. Diese zwei Laufzeitmodi und den isolierten V5-Pilot bei Berichten klar benennen.

## Architektur, Entwicklung und Prüfung

- `app/` enthält den Quellcode, Bun-Lockfile und Tests. `dist/` enthält den veröffentlichbaren Stand mit Bilddateien. `.openai/hosting.json` identifiziert das bestehende Sites-Projekt. Die Konfiguration begründet keine Verbindung zu GitHub und der Import richtet kein Deployment ein.
- Aus `app/`: `bun install --frozen-lockfile`, `bun run test`, `bun run build:site`. Für den eigenständigen Export `bun run build:offline` verwenden. Aus dem Repository-Wurzelverzeichnis startet `python3 -m http.server 8080 --directory dist` den statischen Browserstand.
- Vitest prüft Rechenregeln, Werkstattfunktionen und Routing. Separate V5-Prüfung mit Node 24.24.0 aus `app/` über `node --test pilot/engine.test.mjs`. Ein Beispiel läuft mit `node pilot/run.mjs 1`. UI-Regressionsprüfungen umfassen Navigation, Speicherung, das Wiederöffnen älterer Entwürfe, Aufmaß, Summen, Druck und Größenwechsel.
- Der V5-Pilot in `app/pilot/` ist auf fiktive, fest eingebaute Aufträge begrenzt. Modellantworten liefern Leistungsschlüssel. Mengen müssen in der jeweiligen Klausel belegt und mit der Einheit vereinbar sein. Unklarheiten führen zu Rückfragen. Preise kommen ausschließlich aus der passenden betrieblichen Preisliste. Die Berechnung nutzt vorhandenen Projektcode. Der Teststand umfasst 20 Aufträge und 26 Prüfungen mit simulierten Modellantworten. Ein echter kostenpflichtiger Modellaufruf wurde bisher nicht durchgeführt.
- Zugangsdaten ausschließlich serverseitig in einer geschützten Umgebung bereitstellen. Keine API-Schlüssel, Tokens, lokalen Konfigurationen mit Geheimnissen oder Kundendaten in Git, Frontend, Fixtures, Logs und Download-Artefakten. Nur fiktive Testdaten verwenden. Kostenpflichtige Dienste und echte Modellaufrufe brauchen die Freigabe des Nutzers.

## Geplante Entwicklung

1. Nutzerkonten, widerrufbare Sitzungen und firmengenaue Rollen einführen. Mandantengrenzen beim Lesen, Schreiben, Import, Upload und Export testen. Datenbank, Wiederherstellung und versionierten Import lokaler Bestände vorbereiten.
2. Modell über einen geschützten API-Endpunkt anbinden. Authentifizierung, Quoten, Limits, Anfrage-ID, Zeitlimit und Kostenmessung serverseitig prüfen. Nur den erforderlichen Leistungstext übermitteln. Vorschläge mit Beleg und Rückfragen anzeigen und nach menschlicher Freigabe übernehmen.
3. Datenschutz vor Nutzung mit realen Daten klären, einschließlich Datenflüssen, Rechtsgrundlage, Auftragsverarbeitung, Unterauftragnehmern, Aufbewahrung und Löschung. PDF und Sicherungswiederherstellung mit realistischen fiktiven Fällen abnehmen. Fotoanalyse bleibt ein späterer Ausbau.
4. Domain, Hosting, geregelten Veröffentlichungsprozess und Abrechnung erst nach Auswahl und Freigabe einrichten. Monatliche Budgetgrenzen und Mehrverbrauch verfolgen. `app/pilot/README.md` enthält Architektur, Kostenvergleich und Abnahmekriterien. `VEROEFFENTLICHEN.md` dokumentiert den bisherigen Sites-Ablauf. Der aktuelle Sichtbarkeitsstatus ist bei einer späteren Veröffentlichung im Hosting zu prüfen.

## V5.1 – isolierte SaaS-Vorbereitung
- Branch development/v5.1, Basis c3b8721. Ausschließlich saas/ für das Labor. Keine Veröffentlichung, keine kostenpflichtigen Dienste. GitHub-Pushes sind ausschließlich auf separaten, neu angelegten Entwicklungsbranches ab development/codex-v5.2 erlaubt. app/, dist/ und KI-Pilot unverändert bewahren.
- In saas/ mit node build.mjs die separate Testdatei erzeugen. Nur den Offline-Build einchecken. npm test prüft Adapter und Pilot. SQL separat nach Einrichtung_V5.1.md testen. Keine Mock-Ergebnisse als echte RLS-, Safari- oder Auth-Tests ausgeben.
- Nur fiktive Daten. Niemals Schlüssel mit erweiterten Rechten im Browser. Zuweisung zu Betrieben nur administrativ. Datenbank prüft Mitgliedschaft, Rolle und Revision. Kein Überschreiben bei Konflikten, keine Löschung lokaler Quellen. Kontositzung und Editor bleiben getrennt.
- Als Nächstes Migration und Auth in isolierter Umgebung prüfen, danach bestätigte Übernahme, Offline-Warteschlange, Konfliktauflösung und Wiederherstellung einschließlich Fotos testen. Erst nach separater Freigabe integrieren.
