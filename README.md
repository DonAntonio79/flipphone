# Flip Phone

Skateboard-Trickspiel für Android: Handy werfen oder mit den Fingern steuern, das Spiel erkennt den Trick.

## App herunterladen

**[Neueste Version laden](https://github.com/DonAntonio79/flipphone/releases/latest/download/FlipPhone.apk)**

Der Link bleibt immer gleich und lädt die neueste App, ohne Anmeldung.
Bitte nur über Bett oder Sofa werfen und mit Hülle.

## Aufbau

| Ordner | Inhalt |
|---|---|
| `app/src/main/assets/index.html` | Das ganze Spiel |
| `app/` | Android-Hülle, lässt sich in Android Studio öffnen |
| `server/` | Server für Online-Duelle, siehe `server/README.md` |
| `tests/` | Prüft die Trick-Erkennung und ob Server und Spiel gleich zählen |

`server/core.js` ist eine Kopie des Blocks `<script id="core">` aus dem Spiel. Beides immer zusammen ändern.

## Neue Version veröffentlichen

1. In `app/build.gradle` `versionCode` um 1 erhöhen und `versionName` anpassen.
2. Pushen. GitHub prüft das Spiel und baut eine unsignierte APK.
3. Die APK mit dem Schlüssel von Flip Phone signieren und als Release-Datei `FlipPhone.apk` hochladen.

Der Schlüssel liegt nicht in diesem Repository. Ohne ihn kann niemand Updates für die installierte App bauen.
