/* =========================================================
 * LOAD CORE — Charge les fichiers js/ du navigateur dans Node,
 * SANS les modifier : on simule "window" et "localStorage".
 * ========================================================= */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..', '..');
const CORE = ['js/config.js', 'js/geo.js', 'js/stats.js', 'js/storage.js',
              'js/state.js', 'js/scoring.js', 'js/rankings.js'];

function loadCore({ storage, testMode = false, extra = [] }) {
  globalThis.window = globalThis;
  globalThis.LHVC_TEST_MODE = testMode;
  globalThis.localStorage = storage;
  delete globalThis.LHVC;
  for (const rel of [...CORE, ...extra]) {
    const file = path.join(ROOT, rel);
    vm.runInThisContext(fs.readFileSync(file, 'utf8'), { filename: file });
  }
  return globalThis.LHVC;
}

module.exports = { loadCore, ROOT };
