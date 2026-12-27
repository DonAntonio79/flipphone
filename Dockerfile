# Baut nur den Server von König K.O. Railway findet diese Datei automatisch.
FROM oven/bun:1-alpine
WORKDIR /srv
COPY . .
CMD ["bun", "server.tsx"]
