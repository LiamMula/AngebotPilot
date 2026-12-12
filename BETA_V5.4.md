# AngebotPilot V5.4 Beta

Nur für fiktive Testdaten. Kein Produktivbetrieb, keine automatische Veröffentlichung. Die vorhandene Website und der bisherige dist-Export sind unverändert. Die Beta wird aus app/ gebaut.

## Schnelltest

Die eigenständige HTML-Datei im Browser öffnen. Auf Geräten, die lokale Skripte oder Speicher sperren, die Datei über einen lokalen Webserver aus einem eigenen Verzeichnis laden. Der Speicher gehört zum Browser und zur jeweiligen Adresse. Ein anderer Host oder eine andere Datei kann einen leeren Bestand anzeigen.

1. Beispielprojekt öffnen und mit Weiter zum Auftrag gehen.
2. Beschreibung durch „40 m² Wände streichen“ ersetzen und die Vorschau simulieren. Beleg prüfen und übernehmen.
3. Ohne eigene Preisliste den fiktiven Preis 10,00 Euro eingeben. Bei 19 % entstehen 400,00 Euro netto, 76,00 Euro Steuer und 476,00 Euro brutto.
4. Zum Prüfschritt gehen, kontrollieren, freigeben und im Druckdialog als PDF speichern.

Die separate regelbasierte Demo und ihre explizit gekennzeichnete Musterpreisliste bleiben erhalten. Die neue Vorschau kennt Wände streichen, Decke streichen, Türen lackieren und Tapete entfernen. Abschnitte mit Semikolon oder Zeilenumbruch trennen. Varianten wie „Bitte 18qm Wandflächen anstreichen.“ sind zulässig. Mehrdeutiges, Negationen, doppelte Belege und nicht belegte Mengen verlangen Klärung. Die Zuordnung zum Betriebspreis erfordert genau einen gleichnamigen Eintrag mit passender Einheit (m² oder Stk). Kein Modellpreis. Nicht beantwortete Rückfragen vor der Freigabe zusätzlich selbst kontrollieren.

## Installation und Tests

Node 24, Bun und für die Browsertests Chromium bereitstellen. Getestet mit Node 24.22.3 und Bun 1.4.5. Im Ordner app/ ausführen.

```sh
bun install --frozen-lockfile
npm test
node_modules/.bin/tsc --noEmit
node --test --test-isolation=none pilot/engine.test.mjs ../saas/tests.mjs
node scripts/rls.mjs
npm run build:offline
node scripts/flow.cjs
# Optional mit lokal installiertem Playwright-WebKit
node scripts/flow.cjs --webkit
# Statischer Testbuild mit synthetischer Konfiguration und abgefangenen HTTP-Aufrufen
VITE_SUPABASE_URL=https://fixture.supabase.co VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_simulated node scripts/build-offline.mjs --site --beta
node scripts/cloud.cjs
# Vollständiger Server-Build ohne aktive Modellverbindung
npm run build
node scripts/worker.mjs
```

CHROMIUM kann den Pfad zur Browserdatei vorgeben. Die Cloud-Simulation schreibt app/beta/ und darf nicht veröffentlicht werden. Der Worker-Test verwendet einen temporären lokalen Port. Der Offline-Export enthält keine Cloud-Konfiguration. Der statische Build enthält keinen KI-Server. Für den kompletten Betrieb ist der TanStack-Server nötig. Der historische Befehl build:site würde dist/ erneuern und gehört nicht zu diesem Ablauf.

## Supabase in einem separaten Testprojekt

1. Erst mit entsprechender Freigabe ein isoliertes Testprojekt ohne kostenpflichtige Optionen verwenden. In der SQL-Konsole als Eigentümer einmal saas/001_schema.sql und danach saas/002_quota.sql ausführen. Bei bereits installiertem V5.1-Schema die Struktur abgleichen und nur die zweite Datei ergänzen. Der PGlite-Test erzeugt seine eigene Datenbank. Keine Test-Fixtures auf echten Beständen ausführen.
2. E-Mail-Anmeldung mit Bestätigung und Passwortanforderungen aktivieren. Site URL und erlaubte Weiterleitungsadressen auf die genaue HTTPS-Testadresse einschließlich Pfad beschränken. Zustellung, abgelaufene Links, Wiederherstellung und Abmeldung mit Testkonten prüfen. Keine Wildcards. Sitzungen liegen im Arbeitsspeicher. Nach einem Neuladen erneut anmelden.
3. Beim Build nur VITE_SUPABASE_URL und VITE_SUPABASE_PUBLISHABLE_KEY setzen. Erwartet werden die Projektadresse https://PROJEKTREFERENZ.supabase.co ohne abschließenden Schrägstrich und ein öffentlicher Publishable Key mit Präfix sb_publishable_. Keine privilegierten Schlüssel im Browser. Danach neu bauen.
4. Unter Einstellungen registrieren, E-Mail bestätigen und anmelden. Bei vergessenem Passwort den Link aus der E-Mail öffnen und unter Einstellungen ein neues Passwort setzen. Die Registrierung vergibt keine Betriebsrechte.
5. Als Administrator die Firma und die Mitgliedschaft für die bestätigte Test-UUID anlegen. Den Platzhalter vor der Ausführung ersetzen.

```sql
with company as (
  insert into public.ap_companies(name) values ('Fiktiver Testbetrieb') returning id
)
insert into public.ap_members(company_id,user_id,role)
select id, '<AUTH-USER-UUID>'::uuid, 'owner' from company;
```

6. Zweiten Testbetrieb und andere Testkonten für editor und viewer einrichten. Zugriff auf fremde Bestände, Entfernung einer Mitgliedschaft und parallele Änderungen vor Freigabe im echten Dienst prüfen. Rollen ausschließlich administrativ vergeben. Datenbankregeln gelten für jeden Abruf. Die UI aktualisiert Berechtigungen bei Fokus, Wiederverbindung und minütlich. Bereits heruntergeladene Daten lassen sich nicht aus der Ferne zurückholen.

## Migration, Synchronisierung und Sicherung

Der lokale Schlüssel angebotpilot-werkstatt-v2 und der bestehende Altimport bleiben erhalten. Eine Übernahme funktioniert nur, wenn der lokale Bestand im gleichen Browser unter derselben Origin verfügbar ist. Kein automatischer Zugriff auf Daten der Live-Website. Nur an einem vertrauenswürdigen Gerät arbeiten. Lokale Daten sind browsergebunden und nicht durch die Kontoanmeldung geschützt.

- Vor dem Kopieren das richtige Profil und alle Projekte prüfen. Als owner unter Einstellungen den Betrieb wählen und „Lokalen Bestand einmalig kopieren“ bestätigen. Nur ein neuer Bestand kann eingefügt werden. Der lokale Stand bleibt erhalten. Der Import wird rückgelesen und verglichen. Unbekannte Felder und doppelte Projekt-IDs führen zum Abbruch.
- Das V5.1-Labor speichert einzelne Datensätze. Die Beta verwendet für den gesamten Editor einen atomaren Datensatz in ap_records mit kind settings und local_id book-v1. Frühere Laborzeilen werden nicht automatisch zusammengeführt. Alle Betriebsmitglieder dürfen den Gesamtstand einschließlich Profil und Preisen lesen. Nur owner schreibt den Gesamtstand. editor darf zusätzlich KI anfordern. Die lokale Arbeit im Tab ist auch für viewer möglich.
- Über „Cloud speichern“ Änderungen manuell übertragen. Auf dem anderen Gerät anmelden und „Abrufen“ wählen. Es gibt keinen automatischen Hintergrundabgleich. Pro Buch gilt eine Grenze von 4 MB vor der serverseitigen JSON-Prüfung. Bei Versionskonflikt zuerst eine Kopie sichern, dann schließen und neu abrufen. Änderungen manuell abgleichen. Eine ältere Sicherung nicht ungeprüft über einen neueren Stand speichern.
- Unter „Verschlüsselte Kopie“ eine eigene starke Passphrase mit mindestens zwölf Zeichen verwenden und separat verwahren. Die Datei enthält ein AES-GCM-verschlüsseltes Buch, gebunden an die Betriebs-ID, mit PBKDF2-SHA256 und 600.000 Iterationen. Zum Wiederherstellen denselben Betrieb öffnen, Passphrase eingeben, Datei wählen und die Wiederherstellung bestätigen. Sie ersetzt zunächst nur den Tab. Eine Sicherung lässt sich ohne passenden Betrieb und Passphrase nicht öffnen. Sitzungsfotos sind ausgeschlossen.
- Vor Neuladen oder Schließen speichern. Ein Sitzungsablauf, Rechteentzug oder Tabverlust kann ungesicherte Cloud-Änderungen verwerfen. Nach Cloud schließen zusätzlich abmelden. Browserwarnungen schützen auf mobilen Geräten nicht zuverlässig.

## KI, Hosting und Datenschutz

Ohne Aktivierung arbeitet die Vorschau lokal. Der Server erwartet SUPABASE_URL und SUPABASE_PUBLISHABLE_KEY desselben Projekts. LOVABLE_API_KEY ausschließlich in der serverseitigen Secret-Verwaltung hinterlegen. AP_ENABLE_AI bleibt deaktiviert. Erst nach Freigabe für Kosten, Gateway-Modell und Datenverarbeitung mit dem Wert yes einschalten. Das SDK verwendet den vom Pilot übernommenen Modellnamen openai/gpt-6-astra. Dessen Verfügbarkeit und Abrechnung sind nicht bestätigt.

Der Server prüft das Bearer-Token über den Supabase-RPC ap_reserve. Nur owner und editor dürfen reservieren. Je Betrieb sind höchstens 100 Reservierungen im UTC-Kalendermonat möglich, einschließlich fehlgeschlagener Versuche. Kein exakter Euro-Kostendeckel. Vor Aktivierung zusätzliche Anbieterlimits und vorgeschaltete Rate-Limits setzen. Pro Anfrage maximal 6.000 Zeichen, 30 Abschnitte, 512 Ausgabetokens, 1.024 Antwortzeichen und ein Zeitlimit von 20 Sekunden. Ausschließlich freigegebener Leistungstext und feste Leistungsnamen gehen ans Gateway. Der Freitext wird nicht automatisch anonymisiert.

Der Nitro-Build erzeugt .output/server/index.mjs und .output/public/ für einen Worker mit Node-Kompatibilität. Getrennte private Testdomain mit HTTPS, Zugangsbeschränkung, sicher verwalteten Umgebungswerten und ohne automatisches Deployment vorsehen. Keine statische Veröffentlichung von Quellcode, SQL, Sicherungen oder Serverdateien. Assets und Server gemeinsam bereitstellen. Vor Produktivnutzung Sicherheitsprüfung, Rollentests, MFA, Sitzungswiderruf, Aufbewahrung, Löschprozesse, Backups, Wiederanlauf, Auftragsverarbeitung, Unterauftragnehmer, Rechtsgrundlage und Protokollierung klären. Spracheingabe kann Browserdienste kontaktieren. Fotos und PDF-Dateien können sensible Inhalte enthalten.

## Abnahmegrenzen

Lokal bestanden sind 28 Vitest-Tests, 38 Node-Tests, PostgreSQL über PGlite mit nachgebildetem auth.uid, TypeScript, Offline- und Server-Build. Chromium und WebKit mit Touch-Emulation wurden bei 320, 390, 820 und 1280 Pixeln geprüft. Die PDF-Dateien stammen aus Chromium. Das lange Beispiel enthält 40 Positionen und 17.120,00 Euro brutto bei 7 Prozent Steuer. Die simulierten Supabase-HTTP-Antworten prüfen den Client, keine reale Auth-Infrastruktur. Keine echten Gateway-Aufrufe, keine E-Mail-Zustellung, kein physischer Safari-, Kamera-, Diktat- oder Druckdialogtest und keine vollständige WCAG-Abnahme. Kein produktiver Betrieb freigegeben.
