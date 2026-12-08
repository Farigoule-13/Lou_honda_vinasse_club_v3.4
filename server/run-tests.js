/* =========================================================
 * RUN TESTS — Lance les tests du navigateur (js/tests) ET les
 * tests du serveur (server/tests), dans Node.
 *   npm test            (ou : node run-tests.js Scoring)
 * ========================================================= */
const fs = require('fs');
const path = require('path');
const { createFileStorage } = require('./lib/file-storage');
const { loadCore, ROOT } = require('./lib/load-core');

const browserTests = fs.readdirSync(path.join(ROOT, 'js', 'tests'))
  .filter(f => f.endsWith('.test.js')).sort().map(f => `js/tests/${f}`);

const LHVC = loadCore({
  storage: createFileStorage(null),               // en mémoire : aucune trace sur disque
  testMode: true,
  extra: ['js/dev/testkit.js', 'js/dev/fixtures.js', 'js/dev/debug.js', 'js/dev/simulator.js', ...browserTests],
});

fs.readdirSync(path.join(__dirname, 'tests'))
  .filter(f => f.endsWith('.test.js')).sort()
  .forEach(f => require(path.join(__dirname, 'tests', f))(LHVC));

const results = LHVC.Test.run({ filter: process.argv[2] || '' });
const failed = results.filter(r => !r.ok);
failed.forEach(r => console.log(`❌ ${r.suite} › ${r.test}\n   ${r.error}`));
console.log(failed.length ? `\n${failed.length} test(s) en échec.` : `\n✅ ${results.length}/${results.length} tests réussis.`);
process.exitCode = failed.length ? 1 : 0;
