/* =========================================================
 * SERVER — Serveur HTTP du club. AUCUNE dépendance : seul
 * Node.js (version 18 ou plus) est nécessaire.
 *   npm start          (ou double-clic sur LANCER_SERVEUR.bat)
 * Variables optionnelles : PORT, LHVC_ADMIN_PIN, LHVC_MODE (savim | android),
 *   LHVC_DATA (dossier des données, par défaut server/data ; ex. data-test pour un essai)
 * ========================================================= */
const http = require('http');
const fs = require('fs');
const path = require('path');

const { createFileStorage, createJsonFile } = require('./lib/file-storage');
const { loadCore, ROOT } = require('./lib/load-core');
const { createAuth } = require('./lib/auth');
const { createSettings } = require('./lib/settings');
const { createTickets } = require('./lib/tickets');
const { createBackups } = require('./lib/backup');
const { createApi } = require('./lib/api');
const { resolveStatic } = require('./lib/static');
const net = require('./lib/network');
const { runSimulations } = require('./lib/sim-runner');
const { createSalon } = require('./lib/salon');

const PORT = Number(process.env.PORT) || 3000;
const { isSavim, applyDefaults } = require('./lib/savim');
const { isAndroid, applyAndroidDefaults } = require('./lib/android');
const MODE = isSavim() ? 'savim' : isAndroid() ? 'android' : 'pc';
const DATA = process.env.LHVC_DATA ? path.resolve(__dirname, process.env.LHVC_DATA) : path.join(__dirname, 'data');

const LHVC = loadCore({ storage: createFileStorage(path.join(DATA, 'storage.json')) });
const settings = createSettings(path.join(DATA, 'settings.json'));
const api = createApi({
  LHVC, settings,
  auth: createAuth(path.join(DATA, 'auth.json')),
  tickets: createTickets(path.join(DATA, 'tickets.json')),
  runtime: createJsonFile(path.join(DATA, 'runtime.json'), { revealStep: 0, nextAt: null, started: false, late: [], sealed: {} }),
  network: { hosts: () => net.lanInterfaces(), pickHost: st => net.pickHost(st), port: PORT },
  backups: createBackups(path.join(DATA, 'sauvegardes')),
  mode: MODE,
});
const backupsDir = path.join(DATA, 'sauvegardes');
// Mode SAVIM : votes du salon (appli /salon, hors connexion puis synchronisée)
const C = LHVC.Config || {};
const salon = createSalon(path.join(DATA, 'salon.json'), { adminPin: process.env.LHVC_ADMIN_PIN ?? C.ADMIN_PIN });
// Au démarrage : photo de l'état retrouvé (utile après un plantage)
if (Object.keys(LHVC.State.get().members).length) createBackups(backupsDir).write(api.collect(), 'demarrage');

/* ---------- Utilitaires HTTP ---------- */
function send(res, status, body, type = 'application/json; charset=utf-8', extra = {}) {
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...extra });
  res.end(Buffer.isBuffer(body) || typeof body === 'string' ? body : JSON.stringify(body));
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    const chunks = []; let size = 0;                 // on assemble les octets AVANT de décoder : un « é » coupé entre
    req.on('data', chunk => {                        // deux paquets (gros fichier de sauvegarde) n'est plus abîmé
      chunks.push(chunk); size += chunk.length;
      if (size > 5_000_000) { reject(new Error('Requête trop volumineuse')); req.destroy(); }
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      try { resolve(raw ? JSON.parse(raw) : {}); } catch { reject(new Error('JSON invalide')); }
    });
    req.on('error', reject);
  });
}

function serveStatic(res, urlPath) {
  const hit = resolveStatic(ROOT, urlPath);
  if (!hit) return send(res, 404, 'Introuvable', 'text/plain; charset=utf-8');
  fs.readFile(hit.file, (err, buf) => (err
    ? send(res, 404, 'Introuvable', 'text/plain; charset=utf-8')
    : send(res, 200, buf, hit.type)));
}

/* ---------- Routage principal ---------- */
const server = http.createServer(async (req, res) => {
  let url;
  try { url = new URL(req.url, 'http://x'); } catch { return send(res, 400, 'URL invalide', 'text/plain; charset=utf-8'); }
  const p = url.pathname;
  try {
    if (p === '/api/admin/simulations' && req.method === 'POST') {    // long calcul : traité à part, dans un autre processus
      const body = await readJson(req);
      const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '') || null;
      if (!api.isAdminToken(token)) return send(res, 401, { ok: false, error: 'Accès animateur requis.' });
      const t0 = Date.now();
      try {
        const html = await runSimulations({ n: body.n, seed: body.seed });
        console.log(`${new Date().toLocaleTimeString('fr-FR')}  📊 ${body.n} simulations → rapport prêt (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
        return send(res, 200, html, 'text/html; charset=utf-8');
      } catch (e) { return send(res, 409, { ok: false, error: e.message }); }
    }
    if (p.startsWith('/api/salon/')) {
      // CORS ouvert : la version HTTPS hors connexion de l'appli peut aussi joindre le serveur quand le navigateur l'autorise
      const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type, Authorization', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS' };
      if (req.method === 'OPTIONS') return send(res, 204, '', 'text/plain', cors);
      const body = req.method === 'POST' ? await readJson(req) : Object.fromEntries(url.searchParams);
      const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '') || null;
      const out = salon.handle(req.method, p, body, api.isAdminToken(token));
      if (req.method === 'POST') {
        const who = body?.member?.name ? ` ${body.member.name}` : '';
        const n = out.data?.added !== undefined ? ` +${out.data.added} vote(s), ${out.data.updated} modifié(s)` : '';
        console.log(`${new Date().toLocaleTimeString('fr-FR')}  🥂 ${p}${who} → ${out.status}${n}${out.data?.error ? `  (${out.data.error})` : ''}`);
      }
      return send(res, out.status, out.data, 'application/json; charset=utf-8', cors);
    }
    if (MODE === 'savim' && p === '/') { res.writeHead(302, { Location: '/public/salon/' }); return res.end(); }   // au salon : directement l'appli
    if (p === '/club' || p === '/site') { res.writeHead(302, { Location: '/club/' }); return res.end(); }   // le site du club (dossier docs/)
    if (p === '/salon' || p === '/s' || p === '/resultats') {
      res.writeHead(302, { Location: p === '/resultats' ? '/public/salon/resultats.html' : '/public/salon/' }); return res.end();
    }
    if (p.startsWith('/api/')) {
      const body = req.method === 'POST' ? await readJson(req) : Object.fromEntries(url.searchParams);
      const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '') || null;
      const out = api.handle(req.method, p, body, token, { ip: req.socket.remoteAddress || '' });
      if (req.method !== 'GET' || out.status >= 400) {               // on ne journalise pas les interrogations régulières
        const err = out.data?.error ? `  (${out.data.error})` : '';
        console.log(`${new Date().toLocaleTimeString('fr-FR')}  ${req.method} ${p} → ${out.status}${err}`);
      }
      return send(res, out.status, out.data);
    }
    if (req.method !== 'GET') return send(res, 405, 'Méthode non autorisée', 'text/plain; charset=utf-8');
    serveStatic(res, p);
  } catch (e) {
    console.error('[server]', e.message);
    send(res, 400, { ok: false, error: e.message });
  }
});

/* Un bug imprévu ne doit jamais arrêter la soirée : on le note et on continue (l'état est déjà sur disque). */
process.on('uncaughtException', e => console.error('⚠️  Erreur inattendue (le serveur continue) :', e));
process.on('unhandledRejection', e => console.error('⚠️  Erreur inattendue (le serveur continue) :', e));

server.on('error', e => {
  if (e.code === 'EADDRINUSE') console.error(`\n❌ Le port ${PORT} est déjà utilisé : le serveur tourne sans doute déjà dans une autre fenêtre.\n`);
  else console.error('❌', e);
  process.exit(1);
});

server.listen(PORT, '0.0.0.0', () => {
  const host = net.pickHost(settings.get());
  const v = (() => { try { return fs.readFileSync(path.join(ROOT, 'VERSION'), 'utf8').trim(); } catch { return '?'; } })();
  if (MODE === 'android') {
    const fresh = applyAndroidDefaults(settings, Object.keys(LHVC.State.get().members).length);
    const ip = net.pickHost(settings.get());
    const st = settings.get();
    const modes = { decouvert: '🍾 tout à découvert', tirage: '🎲 à l’aveugle (tirage)', tickets: '🎟️ à l’aveugle (tickets)', manuel: '✍️ à l’aveugle (manuel)' };
    console.log(`\n🍷  Lou Honda Vinasse Club v${v} — soirée sur le téléphone de l'hôte${fresh ? ' · réglages appliqués' : ''}\n`);
    console.log(`   🎮 Mode de jeu       : ${modes[st.anonMode] || st.anonMode} · ${st.sansTele ? '📱 sans télé' : '📺 avec télé'}`);
    console.log(`   📱 Écran de l'hôte   : http://localhost:${PORT}/hote   (QR codes à montrer, animateur, ton vote)`);
    console.log(`   🍷 Téléphones        : http://${ip}:${PORT}/`);
    if (ip === 'localhost') console.log('   ⚠️  Adresse du réseau introuvable : saisis-la dans Animateur → ⚙️ Réglages → « Adresse du serveur ».');
    console.log(`   💾 Données           : ${DATA}\n`);
    console.log('   Laisse cette fenêtre ouverte. Ctrl+C pour arrêter, tout est sauvegardé en continu.\n');
    return;
  }
  if (MODE === 'savim') {
    const fresh = applyDefaults(settings, Object.keys(LHVC.State.get().members).length);
    const ip = net.pickHost(settings.get());
    console.log(`\n🍷  Lou Honda Vinasse Club v${v} — mode SAVIM (téléphone de l'hôte)${fresh ? ' · réglages SAVIM appliqués' : ''}\n`);
    console.log(`   📱 Écran de l'hôte   : http://localhost:${PORT}/savim   (QR codes à montrer, animateur, ton vote)`);
    console.log(`   🥂 Appli du salon    : http://${ip}:${PORT}/salon   (à ouvrir par chacun, marche ensuite hors connexion)`);
    console.log(`   🏆 Résultats         : http://localhost:${PORT}/resultats`);
    if (ip === 'localhost') console.log('   ⚠️  Adresse du partage de connexion introuvable : saisis-la dans Animateur → ⚙️ Réglages.');
    console.log(`   💾 Données           : ${DATA}\n`);
    console.log('   Laisse Termux ouvert (notification « wake lock »). Ctrl+C pour arrêter, tout est sauvegardé.\n');
    return;
  }
  console.log(`\n🍷  Serveur Lou Honda Vinasse Club v${v} démarré\n`);
  console.log(`   📺 Télé (sur ce PC)  : http://localhost:${PORT}/tv`);
  console.log(`   🎛️  Animateur        : http://${host}:${PORT}/admin   (code : celui de js/config.js)`);
  console.log(`   📱 Téléphones        : http://${host}:${PORT}/`);
  console.log(`   🧪 Test & démo       : http://localhost:${PORT}/test   (sur ce PC)`);
  const others = net.lanInterfaces().filter(i => i.ip !== host);
  if (others.length) console.log(`      autres adresses : ${others.map(i => i.ip + (i.hint ? ` (${i.hint})` : '')).join(', ')}`);
  console.log(`   💾 Données           : ${DATA}`);
  console.log(`   🛟 Sauvegardes auto  : ${backupsDir}\n`);
  console.log('   Laisse cette fenêtre ouverte. Ctrl+C pour arrêter (tout est sauvegardé en continu).\n');
});
