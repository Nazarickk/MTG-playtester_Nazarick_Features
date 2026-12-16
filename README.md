# Commander-Testtisch

Playtester für Magic: The Gathering (Commander) in einer einzigen HTML-Datei. Man spielt das eigene Deck gegen bis zu drei simulierte Gegner mit echten Decklisten.

Nach dem Einschalten von GitHub Pages (Branch `main`, Ordner `/docs`) läuft das Spiel unter <https://mi3kk1.github.io/MTG-playtester/>. Die Versionsnummer steht auf der Startseite und im Menü; jeder Versionswechsel ist im Verlauf als „Version NN“ zu finden.

## Aufbau

| Ordner | Inhalt |
|---|---|
| `src/` | Quellcode und Kartendaten |
| `src/engine.js`, `src/ki.js` | Spielregeln und Gegner |
| `src/regeln.js` | von Hand geprüfte Kartenregeln |
| `src/decks.js` | eingebaute Decks |
| `src/ui.js`, `src/ui.html` | Oberfläche |
| `docs/` | fertige Webseite und `decks.json` (aktuelle Decklisten) |
| `tests/` | Regeltests (`sc*.js`), Oberflächentests (`u*.py`), Computerpartien (`nd.js`, `rnd.js`) |
| `tools/` | Decklisten holen, Kartendaten aufbereiten |

## Bauen und testen

In Bash (Linux, macOS oder Git Bash), benötigt Node 22 und Python 3:

```bash
bash bauen.sh        # baut docs/index.html und src/out/Commander-Testtisch_vNN.html
bash tests/alle.sh   # Regeltests
```

Die Versionsnummer steht in `src/VERSION`. Änderungen an den Gegnern gehören in `src/ki.js`; `bauen.sh` setzt sie in `engine.js` ein.

## Decklisten

Eine GitHub Action holt täglich die Decks aus `decks.config.json` von Archidekt und legt sie in `docs/decks.json` ab. Der Knopf „Decklisten aktualisieren“ auf der Startseite lädt sie von dort. Für ein weiteres Deck genügt eine Zeile in `decks.config.json` mit der Nummer aus der Archidekt-Adresse. Von Hand starten: Reiter „Actions“, „Decklisten holen“, „Run workflow“.

## Rechtliches

Die Kartendaten in `src/raw.txt` und die daraus erzeugten Regeln stammen aus dem Projekt [Forge](https://github.com/Card-Forge/forge) (GPL-3.0). Dieses Repository steht deshalb ebenfalls unter der GPL-3.0, siehe `LICENSE`.

Inoffizieller Fan-Inhalt, erlaubt nach der Fan Content Policy. Nicht von Wizards of the Coast genehmigt oder unterstützt. Teile der verwendeten Materialien sind Eigentum von Wizards of the Coast. ©Wizards of the Coast LLC.
