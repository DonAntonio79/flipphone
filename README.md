# Flip Phone

Skateboard-Trickspiel für Android: Handy werfen oder mit den Fingern steuern, das Spiel erkennt den Trick.

## App herunterladen

**[Neueste Version laden](https://github.com/DonAntonio79/flipphone/releases/latest/download/FlipPhone.apk)**

Der Link bleibt immer gleich und lädt die neueste App, ohne Anmeldung.
Bitte nur über Bett oder Sofa werfen und mit Hülle.

## Aufbau

| Ordner | Inhalt |
|---|---|
| `app/src/main/assets/index.html` | Startseite und alle Spielarten außer dem Rennen |
| `app/src/main/assets/core.js` | Trick-Erkennung, Punkte, Kombos, Rennwertung. `server/core.js` ist eine Kopie, beides immer zusammen ändern |
| `app/src/main/assets/teile.js`, `schrift.css` | Board-Teile, 3D-Zeichnung und Schriften, von Spiel und Rennen genutzt |
| `app/src/main/assets/rennen/` | Das Rennen: Regeln und Computergegner in `regeln.js`, Online in `netz.js`, Strecke in `welt.js`, Ablauf in `spiel.js` |
| `app/src/main/assets/graffiti.css` | Gestaltung |
| `app/src/main/assets/sammlung.js`, `sammlung.css` | Sammelboards „Die Schrägen“ und ihre Bildschirme |
| `app/src/main/assets/bilder.js`, `bilder.css` | Profilfiguren, Comic-Motive für Boards und die Profilseite |
| `app/src/main/assets/stimme.js` | Aufnahmen für die Trickansage |
| `app/` | Android-Hülle, lässt sich in Android Studio öffnen |
| `server/` | Server für Online-Duelle und Online-Rennen, siehe `server/README.md` |
| `signiert/` | Die zuletzt veröffentlichte App |
| `lizenzen/` | Lizenzen der beiden Spielschriften. Die Ansage ist mit Kokoro-82M (Apache-2.0) erzeugt. |
| `tests/` | Prüft die Trick-Erkennung, die Fingeranleitung, Kombos, das Rennen und ob Server und Spiel gleich zählen |

## Neue Version veröffentlichen

1. In `app/build.gradle` `versionCode` um 1 erhöhen und `versionName` anpassen.
2. Pushen. GitHub prüft das Spiel und legt unter Releases einen Entwurf mit `FlipPhone-unsigniert.apk` an.
3. Diese APK mit dem Schlüssel von Flip Phone signieren:

       apksigner sign --ks flipphone.p12 --ks-pass file:passwort.txt --out FlipPhone.apk FlipPhone-unsigniert.apk

4. Die signierte Datei als `signiert/FlipPhone.apk` einchecken und pushen. GitHub prüft Signatur, Version und Inhalt und veröffentlicht sie. Der feste Link lädt danach die neue App.

Der Schlüssel liegt nicht in diesem Repository. Ohne ihn kann niemand Updates für die installierte App bauen.
