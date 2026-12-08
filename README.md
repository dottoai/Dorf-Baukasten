# Dorf-Baukasten

Eine Vorlage für Dorfkalender-Seiten. Jeder Ort ist **ein Ordner mit einer Datendatei** (`ort.json`); Technik und Gestaltung sind für alle Orte gleich. Die Live-Seite *Dorfkalender-Redderse* liegt in einem eigenen Repository und wird hiervon nicht berührt.

## Was eine Ortsseite kann

- **Termine** als Zeitleiste, mit Status *abgesagt* / *verschoben*, Merkliste, Teilen und **Route** (OpenStreetMap)
- **Aktuelles**: kurze Hinweise mit Ablaufdatum (z. B. Sperrungen)
- **Jede Woche**: Stundenplan der Vereinsangebote, Serientermine fürs Handy
- **Vereine & Orte**, **Gut zu wissen** (Notrufnummern + Anlaufstellen im Ort)
- **Kalender-Abo** (`termine.ics`): neue und geänderte Termine kommen automatisch aufs Handy
- **Ideen-Briefkasten** (Formular-Dienst oder E-Mail-Programm)
- **A4-Aushang** mit QR-Code für den Schaukasten
- **Als App aufs Handy** (ohne App-Store), offline lesbar
- **Impressum, Datenschutz, Barrierefreiheit** – automatisch aus den Angaben erzeugt (Vorlage, bitte prüfen lassen)
- **Vorschaubild** beim Teilen über WhatsApp & Co.

## Aufbau

```
index.html                 Übersicht
baukasten.json             Adresse der Seite, GitHub-Projekt, Liste der Orte
baukasten/                 Technik für alle Orte
  dorf.css, dorf.js          Gestaltung und Seitenaufbau
  kalender.js                Kalenderdateien (Browser und Automatik)
  landschaften.js            Landschaften und Gebäude fürs Panorama
  rechtliches.js             Impressum, Datenschutz, Barrierefreiheit
  qrcode.js                  QR-Code ohne fremde Dienste
  schrift/                   Schrift „Crimson Text“ (SIL Open Font License)
editor/                    Pflege-Oberfläche – ohne Code
musterdorf/, redderse/     je Ort: ort.json + erzeugte Dateien
sw.js                      Offline-Unterstützung
werkzeuge/bauen.js         erzeugt index.html, manifest.webmanifest, termine.ics
werkzeuge/bilder.js        erzeugt Vorschaubild und App-Symbole (lokal, braucht Playwright)
.github/workflows/bauen.yml  führt bauen.js automatisch aus
```

## Pflegen (ohne Code)

1. `…/editor/` öffnen, Ort wählen.
2. Termine, Aktuelles, Wochenplan usw. bearbeiten. Mit **Vorschau ansehen** prüfen.
3. **Auf GitHub speichern** – beim ersten Mal einen Zugangsschlüssel anlegen:
   github.com → Settings → Developer settings → *Fine-grained tokens* → nur dieses Repository, Berechtigung **Contents: Read and write**.
4. Nach ein bis zwei Minuten ist die Seite aktuell, das Kalender-Abo ebenfalls.

Ohne Zugangsschlüssel: **Als Datei herunterladen** und die `ort.json` im Ordner des Ortes auf GitHub ersetzen.

## Einen neuen Ort anlegen

1. Ordner `musterdorf` kopieren, z. B. als `leveste`; dort nur `ort.json` behalten.
2. In `baukasten.json` bei `orte` den Namen `leveste` ergänzen.
3. Im Editor die Inhalte eintragen, `demo` ausschalten, Rechtliches ausfüllen.
4. Die Automatik erzeugt Seite und Kalender. Vorschaubild und App-Symbole einmal lokal mit `node werkzeuge/bilder.js` erzeugen.

## Einmalig auf GitHub einrichten

- **Settings → Pages**: Branch `main`, Ordner `/ (root)`.
- **Settings → Actions → General → Workflow permissions**: *Read and write permissions*.
- In `baukasten.json` die `basisUrl` auf die Pages-Adresse setzen.

## Vor dem öffentlichen Start

- Rechtliches im Editor ausfüllen und die Texte prüfen lassen; dann „rechtlich geprüft“ anhaken.
- Formular-Dienst wählen (am besten mit Sitz in der EU) oder leer lassen – dann öffnet sich das E-Mail-Programm.
- Kommunalwappen nur mit Erlaubnis der Gemeinde verwenden.
