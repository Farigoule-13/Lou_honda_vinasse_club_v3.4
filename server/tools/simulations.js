#!/usr/bin/env node
/* =========================================================
 * SIMULATIONS — Joue des centaines de soirées imaginaires avec
 * les vraies règles du club, puis écrit un rapport HTML.
 *
 *   node tools/simulations.js                 (1000 soirées)
 *   node tools/simulations.js --n 5000        (plus précis, plus long)
 *   node tools/simulations.js --n 500 --seed 7 --min 6 --max 12
 *   node tools/simulations.js --stdout        (HTML sur la sortie standard,
 *                                              utilisé par le serveur)
 *
 * Le rapport est enregistré dans  rapports/simulations_AAAA-MM-JJ_HHhMM.html
 * La vraie soirée n'est jamais touchée (stockage en mémoire).
 * ========================================================= */
const fs = require('fs');
const path = require('path');
const { createFileStorage } = require('../lib/file-storage');
const { loadCore, ROOT } = require('../lib/load-core');
const { runMany } = require('../lib/sim-stats');
const { renderReport } = require('../lib/sim-report');

function arg(name, def) {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 && process.argv[i + 1] !== undefined ? process.argv[i + 1] : def;
}
const clampInt = (v, lo, hi, def) => { const n = parseInt(v, 10); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : def; };

const runs = clampInt(arg('n', 1000), 10, 20000, 1000);
const minMembers = clampInt(arg('min', 6), 3, 20, 6);
const maxMembers = Math.max(minMembers, clampInt(arg('max', 12), 3, 20, 12));
const seed = clampInt(arg('seed', Date.now() % 100000), 0, 1e9, 1);
const toStdout = process.argv.includes('--stdout');

const LHVC = loadCore({
  storage: createFileStorage(null),               // en mémoire
  testMode: true,
  extra: ['js/dev/debug.js', 'js/dev/simulator.js'],
});

const log = (...a) => { if (!toStdout) console.log(...a); };
log(`🍷 Lou Honda Vinasse Club — ${runs} soirées simulées (${minMembers} à ${maxMembers} joueurs)…`);
const stats = runMany(LHVC, {
  runs, minMembers, maxMembers, seed,
  onProgress: (i, n) => { if (i % Math.max(100, Math.round(n / 10 / 100) * 100) === 0) log(`   … ${i}/${n}`); },
});
const version = (() => { try { return fs.readFileSync(path.join(ROOT, 'VERSION'), 'utf8').trim(); } catch { return '?'; } })();
const html = renderReport(stats, LHVC.Config, { version });

if (toStdout) {
  process.stdout.write(html);
} else {
  const dir = path.join(ROOT, 'rapports');
  fs.mkdirSync(dir, { recursive: true });
  const d = new Date(), p = n => String(n).padStart(2, '0');
  const file = path.join(dir, `simulations_${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}_${p(d.getHours())}h${p(d.getMinutes())}.html`);
  fs.writeFileSync(file, html);
  log(`✅ Terminé en ${stats.meta.seconds.toFixed(1)} s.`);
  log(`📊 Rapport : ${file}`);
  log('   (ouvre-le dans ton navigateur)');
}
