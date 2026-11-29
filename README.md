<p align="center">
  <img src="branding/readme-logo.png" alt="edo mehrarbeit-nrw" width="240" />
</p>

# edoMehrarbeitNRW

Erfassung von Mehrarbeit (Lehrkräfte NRW) und Ausfüllen der LBV-Änderungsmitteilung
„Mehrarbeitsvergütung für Lehrkräfte“ (LBV(A/Bes)23, Abschnitt A).

**Optional:** Zusätzlich lässt sich der „Nachweis über geleistete Mehrarbeit im Schuldienst“
(Anlage 1 zu BASS 21-22 Nr. 21) als PDF erzeugen. Das ist nur nötig, wenn Schule oder Land diesen
Nachweis verlangen. Für die LBV-Änderungsmitteilung wird er nicht gebraucht; die App funktioniert
auch ohne ihn.

Reine Client-SPA (SvelteKit + Svelte 5 + TypeScript): Daten bleiben standardmäßig im Browser; optional sind Sicherungen in Google Drive möglich.

Aktueller Stand: **0.1.0** – erste veröffentlichte Version. Rückmeldungen aus dem Alltag sind
willkommen; bitte erzeugte PDFs vor dem Einreichen prüfen.

Die leere Formularvorlage wird nicht mitverteilt, sondern beim Start online geladen (siehe
[Formularvorlage](#formularvorlage)).

Voraussetzung: **Node.js 24** (mit nvm: `nvm use`). `.npmrc` erzwingt die in
`package.json` angegebene Node-Version.

```sh
npm ci
npm run dev      # http://localhost:5173 (Port per DEV_PORT in .env änderbar)
npm run check    # TypeScript-/Svelte-Prüfung
npm run lint     # Formatierung prüfen
npm run format   # Prettier
npm run licenses:md # Lizenzen aller Abhängigkeiten → THIRD-PARTY-LICENSES.md (eingecheckt, bei neuen Abhängigkeiten aktualisieren)
npm run licenses # Lizenzen aller Abhängigkeiten → static/THIRD-PARTY-LICENSES.txt (läuft vor dev/build automatisch); die App verlinkt die Datei in der Sidebar und im Info-Tab
npm run clean     # erzeugte Dateien löschen (build/, .svelte-kit/, Lizenzdateien, Archive)
npm run clean:all # zusätzlich node_modules (danach npm ci)
npm run build    # Ausgabe in build/ – läuft unter jedem Pfad, kein Server-Fallback nötig
```

Die App nutzt einen Hash-Router (`#/month/…`) und relative Pfade in `build/index.html`
(`scripts/relative-base.mjs`). Derselbe Build – auch das ZIP/tar.gz aus dem GitHub-Release – läuft
deshalb unter der Domain-Wurzel genauso wie in einem Unterverzeichnis (z. B.
`https://example.org/edo-mehrarbeit-nrw/`); ein Server-Fallback auf `index.html` ist nicht nötig.
Der Server muss nur `index.html` unter dem Verzeichnis ausliefern.

## Rechtliche Seiten

`legal/privacy.html`, `legal/impress.html` und `legal/terms.html` sind Vorlagen. Beim Build (und im
Dev-Server) entstehen daraus `/privacy.html`, `/impress.html` und `/terms.html`; die Platzhalter
kommen aus `EDO_LEGAL_*` in `.env` (Vorlage: `example.env`). Fehlen Pflichtwerte (Name, Anschrift, E-Mail), werden die Seiten übersprungen. Der
GitHub-Release enthält sie bewusst nicht: Wer selbst baut, trägt seine eigenen Angaben in `.env` ein.

## Struktur

- `src/routes/+layout.svelte` – Sidebar: Neue Erklärung, Verlauf, Neuer Monat, Monate,
  Neuer Stundenplan, Stundenpläne, Einstellungen
- `src/routes/month/[id]/+page.svelte` – Stunden + Merkmal „V“ eines Monats, Tagesnachweis
  (`src/lib/MonthDays.svelte`, `src/lib/days.ts`) wie Anlage 1 zu BASS 21-22 Nr. 21 (optional)
- `src/routes/schedule/[id]/+page.svelte` – Stundenplan: Sollstunden Mo–Fr zum Schnellausfüllen
- `src/routes/declaration/[id]/+page.svelte` – bis zu 6 Monate wählen, Vorschau, Download
- `src/lib/types.ts` – Datenmodell (Profile, Month, Declaration)
- `src/lib/store.svelte.ts` – Zustand, localStorage, JSON-Import
- `src/lib/backup.ts` – JSON-Sicherung herunterladen/einlesen (Einstellungen)
- `src/lib/prefill.ts` – Stammdaten aus dem Link-Hash bzw. `.env`
- `src/lib/ProfileFields.svelte` – Stammdaten-Felder (Einstellungen und Erklärung)
- `src/lib/lbv23.ts` – befüllt das Formular (ohne Browser-Abhängigkeiten, in Node testbar)
- `src/lib/info.ts`, `src/lib/InfoCarousel.svelte` – Hinweise aus `static/info.json`
- `src/lib/form.ts`, `src/lib/template.svelte.ts` – Herkunft und Laden der Formularvorlage
- `src/lib/pdf.ts` – erzeugt das ausgefüllte PDF
- `src/lib/anlage1.ts` – Nachweis nach Anlage 1 zu BASS 21-22 Nr. 21: ausfüllbares PDF erzeugen
  und befüllen; `npm run anlage1` schreibt das leere Formular nach `static/anlage1.pdf`
- `src/lib/SettingsDialog.svelte` – Stammdaten, Speichern an/aus

## Datenmodell (localStorage `mehrarbeit-data`)

```json
{
  "profile": {
    "clerk": "",
    "office": "",
    "fileNumber": "",
    "email": "",
    "phone": "",
    "lbvNumber": "",
    "schoolNumber": "",
    "minutesPerLesson": 45,
    "lastName": "",
    "firstName": "",
    "birthDate": "YYYY-MM-DD",
    "rateKey": 4,
    "otherSchools": 0
  },
  "months": [{ "id": "…", "month": "2026-01", "hours": 5, "belowThreshold": false }],
  "declarations": [{ "id": "…", "date": "2026-09-29", "monthIds": ["…"], "remarks": "" }]
}
```

Ist Speichern abgeschaltet, wird `mehrarbeit-data` gelöscht und nur `mehrarbeit-persist = "false"` abgelegt.

## PDF-Felder

| Formularfeld                                        | Wert                                                                   |
| --------------------------------------------------- | ---------------------------------------------------------------------- |
| `FeldA_Input{1-6}.1`                                | `MMJJ#SSS#K` – Monat, Jahr (2-stellig), Stunden (3-stellig), Schlüssel |
| `FeldA_Input{1-6}.2`                                | `V` wenn `belowThreshold`                                              |
| `Aktenzeichen`, `E-Mail-Adresse`                    | `fileNumber`, `email`                                                  |
| `LBV_Bemerkungen`                                   | `remarks` der Erklärung                                                |
| `Dienststelle`, `E-Mail-Adresse`, `LBV_Bemerkungen` | Schriftgröße wird automatisch verkleinert, bis der Text passt          |
| `LBV_Stundentaktung`                                | Minuten × 100, 5-stellig (45 → `04500`)                                |
| `LBV_Checkbox_Ja/Nein`, `LBV_Anzahl_Schulen`        | aus `otherSchools`                                                     |

## Formularvorlage

Die leere Vorlage LBV(A/Bes)23 kommt von der Bezirksregierung Arnsberg:
<https://www.bra.nrw.de/system/files/media/document/file/lbva_23_2019_02.pdf>

Der Server dort erlaubt keine Browser-Abrufe von fremden Seiten (kein CORS). Die App lädt die
Vorlage deshalb über den Pfad `/vorlage/lbva23.pdf` der eigenen Seite, den der Webserver
weiterleitet. Dabei geht nur die Anfrage nach der leeren Vorlage an den Server – keine Daten.

- **Entwicklung / `npm run preview`:** leitet Vite weiter (`vite.config.ts`).
- **Produktion (nginx):**

  ```nginx
  location = /vorlage/lbva23.pdf {
    proxy_pass https://www.bra.nrw.de/system/files/media/document/file/lbva_23_2019_02.pdf;
    proxy_set_header Host www.bra.nrw.de;
    proxy_ssl_server_name on;
  }
  ```

Der Pfad lässt sich ohne neuen Build in `config.json` (im Build-Ordner) ändern – relativ zur App
oder als volle Adresse eines Servers, der CORS erlaubt:

```json
{
  "vorlage": "vorlage/lbva23.pdf",
  "quelle": "https://www.bra.nrw.de/system/files/media/document/file/lbva_23_2019_02.pdf"
}
```

`quelle` ist nur die Adresse, die in den Einstellungen angezeigt wird. Ändert sich das PDF beim
Land, genügt es, `proxy_pass` in nginx und `quelle` anzupassen.

Bei Hosting in einem Unterverzeichnis liegt der Proxy-Pfad entsprechend darunter, z. B.
`location = /edo-mehrarbeit-nrw/vorlage/lbva23.pdf`.

Die App lädt die Vorlage beim Start im Hintergrund und prüft, ob alle benötigten Formularfelder
vorhanden sind. „Prüfen“ in den Einstellungen lädt sie neu. Ohne Weiterleitung (z. B. auf GitHub
Pages) kann kein PDF erzeugt werden.

## Stammdaten per Link vorbelegen

Die App übernimmt Stammdaten aus dem **Hash** der Adresse, öffnet danach die Einstellungen und
entfernt den Hash aus der Adresszeile. Der Hash-Teil wird vom Browser nie an den Server
geschickt – anders als Query-Parameter (`?…`).

```
https://…/#/?schulnummer=196721&bearbeiter=Herr+Mustermann&dienststelle=Zeile+1%0AZeile+2
```

| Parameter                                                        | Feld                                                                              |
| ---------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `bearbeiter`, `dienststelle`, `telefon`, `email`, `aktenzeichen` | Bearbeiter, Dienststelle (Zeilenumbruch = `%0A`), Durchwahl, E-Mail, Aktenzeichen |
| `schulnummer`, `lbv_personalnummer`                              | Schulnummer, LBV-Personalnummer                                                   |
| `nachname`, `vorname`, `geburtsdatum`                            | Name, Vorname, Geburtsdatum (`YYYY-MM-DD`)                                        |
| `minuten_je_stunde`, `schluessel`, `weitere_schulen`             | Taktung, Schlüssel 1–4, Anzahl weiterer Schulen                                   |

**Entwicklung:** Dieselben Namen in Großbuchstaben in `.env` eintragen (mehrzeilige Werte in
`"…"`). `npm run dev` gibt dann zusätzlich einen fertigen Link „Mit .env-Daten“ aus. Die Werte
landen nicht im Build.

```sh
SCHULNUMMER=123456
DIENSTSTELLE="Musterschule
Musterstraße 1
12345 Musterstadt"
```

## Hinweise auf der Startseite (`static/info.json`)

Einträge aus `static/info.json` erscheinen oben auf der Startseite, neueste zuerst, und wechseln
alle 8 Sekunden (Pause bei Maus/Fokus und bei „Bewegung reduzieren“). Die Datei wird zur
Laufzeit geladen – sie lässt sich auf dem Server austauschen, ohne neu zu bauen. Fehlt sie oder
ist die Liste leer, wird nichts angezeigt.

```json
[
  {
    "title": "Abgabefrist Oktober",
    "date": "2026-09-28",
    "body": "<p>Bitte bis zum <strong>10.10.</strong> einreichen.</p>"
  }
]
```

`body` ist HTML und wird **ungefiltert** eingefügt – nur selbst gepflegte Inhalte eintragen.

## Release

Der Workflow `.github/workflows/release.yml` startet automatisch nur beim Push eines **neuen
`v*`-Tags**, außerdem auf manuellen Aufruf. Branch-Pushes und Pull Requests starten ihn nicht.
Alle Läufe verwenden **Node.js 24** und prüfen Formatierung, TypeScript/Svelte und den Build.

1. Version samt Lockfile erhöhen, z. B. `npm version minor --no-git-tag-version`.
   Für eine Vorabversion: `npm version 0.1.0-beta.1 --no-git-tag-version`.
2. Änderungen prüfen und `npm run commit-version` ausführen. Das Skript nimmt **alle
   Änderungen** mit `git add .` auf, committet sie mit der Version als Nachricht, erstellt einen
   annotierten Tag (Editor für den Release-Text) und pusht Commit und Tag nach `origin`.
3. Die Action prüft, dass Tag, `package.json` und `package-lock.json` zusammenpassen, und
   veröffentlicht `edo-mehrarbeit-nrw-vX.Y.Z.zip` und `.tar.gz` mit dem Inhalt von `build/`.
   Der Text eines annotierten Tags ergänzt die automatisch generierten Release-Notizen.

Versionen mit einem Bindestrich werden als **Prerelease** markiert, z. B. `v0.1.0-beta.1`.
Versionen ohne Bindestrich, z. B. `v0.1.0`, werden reguläre Releases.

**Manuell:** Unter Actions → Release → Run workflow im Feld `tag` einen vorhandenen Tag
angeben. Gebaut wird der Stand dieses Tags. Der Lauf veröffentlicht ebenfalls ein echtes
Release bzw. aktualisiert dessen Dateien, falls es schon existiert. Der Workflow muss für
den manuellen Start auf dem Default-Branch vorhanden sein.

## Lizenz

[MIT](LICENSE). Das LBV-Formular unterliegt nicht dieser Lizenz und wird nicht mitverteilt.

## Installierbare App (Offline)

`src/service-worker.ts` cacht die App-Dateien beim ersten Besuch, `static/manifest.webmanifest`
macht sie installierbar („Zur Startseite hinzufügen“). Danach startet die App auch ohne Netz.
App-Dateien kommen aus dem Cache, Startseite, Formularvorlage und Rechtliches zuerst aus dem
Netz (Cache als Rückfall); `config.json` und `info.json` werden nie vorab gecacht. Fremde Server
(Google) laufen nie über den Cache. Neue Versionen meldet die App mit „Neu laden“. Der Service
Worker gilt nur im Build, nicht im Dev-Server.

## Google Drive als Online-Speicher

Unter **Einstellungen → Online-Speicher: Google Drive** zuerst die Anmeldung laden und
anschließend mit Google verbinden. „In Google Drive sichern“ speichert alle Stammdaten,
Monate samt Tagesnachweisen, Stundenpläne und Erklärungen als JSON im App-Ordner
**edoMehrarbeitNRW**. Jede Sicherung erhält eine neue Datei. Vorhandene Sicherungen lassen
sich auswählen und nach Bestätigung laden (ersetzt die aktuellen App-Daten).
PDFs werden weiterhin aus diesen Daten erzeugt, nicht zusätzlich hochgeladen.
Es gibt keinen automatischen Abgleich; die lokale Speicheroption ist unabhängig davon.

Konfiguration für Entwicklung und Build in `.env`:

```sh
EDO_GOOGLE_CLIENT_ID=deine-client-id.apps.googleusercontent.com
```

Nur die öffentliche Client-ID wird in den Build übernommen. `EDO_GOOGLE_CLIENT_SECRET`
wird für diese reine Browser-App nicht verwendet und nicht eingebunden. Alternativ kann
`googleClientId` in `static/config.json` bzw. der ausgelieferten `config.json` gesetzt werden;
ein nicht leerer Wert überschreibt die Build-Konfiguration. Bei CI-Builds die Client-ID als
Umgebungsvariable bereitstellen oder anschließend die ausgelieferte Konfiguration ergänzen.

Im zugehörigen Google-Cloud-Projekt:

1. Google Drive API aktivieren und den OAuth-Zustimmungsbildschirm konfigurieren.
2. OAuth-Client vom Typ **Webanwendung** verwenden; unter autorisierten JavaScript-Quellen
   die tatsächlichen Origins eintragen, z. B. `http://localhost:5173` sowie die produktive
   HTTPS-Origin (ohne Unterpfad, auch bei Hosting in einem Unterverzeichnis).
3. Im Testmodus die verwendeten Google-Konten als Testnutzer freischalten.

Die App fordert ausschließlich `drive.file` an und erkennt ihre Ordner und Sicherungen über
App-Metadaten. Das Zugriffstoken liegt nur im `sessionStorage` (Browser-Sitzung): ein
Neuladen übersteht es, nach Ablauf oder Schließen des Tabs ist eine erneute Anmeldung nötig.
Das angemeldete Konto (Name, Foto) steht in der Sidebar über den Einstellungen; die E-Mail
des zuletzt verbundenen Kontos merkt sich die App lokal, damit „Verbinden“ ohne erneute
Kontoauswahl klappt. „Trennen“ bzw. „Abmelden“ beendet die lokale Verbindung; Dateien
bleiben in Drive. Eine erteilte Freigabe kann zusätzlich im Google-Konto widerrufen werden.

Technische Grundlage: [Google Identity Services Token-Modell](https://developers.google.com/identity/oauth2/web/guides/use-token-model)
und [Drive-Ordner](https://developers.google.com/workspace/drive/api/guides/folder).
