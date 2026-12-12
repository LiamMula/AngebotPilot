# AngebotPilot V5.0 – technische Vorprüfung, 12.12.2026

Basis ist der veröffentlichte V4.2-Quellstand 843ef9436781c29e28283bcd79918fe6279ed44d.
Der Pilot ist ein isoliertes Node-Programm im Repository. Er hat keinen HTTP-Endpunkt und schreibt keine Projekte. Die öffentliche Site liefert nur dist aus.

## Reproduzieren

Im Verzeichnis app mit Node 24.24.0 ausführen.

    node --test pilot/engine.test.mjs
    node pilot/run.mjs 1
    node pilot/run.mjs 8

Die Nummer wählt einen der 20 festen Testaufträge. Die Ausgabe enthält Beleg, Menge, Einheit, Preis, Nettocent und Rückfrage. null bedeutet offen. Bei Auftrag 1 ergeben sich 400,00 und 144,00 Euro netto. Bei Auftrag 8 bleibt die Türmenge offen. Kein Import produktiver Daten. servicePrice, parseDecimal, lineNetCents und computeTotals stammen aus dem Projekt.

26 Tests bestanden. Gemessen wurden Regelverarbeitung, simulierte Gateway-Antworten, Plausibilitätsgrenzen, Preisbindung und Rechenkern. Keine Aussage zur Trefferrate eines echten Modells. Die Grammatik akzeptiert vier Leistungsarten, eindeutige Mengen und mit Semikolon getrennte Abschnitte. Komplexe Sätze landen in der Prüfung. Die Zuordnung setzt eindeutige Leistungsnamen und Einheiten voraus. Die Testpreise sind synthetisch. Kein automatischer Rückschreibweg ins Angebot.

## Externer Modelltest

provider.mjs nutzt den Gateway-Vertrag aus src/lib/quote-ai.server.ts. Der optionale Aufruf mit zusätzlichem Argument --gateway ist gesperrt, bis der Betreiber AP_ALLOW_PAID_TEST=yes und LOVABLE_API_KEY in einer isolierten Serverumgebung bereitstellt. Vorher Modellverfügbarkeit, Tarif und Gateway-SDK aus dem bestehenden Lockfile prüfen. Kein Schlüssel in VITE-Variablen, Git, Logs oder Browser. Ein Test ruft den Adapter einmal für eine Auftragsnummer auf. Das 15-Sekunden-Limit beendet den lokalen Prozess, garantiert aber keinen Abbruch der Abrechnung beim Anbieter. Antwortlimit 1024 Zeichen nach Empfang, kein anbieterseitiger Token-Deckel. Vor echten Aufrufen Kostenobergrenze beim Anbieter und Ausgangstokenlimit einrichten. Kein Zugang eingerichtet. Der echte SDK- und Modellpfad ist ungeprüft.

## Bestandsbefund

- .openai/hosting.json und scripts/build-offline.mjs liefern einen statischen Client aus. Der Serverpfad in src/routes/index.tsx wird dabei ausgelassen. Lokale Regeln, Musterpreise und Projektnamen sind keine Modellinferenz.
- src/lib/quote.functions.ts begrenzt Text auf 10 bis 6000 Zeichen. Der alternative Serverpfad hat dort keine erkennbare Mandantenprüfung oder Kostenquote. Die Prüfung in quote-ai.server.ts findet Zahlen in Zitaten, kann aber die Zuordnung zur Leistung verwechseln. Freie Fehlermeldungen könnten vertraulichen Text enthalten. Diesen Pfad vor dem Marktstart absichern.
- QuoteApp.tsx speichert den Bestand im Browser mit Konfliktprüfung. Keine zentrale Wiederherstellung, Kontentrennung oder Gerätesynchronisation. Sitzungsfotos gehen beim Projektwechsel verloren. Sprachverarbeitung hängt vom Browser ab. Vor realer Nutzung Datenflüsse klären.
- PrintQuote.tsx und window.print setzen auf den lokalen Druckdialog. Prüfung und Freigabe sind vorhanden. Vor Pilotbetrieb Drucktests mit langen Positionen, Logos, Steuerfällen und mehreren Seiten in Safari und Chromium durchführen. Angebotsstand, Preisversion und exportiertes PDF getrennt versionieren.

## Zielarchitektur und Abnahme

1. Statischer Client mit bestehender Oberfläche. Login mit verifizierter E-Mail, sicherem Passwort-Reset, widerrufbaren Sitzungen und MFA für Administratoren. Serverseitig Mitgliedschaft und Rollen je Betrieb prüfen. Betrieb, Mitgliedschaft, Projekt, Angebotsversion, Preisversion, Vorschlag und Verbrauch als getrennte Tabellen. Fremdschlüssel mit Betriebs-ID und Row Level Security. Tests mit zwei Betrieben für Lesen, Schreiben, Downloads und Exporte.
2. Bestehende Daten erst nach freiwilliger Vorschau und Sicherung importieren. Stabile Projekt-IDs und eindeutige Import-ID gegen Duplikate verwenden. Bestand nach Anzahl und Summen abgleichen. Lokal erhalten. Konflikte mit Versionsnummern melden. Verschlüsselte Backups und regelmäßig getestete Wiederherstellung. Private Dateien mit kurzen signierten Links und Mandantenprüfung.
3. POST /suggestions nimmt Projekt-ID, Revision und eindeutige Anfrage-ID entgegen. Session, CSRF, Rolle, Revision und Kontingent prüfen. Budget atomar reservieren. Nur minimierten bereinigten Leistungstext und erlaubte Leistungs-IDs übertragen. Namen, Adressen, Fotos, Preise und Kontaktdaten ausschließen. Freitext vor Versand zur Prüfung anzeigen. Modell bekommt keine Tools oder Schreibrechte.
4. Antwort auf zulässige IDs und Vollständigkeit prüfen. Quellabschnitte, Negationen, Einheiten und Mengen unabhängig validieren. Unklarheiten sperren. Preis je Leistung aus der gewählten betrieblichen Version ableiten. Vorschläge vor der Übernahme einzeln bestätigen. Veraltete Revisionen ablehnen. Summen serverseitig mit demselben Cent-Rechenkern erneut berechnen.
5. Nutzungsbuch mit eindeutiger Anfrage-ID, Tokenzahlen, Kosten und Status. Keine Rohtexte in Logs. Limits je Betrieb, Nutzer und Zeitraum, harte Monatsgrenze, Alarm, begrenzte parallele Anfragen. Bei Timeout Status klären, keine blinde Wiederholung. Manuelle Kalkulation muss verfügbar bleiben.
6. Vor Echtdaten Rollen, Rechtsgrundlage, Informationspflichten, Auftragsverarbeitung, Unterauftragnehmer und Drittlandtransfers klären. Auskunft, Löschung, Aufbewahrung, Sicherheitsvorfälle und Erforderlichkeit einer Folgenabschätzung dokumentieren. Datenregion allein genügt nicht.
7. Abrechnung zunächst im Testmodus. Tarifrechte serverseitig, signierte Webhooks mit eindeutiger Ereignis-ID, Abgleich beim Anbieter auch bei vertauschter Reihenfolge. Kündigung, fehlgeschlagene Zahlung und Export nach Vertragsende testen.
8. Freigabe erst nach Vergleich echter Modellantworten mit fachlich geprüften Sollwerten, zusätzlichem unbekanntem Testbestand, Mandantentests, Last- und Budgettest, Restore und PDF-Abnahme. Jede unzulässig übernommene Menge oder jeder erfundene Preis blockiert die Freigabe.

## Kostenrahmen in USD pro Monat

Listenpreise vom 12.12.2026 für eine kleine Produktionsumgebung vor Steuern, Zusatzverbrauch, Domain, E-Mail, Monitoring, Abrechnung und Modell. Cloudflare Workers Paid + D1 ab 5, dafür eigene Authentifizierung und mandantensichere SQL-Zugriffe planen. Workers Paid + Supabase Pro ab 30, mit PostgreSQL, Auth und täglichen Backups. Vercel Pro + Supabase Pro ab 45 bei einem bezahlten Platz. Empfehlung für den Pilotbetrieb ist die mittlere Option mit einem separaten Test der Gateway-Laufzeit. Der Node-Testcode ist kein Worker-Bundle. Bestehende Sites-Domain und Tarif sind nicht als portabel eingeplant.

Bei 1000 Analysen mit jeweils 1500 Eingabe- und 300 Ausgabetokens ergeben sich beispielhaft für GPT-6.1 Terra 3 USD zum direkten Standardtarif. Der verwendete Gateway-Modellname weicht ab. Dessen Verfügbarkeit und Kosten sind offen.

Quellen
- https://developers.cloudflare.com/workers/platform/pricing/
- https://developers.cloudflare.com/d1/platform/pricing/
- https://supabase.com/pricing
- https://vercel.com/pricing
- https://developers.openai.com/api/docs/pricing
- https://eur-lex.europa.eu/eli/reg/2016/679/oj/deu
