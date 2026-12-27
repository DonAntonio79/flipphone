// server/core.js muss exakt app/src/main/assets/core.js entsprechen,
// sonst zählen App und Server die Punkte unterschiedlich.
const fs = require('fs'), root = __dirname + '/../';
if (fs.readFileSync(root + 'app/src/main/assets/core.js', 'utf8') !== fs.readFileSync(root + 'server/core.js', 'utf8')) {
  console.error('server/core.js und assets/core.js sind verschieden.');
  process.exit(1);
}
console.log('server/core.js passt zum Spiel.');
