# AngebotPilot veröffentlichen
Die bestehende private Site hat die feste ID appgprj_6b1be2cebe40819197b8430af3d2300a. app/ enthält die bearbeitbare Anwendung. dist/ enthält die ausgelieferte Browserfassung. Änderungen an app/src sind maßgeblich; eine mitgelieferte alte Einzel-HTML nie ungeprüft veröffentlichen.
## In Work
„Ändere AngebotPilot wie folgt: … . Teste und veröffentliche auf der bestehenden Site.“ Den aktuellen Site-Checkout öffnen, unter app/ bearbeiten, bauen, prüfen und denselben Site-Eintrag aktualisieren. ZIP-Übergaben sind nur für extern entstandene Änderungen nötig.
## Build auf einem Entwicklungsrechner
Im Ordner app/ mit Bun: bun install --frozen-lockfile, bun run test und bun run build:site. Der letzte Befehl erzeugt ../dist/index.html und die Bilddateien. Zum lokalen Test aus dem Repository-Hauptverzeichnis python3 -m http.server 8080 --directory dist ausführen. Für die Servervariante steht die vorhandene Projektanleitung unter app/README.md.
## Veröffentlichung
Der autorisierte Sites-Workflow synchronisiert die Quellen mit dem Site-Repository und publiziert den geprüften dist-Stand als private Version. Ein Git-Push allein hat hier keine bestätigte Veröffentlichungsfreigabe. Die feste Domain und den Browser-Speicherschlüssel beibehalten. Es werden keine Produktionsdaten mitgebaut.
