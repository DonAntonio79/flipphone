# Flip-Phone-Server

Gegnersuche, Punkte, Elo, Rangliste und Board-Einsatz für Online-Duelle.
Braucht nur Node 18 oder neuer, keine weiteren Pakete.

## Auf Railway starten

1. Neues Projekt aus diesem GitHub-Repository anlegen. Railway nimmt das `Dockerfile` im Hauptordner.
2. Ein Volume mit dem Pfad `/data` anhängen. Der Server findet es von selbst.
3. Unter Networking eine Domain erzeugen. Im Browser geöffnet meldet sie "Flip-Phone-Server läuft".

Ohne das Volume gehen Elo-Werte bei jedem Neustart verloren.
Nur eine Instanz laufen lassen, laufende Duelle liegen im Arbeitsspeicher.

## Lokal testen

    node server.js

## Rennen

`rennen.js` verbindet zwei Fahrer per WebSocket unter `/rennen`, per Code oder zufällig.
Jedes Handy rechnet sein eigenes Board. Der Server gibt Strecke und Startzeit vor,
entscheidet, wer zuerst auf einer Stange ist, und zählt am Ende Punkte und Vorsprung zusammen.
Rennen ändern die Elo nicht und werden nicht gespeichert.

## Was gespeichert wird

Zufällige Spieler-ID, verschlüsselter Zugangsschlüssel, Spielname aus einer festen
Liste, Elo, Siege und Niederlagen, offene Ergebnisse (samt gewonnenem Board).
Echte Namen oder E-Mail-Adressen gibt es nicht. Vor einer Veröffentlichung
gehört das in die Datenschutzerklärung.
