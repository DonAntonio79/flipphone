// server/core.js muss exakt dem Block <script id="core"> im Spiel entsprechen,
// sonst zählen App und Server die Punkte unterschiedlich.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'app/src/main/assets/index.html'), 'utf8');
const core = html.match(/<script id="core">([\s\S]*?)<\/script>/)[1].trim();
const server = fs.readFileSync(path.join(root, 'server/core.js'), 'utf8').trim();
if (core !== server) {
  console.error('server/core.js und der core-Block in index.html sind verschieden.');
  process.exit(1);
}
console.log('server/core.js passt zum Spiel.');
