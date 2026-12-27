# Baut nur den Duell-Server. Railway findet diese Datei automatisch.
FROM node:22-alpine
WORKDIR /srv
COPY server/ ./
CMD ["node", "server.js"]
