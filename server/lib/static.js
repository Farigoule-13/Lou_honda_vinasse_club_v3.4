/* =========================================================
 * STATIC — Liste BLANCHE des fichiers servis aux appareils.
 * Seuls public/ (le jeu) et docs/ (le site du club, sur /club/)
 * sont accessibles : ni le code du serveur, ni les données
 * (server/data), ni js/state.js, ni js/config.js.
 * ========================================================= */
const path = require('path');

const PAGES = {
  '/': '/public/phone.html',
  '/tv': '/public/tv.html',
  '/admin': '/public/admin.html',
  '/tickets': '/public/tickets.html',
  '/affiche': '/public/affiche.html',
  '/test': '/public/test.html',
  '/savim': '/public/savim.html',
  '/hote': '/public/hote.html',
  '/public/salon/': '/public/salon/index.html',
};

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json', '.json': 'application/json; charset=utf-8',
};

function resolveStatic(root, urlPath) {
  let p = PAGES[urlPath] || urlPath;
  if (/^\/t\/[A-Za-z0-9]{4,16}$/.test(urlPath)) p = PAGES['/'];       // ticket scanné → page téléphone
  if (urlPath.startsWith('/club/')) p = `/docs/${urlPath.slice(6) || 'index.html'}`;   // le site du club, comme sur GitHub Pages
  if (p.includes('..') || p.includes('\\') || p.includes('\0')) return null;
  if (!/^\/(public|docs)\/[\w./-]+\.(html|js|css|png|jpe?g|svg|ico|webmanifest|json)$/.test(p)) return null;
  const file = path.join(root, p);
  const dir = p.startsWith('/docs/') ? 'docs' : 'public';
  if (!file.startsWith(path.join(root, dir) + path.sep)) return null;
  return { file, urlPath: p, type: MIME[path.extname(file)] || 'application/octet-stream' };
}

module.exports = { resolveStatic, PAGES };
