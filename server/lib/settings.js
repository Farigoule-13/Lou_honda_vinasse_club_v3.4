/* =========================================================
 * SETTINGS — Réglages de la soirée modifiables depuis la page
 * animateur (sans toucher au code). Enregistrés dans
 * server/data/settings.json.
 * ========================================================= */
const { createJsonFile } = require('./file-storage');

const ANON_MODES = ['tirage', 'tickets', 'manuel', 'decouvert'];

const DEFAULTS = Object.freeze({
  anonMode: 'tirage',      // 'tirage' : le serveur tire le numéro | 'tickets' : QR imprimés dans l'urne | 'manuel' : comme avant
                           // 'decouvert' : pas d'anonymat, tout le monde sait qui a apporté quoi (v2.7)
  theme: 'vins',           // 'vins' (rouge, blanc, rosé ; les bulles sont hors concours) | 'bulles' (champagne, crémant… ; les vins tranquilles sont hors concours)
  tirageMax: 10,           // numéros tirés entre 1 et tirageMax (= nombre de sacs numérotés)
  autoNextSec: 0,          // 0 = l'animateur lance la bouteille suivante ; sinon lancement auto X s après le dernier vote
  wifiSsid: '',            // si rempli : la télé affiche un QR code « Rejoindre le Wi-Fi »
  wifiPassword: '',
  wifiSecurity: 'WPA',     // 'WPA' (WPA/WPA2/WPA3) ou 'nopass'
  sansTele: false,         // true : soirée sans télé → chacun feuillette la révélation sur son téléphone
  publicHost: '',          // adresse IP à mettre dans les QR codes ('' = détection automatique)
});

function clampInt(v, min, max, fallback) {
  const n = Number.parseInt(v, 10);
  return Number.isInteger(n) ? Math.min(max, Math.max(min, n)) : fallback;
}

/* Valide une mise à jour partielle. Renvoie { ok, data | error } */
function sanitize(input = {}, current = DEFAULTS) {
  const next = { ...current };
  if ('anonMode' in input) {
    if (!ANON_MODES.includes(input.anonMode)) return { ok: false, error: "Mode d'anonymat inconnu." };
    next.anonMode = input.anonMode;
  }
  if ('theme' in input) {
    if (!['vins', 'bulles'].includes(input.theme)) return { ok: false, error: 'Thème inconnu.' };
    next.theme = input.theme;
  }
  if ('tirageMax' in input) next.tirageMax = clampInt(input.tirageMax, 2, 99, current.tirageMax);
  if ('autoNextSec' in input) next.autoNextSec = clampInt(input.autoNextSec, 0, 600, current.autoNextSec);
  if ('sansTele' in input) next.sansTele = input.sansTele === true || input.sansTele === 'true' || input.sansTele === 'on' || input.sansTele === '1';
  if ('wifiSsid' in input) next.wifiSsid = String(input.wifiSsid ?? '').slice(0, 32);
  if ('wifiPassword' in input) next.wifiPassword = String(input.wifiPassword ?? '').slice(0, 63);
  if ('wifiSecurity' in input) next.wifiSecurity = input.wifiSecurity === 'nopass' ? 'nopass' : 'WPA';
  if ('publicHost' in input) {
    const h = String(input.publicHost ?? '').trim();
    if (h && !/^[\w.-]{1,253}$/.test(h)) return { ok: false, error: 'Adresse invalide.' };
    next.publicHost = h;
  }
  return { ok: true, data: next };
}

function createSettings(file) {
  const store = createJsonFile(file, DEFAULTS);
  return {
    get: () => ({ ...DEFAULTS, ...store.get() }),
    update(input) {
      const r = sanitize(input, { ...DEFAULTS, ...store.get() });
      if (r.ok) store.set(r.data);
      return r;
    },
  };
}

/* Texte standard d'un QR code Wi-Fi (reconnu par l'appareil photo d'iPhone et d'Android) */
function wifiQrText({ wifiSsid, wifiPassword, wifiSecurity }) {
  if (!wifiSsid) return null;
  const e = s => String(s).replace(/([\\;,:"])/g, '\\$1');
  return wifiSecurity === 'nopass'
    ? `WIFI:T:nopass;S:${e(wifiSsid)};;`
    : `WIFI:T:WPA;S:${e(wifiSsid)};P:${e(wifiPassword)};;`;
}

module.exports = { createSettings, sanitize, wifiQrText, DEFAULTS, ANON_MODES };
