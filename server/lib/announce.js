/* =========================================================
 * ANNOUNCE — Calcule les annonces de charclage d'une bouteille.
 * Fonction pure, partagée par la vraie partie (api.js) et la
 * simulation de la page de test (demo.js).
 *   reussi : réussi, pas de bouclier            → charcleurs + charclé
 *   perce  : réussi, bouclier insuffisant        → charcleurs + charclé
 *   bloque : réussi, le bouclier annule tout     → charcleurs seulement
 *   rate   : raté                                → charcleurs seulement
 * Un bouclier posé sans charclage n'est jamais annoncé.
 * ========================================================= */
function computeAnnouncements(C, s, n) {
  const b = s.bottles[n];
  if (!b) return null;
  const owner = b.ownerKey;
  const name = k => s.members[k]?.name ?? '?';
  const byName = (x, y) => x.localeCompare(y);
  const votes = s.votes.filter(v => v.bottleNum === n);
  const hits = votes.filter(v => v.charcleTarget === owner).map(v => name(v.voterKey)).sort(byName);
  const misses = votes.filter(v => v.charcleTarget && v.charcleTarget !== owner).map(v => name(v.voterKey)).sort(byName);
  const shields = votes.reduce((a, v) => a + (v.shields || 0), 0);
  const events = [];
  if (hits.length) {
    const malus = hits.length * C.CHARCLAGE_SUCCESS_MALUS;
    const net = Math.min(shields * C.SHIELD_VALUE, malus) - malus;       // ≥ 0 : le bouclier a tout annulé
    if (shields && net >= -1e-9) events.push({ type: 'bloque', charcleurs: hits, shields });
    else events.push({ type: shields ? 'perce' : 'reussi', charcleurs: hits, charcle: name(owner), malus: Math.round(-net * 100) / 100, shields });
  }
  if (misses.length) events.push({ type: 'rate', charcleurs: misses, malus: C.CHARCLAGE_FAIL_MALUS });
  return events.length ? { bottle: n, events } : null;
}

module.exports = { computeAnnouncements };
