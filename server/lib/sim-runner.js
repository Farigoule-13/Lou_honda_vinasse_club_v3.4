/* =========================================================
 * SIM-RUNNER — Lance tools/simulations.js dans un PROCESSUS À PART
 * (le simulateur utilise son propre état en mémoire : il ne doit
 * jamais tourner dans le processus qui garde la vraie soirée).
 * Une seule série à la fois ; renvoie le rapport HTML.
 * ========================================================= */
const path = require('path');
const { execFile } = require('child_process');

const SCRIPT = path.join(__dirname, '..', 'tools', 'simulations.js');
const MAX_RUNS = 5000;
let busy = false;

function clampRuns(n) { const x = parseInt(n, 10); return Number.isFinite(x) ? Math.min(MAX_RUNS, Math.max(10, x)) : 1000; }

function runSimulations({ n = 1000, min, max, seed } = {}) {
  if (busy) return Promise.reject(new Error('Une série de simulations est déjà en cours, patiente un peu.'));
  busy = true;
  const args = [SCRIPT, '--stdout', '--n', String(clampRuns(n))];
  if (min != null) args.push('--min', String(min));
  if (max != null) args.push('--max', String(max));
  if (seed != null && seed !== '') args.push('--seed', String(seed));
  return new Promise((resolve, reject) => {
    execFile(process.execPath, args, { maxBuffer: 20 * 1024 * 1024, timeout: 180000, windowsHide: true }, (err, stdout, stderr) => {
      busy = false;
      if (err) return reject(new Error(`Simulations impossibles : ${(stderr || err.message).toString().split('\n')[0]}`));
      resolve(stdout.toString());
    });
  });
}

module.exports = { runSimulations, clampRuns, MAX_RUNS, isBusy: () => busy };
