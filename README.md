# König K.O.

Chaos-Schach mit Helden, König-HP und Doppelzügen. Dieser Zweig ist unabhängig von Flip Phone.

- `site/` – das ganze Spiel (läuft im Browser und in der Android-App)
- `site/engine.js` – alle Regeln, benutzt von App, Bot und Server
- `server.tsx` – Online-Server: Elo, Rangliste, Räume mit Code (Bun, SQLite unter `RAILWAY_VOLUME_MOUNT_PATH`)
- `app/` – Android-Hülle. Der Schlüssel zum Signieren liegt absichtlich nicht hier.
