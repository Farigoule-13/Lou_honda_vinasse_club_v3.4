/* =========================================================
 * TICKETS — Mode « tickets » : chaque ticket imprimé porte un
 * numéro et un QR code unique. On pioche un ticket dans l'urne,
 * on le scanne : le numéro est rempli tout seul, sans faute de
 * frappe possible, et un ticket ne sert qu'une fois.
 * ========================================================= */
const crypto = require('crypto');
const { createJsonFile } = require('./file-storage');

const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';   // sans 0/O ni 1/I/L

function randomToken(len = 8) {
  const bytes = crypto.randomBytes(len);
  return [...bytes].map(b => ALPHABET[b % ALPHABET.length]).join('');
}

function createTickets(file) {
  const store = createJsonFile(file, { list: [] });
  const list = () => store.get().list;
  const save = () => store.set(store.get());

  function generate(count) {
    const n = Math.min(99, Math.max(1, Number.parseInt(count, 10) || 0));
    store.set({ list: Array.from({ length: n }, (_, i) => ({ num: i + 1, token: randomToken(), used: false })) });
    return list();
  }
  const lookup = token => list().find(t => t.token === String(token ?? '').toUpperCase()) || null;

  function consume(token) { const t = lookup(token); if (t) { t.used = true; save(); } }
  function release(num) { const t = list().find(x => x.num === Number(num)); if (t) { t.used = false; save(); } }
  function releaseAll() { list().forEach(t => { t.used = false; }); save(); }
  const stats = () => ({ count: list().length, used: list().filter(t => t.used).length });

  const load = arr => store.set({ list: (arr || []).map(t => ({ num: Number(t.num), token: String(t.token), used: !!t.used })) });

  return { load, generate, lookup, consume, release, releaseAll, list, stats };
}

module.exports = { createTickets, randomToken };
