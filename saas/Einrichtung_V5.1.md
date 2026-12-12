# AngebotPilot V5.1 · getrennter Testbetrieb

## Ohne Konto starten
AngebotPilot_V5.1_Test.html herunterladen und im Browser öffnen. Auf dem iPad bei eingeschränkter Dateivorschau über einen lokalen Webserver öffnen. „Test durchführen“ importiert fiktive Daten im Arbeitsspeicher. West muss gespeichert und Ost abgewiesen werden. „Angebotseditor lokal öffnen“ startet die eingebettete App mit separaten Speicherschlüsseln. Neu laden führt zum Testbereich. Bei gesperrtem Browserspeicher keine dauerhafte Speicherung erwarten. Ausschließlich erfundene Angaben nutzen. Die Online-Daten werden weder gelesen noch übertragen.

## Entwicklungsstand
ZIP entpacken. Für die Historie im entpackten Ordner ausführen
```sh
git clone -b development/v5.1 AngebotPilot.bundle ../ap51
cd ../ap51/saas
node --test tests.mjs ../app/pilot/engine.test.mjs
node build.mjs
```
Aktuelles Node.js mit npm verwenden. Der normale Build benötigt keine Downloads. dist bleibt V4.2. Kein automatisches Deployment einrichten.

## Supabase später separat prüfen
1. Erst nach Kostenprüfung ein leeres Testprojekt mit PostgreSQL ab 15 verwenden. Im SQL Editor als Datenbankinhaber zunächst 001_schema.sql einmal vollständig ausführen. Anschließend rls-test.sql komplett einschließlich ROLLBACK ausführen. Bei Fehler abbrechen und Transaktion zurückrollen. Keine Produktivdatenbank verwenden.
2. Unter Authentication E-Mail mit Bestätigung aktivieren. Als Site URL und erlaubte Weiterleitung genau http://localhost:8080/AngebotPilot_V5.1_Test.html eintragen. Projekt-URL und Publishable Key aus den Projekteinstellungen holen. Niemals einen Secret Key, service_role oder Datenbankpasswort einsetzen.
3. In einer Arbeitskopie im Verzeichnis saas den optionalen SDK-Build erzeugen. Die HTML-Datei dort wird ersetzt. Abhängigkeiten vor produktiver Verwendung prüfen und festschreiben.
```sh
npm install --no-save --no-package-lock @supabase/supabase-js@2 esbuild
AP_URL=https://PROJEKTREF.supabase.co AP_PUBLIC_KEY=sb_publishable_ERSETZEN node build.mjs --auth
mkdir -p ../lokaler-test
cp AngebotPilot_V5.1_Test.html ../lokaler-test/
python3 -m http.server 8080 --bind 127.0.0.1 --directory ../lokaler-test
```
4. Obige URL öffnen. Mit einem kontrollierten Testpostfach registrieren. Bestätigungs- und Wiederherstellungslinks wegen PKCE im selben Browserprofil öffnen. Anmeldung, Abmeldung, Passwortwechsel und erneute Anmeldung testen. Die Sitzung verbindet den lokalen Editor noch nicht mit der Datenbank.
5. Registrierung erteilt keine Betriebsrechte. Für einen bestätigten Testnutzer dessen UUID aus Authentication übernehmen. Nur im administrativen SQL Editor ausführen
```sql
with firma as (
 insert into public.ap_companies(name) values ('Musterfarben') returning id
)
insert into public.ap_members(company_id,user_id,role)
select id,'TESTNUTZER-UUID'::uuid,'owner' from firma returning company_id;
```
Weitere Testnutzer administrativ über ap_members zuordnen. viewer liest die Betriebsdaten, editor bearbeitet zusätzlich Projekte und Kunden, owner auch Preislisten und Einstellungen. Keine direkten Updates oder Löschungen durch Clients. Mitgliedschaften sind nur für den jeweiligen Nutzer lesbar.

## Schnittstelle und Übernahme
Der Adapter in sync.mjs ist separat aufrufbar. Nur mit angemeldetem Testclient, explizit gewähltem Betrieb und einer gesicherten fiktiven JSON-Kopie arbeiten.
```js
import {prepare, importBook, supabaseStore, save} from './sync.mjs';
const store = supabaseStore(client);
const vorschau = prepare(raw, companyId);
// Erst nach Sichtprüfung und ausdrücklicher Bestätigung als owner
await importBook(store, companyId, raw, confirmed);
const key = vorschau.find(r => r.kind === 'project');
const stand = await store.read(key);
await save(store, stand, {...stand.data, name:'Test West'});
```
Projekte enthalten Räume, Abzüge und Positionen zusammen. Die Views lesen diese ohne Neuberechnung. Kunden sind Momentaufnahmen je Projekt. Änderungen am Projekt gleichen die separate Kundenkopie noch nicht ab. Der Import erwartet quotes und profile.services, überspringt Platzhalter und übernimmt Profil, Palette, aktive Auswahl und Preisliste. Unbekannte Felder außerhalb dieser Bereiche und externe Fotodateien sind nicht abgedeckt. Original immer separat behalten. Maximal 5 MB je JSON-Datensatz, weitere Größenlimits des Dienstes möglich.

Fehlende Zeilen werden gemeinsam eingefügt und danach einzeln rückgelesen. Bei Verbindungsabbruch erneut prüfen und denselben Import wiederholen. Abweichungen stoppen den Import. Bei konkurrierenden Änderungen lokalen Entwurf separat sichern, Serverstand neu lesen, Unterschiede manuell prüfen. Niemals blind mit neuer Revision überschreiben. Die Rückprüfung ist keine Sperre gegen spätere Änderungen.

## Vor Freigabe offen
Echte SQL- und Auth-Tests, zwei getrennte Browsersitzungen mit beiden Betrieben, Safari-Gerätetest, persistente Offline-Warteschlange je Nutzer und Betrieb, Konfliktansicht, vollständiger Export-/Wiederherstellungstest inklusive Fotos, Einladungen und Entzug von Rollen, Sitzungsbereinigung bei Kontowechsel, Datenschutz- und Sicherheitsprüfung. Keine automatische Cloud-Synchronisierung. TESTS.txt enthält nur lokale Node-Tests.
