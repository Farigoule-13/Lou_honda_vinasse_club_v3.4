#!/usr/bin/env node
/* =========================================================
 * BUILD SITE — Prépare le dossier `docs/` (le site du club pour GitHub Pages).
 * Copie les fiches et la base du SAVIM, la géographie et le calcul des bonus,
 * et écrit `site/data/regles.js` à partir de js/config.js SANS le code animateur.
 *
 *   node tools/build_site.js           (depuis la racine du projet)
 *
 * À relancer après avoir changé une règle dans js/config.js ou les fiches.
 * Le même dossier est servi par le jeu (adresse /club/) et publié sur GitHub Pages (dossier /docs).
 * Ensuite : déposer le dossier docs/ sur GitHub (voir docs/PUBLIER_SUR_GITHUB.md).
 * ========================================================= */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const SITE = path.join(ROOT, 'docs');
const cp = (from, to) => {
  fs.mkdirSync(path.dirname(path.join(SITE, to)), { recursive: true });
  fs.copyFileSync(path.join(ROOT, from), path.join(SITE, to));
};

cp('public/salon/data/fiches.js', 'data/fiches.js');
cp('public/salon/data/exposants.js', 'data/exposants.js');
cp('js/geo.js', 'data/geo.js');
cp('js/scoring.js', 'data/scoring.js');
cp('public/salon/vendor/jsQR.js', 'vendor/jsQR.js');
cp('public/salon/vendor/jsQR-LICENCE-Apache-2.0.txt', 'vendor/jsQR-LICENCE-Apache-2.0.txt');
cp('public/img/logo.jpg', 'img/logo.jpg');
cp('public/img/favicon.png', 'img/favicon.png');
cp('public/img/icon-192.png', 'img/icon-192.png');
cp('public/img/icon-512.png', 'img/icon-512.png');

// Les règles chiffrées, sans le code animateur (le site est PUBLIC)
global.window = global;
require(path.join(ROOT, 'js/config.js'));
const { ADMIN_PIN, TEST_MODE, STORAGE_KEYS, ...rules } = window.LHVC.Config;   // seulement les règles du jeu
const version = fs.readFileSync(path.join(ROOT, 'VERSION'), 'utf8').trim();
fs.writeFileSync(path.join(SITE, 'data/regles.js'),
  `/* Règles du club, générées depuis js/config.js par tools/build_site.js (v${version}).\n` +
  ` * Le code animateur n'est volontairement PAS copié : ce site est public. */\n` +
  `window.LHVC = window.LHVC || {};\nLHVC.VERSION = ${JSON.stringify(version)};\n` +
  `LHVC.Config = Object.freeze(${JSON.stringify(rules, null, 2)});\n`);

console.log(`✅ docs/ prêt (v${version}) : ${fs.readdirSync(SITE).length} éléments. Le jeu le sert sur /club/ ; pour GitHub, déposez le dossier docs.`);
