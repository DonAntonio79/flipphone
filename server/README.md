# Flip-Phone-Server

Gegnersuche, Punkte, Elo, Rangliste und Board-Einsatz für Online-Duelle.
Braucht nur Node 18 oder neuer, keine weiteren Pakete.

## Auf Railway starten (PC, Terminal in diesem Ordner)

    npm i -g @railway/cli
    railway login
    railway init
    railway up
    railway volume add --mount-path /data
    railway variable set DATA_DIR=/data
    railway domain

Der letzte Befehl zeigt die Adresse (https://...). Im Browser geöffnet meldet sie
"Flip-Phone-Server läuft". Diese Adresse im Spiel eintragen:
Menü (drei Striche) > Online-Server.

Ohne das Volume gehen Elo-Werte bei jedem Neustart verloren.
Nur eine Instanz laufen lassen, laufende Duelle liegen im Arbeitsspeicher.

## Lokal testen

    node server.js

## Was gespeichert wird

Zufällige Spieler-ID, verschlüsselter Zugangsschlüssel, Spielname aus einer festen
Liste, Elo, Siege und Niederlagen, offene Ergebnisse (samt gewonnenem Board).
Echte Namen oder E-Mail-Adressen gibt es nicht. Vor einer Veröffentlichung
gehört das in die Datenschutzerklärung.
