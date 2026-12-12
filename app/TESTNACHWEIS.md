# V3.1

WebKitGTK: Dashboard und Navigation bei 390, 820 und 1280 Pixeln, echtes Laden des eingebetteten Fotos, Projektanlage, Aufmaß, Positionsübernahme, Preisänderung, Abbruch des Löschdialogs, erneutes Öffnen nach Neuladen und A4-PDF geprüft. 45 m² zu 10 €/m² ergeben 535,50 € brutto. Prüfung auf einem physischen iPad, Messung der Ladezeit über Mobilfunk und vollständiger Serverbuild stehen aus.

# V3-Dashboard

Dashboard und Projektanlage in Chrome geprüft. Navigation und Seitenbreite zusätzlich mit WebKitGTK bei 390, 820 und 1280 Pixeln getestet. Einen horizontalen Überlauf bei Tabletbreite korrigiert und erneut getestet. Ein fiktives Projekt angelegt, einen Musterauftrag geöffnet, einen Raum erfasst und die Wandfläche übernommen. 45 m² zu 10,00 € netto ergaben 535,50 € brutto. Projekt nach Neuladen über die Karte geöffnet und nach Freigabe als A4-PDF gedruckt. Kein Test auf einem physischen iPad.

## Übernommene Testnachweise aus V2

# Abnahme der gelieferten Version

## Ausgeführte Funktionstests

Getestet wurde die enthaltene startbare HTML-Ausgabe der React-Anwendung in WebKitGTK mit 320, 390 und 1.200 Pixel breitem Browserfenster. Es wurden fiktive Testdaten verwendet.

| Bereich | Geprüftes Ergebnis |
| --- | --- |
| Aufmaß | Raum 5 × 4 × 2,5 m ergibt 45 m² brutto und 20 m² Decke. 4 m² Öffnung ergeben 41 m² Wand netto. Ein zweiter Raum mit 12 m² Direktmaß blieb separat. |
| Übernahme | Zweimaliges Übernehmen derselben Wand erzeugte eine Position. Geänderte Geometrie wurde nach Abbrechen unverändert gelassen und nach Bestätigen in der vorhandenen Position aktualisiert. Negative Höhe sperrte die Wandübernahme. |
| Preisbildung | 0,25 l × 8 €/l + 12 min × 60 €/h / 60, mit 10 % Zuschlag, ergaben 15,40 €/m². Nach Erhöhung des Stundensatzes auf 100 €/h blieben die bestehenden Positionspreise bei 15,40 €. |
| Summen | 41 + 20 + 12 m² zu 15,40 € ergaben 1.124,20 € netto, 213,60 € USt. und 1.337,80 € brutto. |
| Verwaltung | Profil speichern, neues Angebot mit Firmenangaben, Entwurf benennen, Status setzen, suchen, wechseln, duplizieren, Kopie löschen und neu laden. Alte Einzelentwurfsdaten wurden übernommen. Ein erzwungener Schreibfehler im Browserspeicher wurde sichtbar gemeldet. |
| Rückfragen | Regelbasierte Auswertung des Beispieltexts. Optionale Heizkörperarbeit blieb ein Vorschlag. Unbekannte EP blieben offen. Eine Antwort wurde unter der zugehörigen Positions-ID gespeichert. |
| Pflichtprüfung | Fehlende Preise sperrten die Ausgabe. Die Druckkomponente fehlte auch beim manuellen Browserdruck ohne Freigabe. Eine Änderung nach Freigabe sperrte den Export erneut. |
| Druck | Echter A4-Ausdruck über die WebKit-Druckfunktion. Einzelangebot mit Baustelle, Zeitraum, Zahlungsbedingungen, Voraussetzungen, Ausschlüssen, Raumgruppen und Summen. Ein Angebot mit Logo und 86 Positionen ergab sieben A4-Seiten. Jede Positionsseite enthielt „EP netto“ und alle 86 Positionen waren im extrahierten PDF-Text vorhanden. |
| Bedienung und Bilder | Kein horizontaler Seitenüberlauf in den vier Schritten bei 320 px. Tab und Enter wechselten im Desktop-Browser den Schritt. Foto-Dateiauswahl und Logo-Verarbeitung wurden mit einem erzeugten Testbild über die Dateieingabe geprüft. |

## Rechentests und Grenzen

Die neun vorhandenen fachlichen Tests und acht ergänzende Tests in `src/test/quote.test.ts` und `src/test/workshop.test.ts` liefen erfolgreich über einen lokalen Node-Assertionsadapter. Geprüft wurden unter anderem deutsche Dezimalwerte, Cent-Rundung, Direktflächen, geometrische Abzüge, Ungültigkeitsgrenzen und die Trennung optionaler Leistungen.

Der vollständige TanStack-/Vite-Serverbuild und die originale Vitest-Routing-Suite konnten hier nicht ausgeführt werden. Im Testsystem fehlten die Paketabhängigkeiten und der Paketserver war nicht erreichbar. Die TSX-Komponenten der portablen Anwendung wurden lokal übersetzt und im Browser ausgeführt. Eine echte Gateway-Anfrage, ein physischer Smartphone-Kamera-/Mikrofontest und die PDF-Dialoge einzelner iOS-/Android-Versionen wurden nicht geprüft. Die Sprachfunktion hängt vom Browser und dessen Berechtigungen ab.
