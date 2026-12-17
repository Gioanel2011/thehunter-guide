# TheHunter Field Guide · Call of the Wild

Persönliches, **100 % offline** funktionierendes Nachschlagewerk für *theHunter: Call of the Wild* – gebaut mit Vite, React, TypeScript und Tailwind CSS.

**Live:** https://gioanel2011.github.io/thehunter-guide/ · **Downloads:** https://github.com/Gioanel2011/thehunter-guide/releases

## Features

- **20 Reservate** von Hirschfelden bis Intisuyu – mit Region, Beschreibung, Biomen, Freilassungsjahr, Klassenabdeckung und Revier-Tipps.
- **Tierfotos & echte Reservatskarten** – lokal mitgeliefert (WebP), inklusive Karten-Pins und Fallback-Kacheln für Arten ohne Wiki-Bild.
- **131 Tierarten** mit deutschem und englischem Namen, Munitionsklasse, Maximalgewicht, Tierstufe, Silber-/Gold-/Diamant-Schwellen, Great-One-Flag und Fellfarben (selten / sehr selten).
- **Live-Uhrzeit-Simulator** (00:00–24:00) mit Zeitraffer und Filter „Was ist gerade aktiv?“ – Trinken (blau), Fressen (grün), Ruhen (violett), inklusive primärer Trinkfenster.
- **Waffen & Munition**: Klassen 1–9 mit Zielarten, Taktik und durchsuchbarer Waffendatenbank inklusive Waffenbildern und Detailansicht.
- **Jagd-Assistent (Offline-KI)**: Chat in natürlicher Sprache, z. B. „Welche Waffe für Rothirsch?“, „Wo finde ich Elch?“, „Wann trinkt Wildschwein?“ oder „Was ist jetzt in Hirschfelden aktiv?“ – antwortet direkt aus den lokalen Daten, ohne Cloud.
- **Challenge-Duell (1 gegen 1 & mehr)**: 2–4 Spieler, frei wählbares oder zufällig gezogenes Reservat, Punktejagd oder Runden-Duell (Best of) mit automatisch geprüften Zielkarten (Diamant, Fellfarben, Trinkzeiten, Great One). Wertung aus Medaille, Klasse, Fellbonus und Artenvielfalt; Medaille automatisch über den eingegebenen Trophäen-Score. **LAN-Modus:** Die Desktop-App liefert das Spiel im Heimnetz aus (`http://<PC-IP>:5317/#/challenge`) – jeder Mitspieler trägt auf dem eigenen Handy/PC nur seine Erlegungen ein, der Host steuert Reservat und Runden.
- **Tastenkürzel**: PC-Standardbelegung von theHunter: COTW (Bewegung, Zielen, Werkzeuge, Geräte) plus alle Kürzel dieser App – durchsuchbar und nach Spiel/App filterbar.
- **Trophäen-Tracker**: Kills, Diamanten, Great Ones, Fellfarben, Notizen, Diamant-Checkliste, Suche und Filter.
- **Karten-Pins**: Zelte, Hochstände, Hotspots und eigene Pins pro Reservat – frei per Klick gesetzt.
- **Favoriten** für Tiere und Reservate.
- **Backup**: Export/Import aller persönlichen Daten als JSON.
- **Dark Mode**, responsives Layout, globale Suche mit `Ctrl + K` oder `/`, lokale Speicherung via `localStorage`.
- **PWA/offline**: Service Worker und Web-App-Manifest für die Installation im Browser.

## Entwicklung

```bash
npm install
npm run dev
```

Build und lokale Vorschau:

```bash
npm run build
npm run preview
```

Typecheck:

```bash
npm run typecheck
```

> Unter Windows PowerShell ggf. `npm.cmd` statt `npm` verwenden.

## Desktop-App (Windows)

Die App lässt sich als eigenständiges Windows-Programm bauen (Electron, vollständig offline):

```bash
npm run app        # baut und startet die Desktop-App
npm run dist:win   # erzeugt Installer und Portable-Version in release/
```

Ergebnisse:

- `release/TheHunter-Field-Guide-Setup-1.0.0.exe` – Installer mit Desktop- und Startmenü-Verknüpfung
- `release/TheHunter-Field-Guide-1.0.0-Portable.exe` – portable Einzeldatei, kein Setup nötig

Die Desktop-App speichert getrennt vom Browser. Vorhandene Browser-Daten vorher unter **Einstellungen → Daten & Backup** exportieren und in der Desktop-App importieren. Die EXE ist nicht signiert – Windows SmartScreen kann beim ersten Start nachfragen.

## Veröffentlichung (GitHub Pages & Releases)

Die Web-App wird kostenlos über **GitHub Pages** ausgeliefert (Branch `gh-pages`), die Windows-Downloads liegen als **Release-Assets** auf GitHub (zu groß fürs Git-Repo).

```bash
npm run build:pages   # baut dist/ für GitHub Pages (.nojekyll, ohne EXEs)
```

Danach den Inhalt von `dist/` auf den Branch `gh-pages` veröffentlichen. Für eine neue Version:

1. Version in `package.json` und `src/pages/DownloadPage.tsx` (`APP_VERSION`, `GITHUB_REPO`) anpassen.
2. `npm run dist:win` für neue EXEs, dann ein Release `v<version>` anlegen und beide EXEs anhängen.
3. `npm run build:pages` und `dist/` auf `gh-pages` pushen.

Supabase-Auth-Redirect-URLs: `http://localhost:5173/**`, `http://localhost:5318/callback`, `https://gioanel2011.github.io/thehunter-guide/**`.

## Karten & Bilder

Tierfotos, Waffenbilder und Reservatskarten liegen fertig unter `public/animals/`, `public/weapons/` und `public/maps/` (WebP). Die Zuordnung steht in der generierten Datei `src/data/media.ts`; im Service Worker werden alle Bilder beim Installieren mit zwischengespeichert.

Eigene Karte verwenden:

1. Bild nach `public/maps/<reservat-id>.webp` legen (oder als `.jpg` und in `src/data/reserves.ts` beim Reservat `mapFile: "<id>.jpg"` setzen).
2. Bei Bedarf die Karte im Reservat-Header, in der Kartenvorschau und im Pin-Bereich austauschen.
3. Im Production-Build einmal neu bauen (`npm run build`).

Für `torr`, `intisuyu` und `goodnight` gibt es (Stand jetzt) keine Wiki-Karte – dort greift automatisch die generierte Platzhalterkarte.

Hinweis: Das DLC **Alberta Hunting Preserve** heißt im Spiel **Askiy Ridge**. Die App führt es unter „Askiy Ridge“ und findet es über die Suche nach „Alberta“.

Bilder neu vom Community-Wiki laden (nur mit Internet):

```bash
node scripts/fetch-images.mjs          # fehlende Dateien ergänzen
node scripts/fetch-images.mjs --force  # alles neu laden
```

Verfügbare IDs: `hirschfelden`, `layton`, `medved`, `vurhonga`, `parque`, `yukon`, `cuatro`, `silverridge`, `teawaroa`, `rancho`, `mississippi`, `revontuli`, `newengland`, `emerald`, `sundarpatan`, `salzwiesen`, `askiy`, `torr`, `intisuyu`, `goodnight`.

## Daten bearbeiten

- `src/data/animals.ts` – Tierdaten (wird aus dem Community-Wiki generiert; Änderungen gehen beim nächsten Generatorlauf verloren).
- `src/data/media.ts` – Bildpfade (generiert von `scripts/fetch-images.mjs`).
- `src/data/reserves.ts` – Reservate, Beschreibungen, Tipps.
- `src/data/weapons.ts` – Waffen und Klassenratgeber.
- `src/lib/assistant.ts` – lokale Logik des Jagd-Assistenten (Tier-/Reservats-/Waffenerkennung und Antworten).
- `scripts/build-data.mjs` – Generator für `animals.ts` (deutsche Namen, Korrekturen, Great-One-Liste, Reservats-Roster).
- `scripts/fetch-images.mjs` – lädt Tierfotos und Karten aus dem Community-Wiki.

Trophäen-Scores, Gewichte und Fell-Wahrscheinlichkeiten sind **Community-Richtwerte** und können sich mit Patches ändern. Tierfotos und Karten stammen aus dem theHunter: COTW Community-Wiki (Fandom); alle Rechte liegen bei den jeweiligen Eigentümern. Die App steht in keiner offiziellen Verbindung zu Expansive Worlds.

## Datenschutz

Der Guide selbst funktioniert ohne Konto und ohne Server; persönliche Daten (Tracker, Favoriten, Pins, Einstellungen) bleiben lokal im Browser (`localStorage`, Präfix `cotw-guide:v1:`) bzw. in der Desktop-App. Regelmäßig über **Einstellungen → Daten & Backup** exportieren.

Optional – nur bei Anmeldung mit Discord (Supabase): gespeichert werden Discord-Name, Avatar, E-Mail, Freundesliste, Chatverlauf (serverseitig gefiltert) und Online-Lobbys; die Cloud-Sicherung spiegelt den lokalen Fortschritt ins Konto. Konten können in der App unter **Konto** gelöscht oder exportiert werden.
