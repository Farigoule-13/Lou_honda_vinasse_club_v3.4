/* =========================================================
 * SALON (mode SAVIM) — Réception et fusion des votes envoyés
 * par les téléphones (appli /salon, qui marche hors connexion).
 *
 * Chaque téléphone garde ses votes et renvoie TOUT à chaque
 * synchronisation : la fusion est idempotente (identifiant
 * unique par vote, le plus récent gagne). Un vote envoyé deux
 * fois, ou par fichier puis par Wi-Fi, ne compte qu'une fois.
 *
 * Les votes des autres ne sont JAMAIS renvoyés aux téléphones
 * (dégustation à l'aveugle jusqu'aux résultats) : seuls les vins
 * ajoutés, les bouteilles communes et les prénoms circulent.
 * ========================================================= */
const { createJsonFile } = require('./file-storage');

const LIMITS = { votes: 2000, wines: 500, communes: 300, text: 120 };
const ID = /^[A-Za-z0-9_~.-]{1,80}$/;
const clip = (s, n = LIMITS.text) => String(s ?? '').slice(0, n);
const num = (x, min, max) => { const n = Number(x); return Number.isFinite(n) && n >= min && n <= max ? n : undefined; };

function cleanVote(v, by) {
  if (!v || !ID.test(v.id || '') || !ID.test(v.wine || '')) return null;
  const note = num(v.note, 0, 20);
  if (note === undefined && !v.deleted) return null;
  const track = v.track === 'commune' ? 'commune' : 'stand';
  if (track === 'commune' && !ID.test(v.commune || '')) return null;
  return {
    id: v.id, by, wine: v.wine, track, commune: track === 'commune' ? v.commune : undefined,
    note, deleted: !!v.deleted, coeur: !!v.coeur, achete: !!v.achete,
    degre: num(v.degre, 0, 25), degreReel: num(v.degreReel, 0, 25), prix: num(v.prix, 0, 10000),
    couleur: ['rouge', 'blanc', 'rosé', 'orange'].includes(v.couleur) ? v.couleur : undefined,
    via: ID.test(v.via || '') ? v.via : undefined,
    at: num(v.at, 0, 9e15) || Date.now(), upd: num(v.upd, 0, 9e15) || num(v.at, 0, 9e15) || Date.now(),
  };
}

function cleanWine(w, by) {
  if (!w || !ID.test(w.id || '') || !String(w.id).startsWith('c-')) return null;
  return {
    id: w.id, by, exposant: ID.test(w.exposant || '') ? w.exposant : undefined,
    exposantLibre: clip(w.exposantLibre), nom: clip(w.nom) || 'Vin sans nom',
    couleur: ['rouge', 'blanc', 'rosé', 'orange', ''].includes(w.couleur) ? w.couleur : '',
    type: ['sec', 'moelleux', 'doux', 'effervescent', 'demi-doux', 'jaune'].includes(w.type) ? w.type : 'sec',
    appellation: clip(w.appellation), cepages: clip(w.cepages), millesime: num(w.millesime, 1900, 2100) || null,
    aromes: clip(w.aromes), at: num(w.at, 0, 9e15) || Date.now(),
  };
}

function cleanCommune(c, by) {
  if (!c || !ID.test(c.id || '') || !ID.test(c.wine || '')) return null;
  return { id: c.id, wine: c.wine, by: ID.test(c.by || '') ? c.by : by, prix: num(c.prix, 0, 10000), at: num(c.at, 0, 9e15) || Date.now() };
}

function createSalon(file, { adminPin } = {}) {
  const store = createJsonFile(file, { members: {}, votes: {}, wines: {}, communes: {}, syncs: [] });
  const get = () => {
    const d = store.get();
    for (const k of ['members', 'votes', 'wines', 'communes']) d[k] = d[k] || {};
    d.syncs = d.syncs || [];
    return d;
  };

  /* Fusionne ce qu'envoie un téléphone (ou un fichier) */
  function merge(payload, source = 'wifi') {
    const m = payload?.member;
    if (!m || !ID.test(m.id || '')) throw new Error('Identité du téléphone manquante.');
    const d = get();
    const name = clip(m.name, 30).trim() || 'Anonyme';
    d.members[m.id] = { ...(d.members[m.id] || {}), name, pref: ['rouge', 'blanc', 'rosé', ''].includes(m.pref) ? m.pref : '', last: Date.now() };
    let added = 0, updated = 0;
    for (const raw of (payload.votes || []).slice(0, LIMITS.votes)) {
      const v = cleanVote(raw, m.id); if (!v) continue;
      const old = d.votes[v.id];
      if (old && old.by !== m.id) continue;                      // personne ne peut écraser le vote d'un autre
      if (!old) { d.votes[v.id] = v; added++; } else if (v.upd > (old.upd || 0)) { d.votes[v.id] = v; updated++; }
    }
    for (const raw of (payload.wines || []).slice(0, LIMITS.wines)) {
      const w = cleanWine(raw, raw?.by || m.id); if (w && !d.wines[w.id]) d.wines[w.id] = w;
    }
    for (const raw of (payload.communes || []).slice(0, LIMITS.communes)) {
      const c = cleanCommune(raw, m.id); if (c && !d.communes[c.id]) d.communes[c.id] = c;
    }
    d.syncs.push({ at: Date.now(), member: m.id, source, added, updated });
    d.syncs = d.syncs.slice(-300);
    store.set(d);
    const mine = Object.values(d.votes).filter(v => v.by === m.id && !v.deleted).length;
    return { added, updated, mine };
  }

  /* Ce qu'un téléphone a le droit de recevoir (jamais les votes des autres) */
  function shared() {
    const d = get();
    return {
      members: Object.fromEntries(Object.entries(d.members).map(([id, x]) => [id, { name: x.name }])),
      wines: d.wines, communes: d.communes,
    };
  }

  function handle(method, path, body, isAdmin) {
    try {
      if (method === 'GET' && path === '/api/salon/ping') {
        const d = get();                                         // des compteurs seulement, jamais les notes
        return { status: 200, data: { ok: true, salon: true, at: Date.now(), membres: Object.keys(d.members).length,
          notes: Object.values(d.votes).filter(v => !v.deleted).length } };
      }
      if (method === 'POST' && path === '/api/salon/sync') {
        const r = merge(body, 'wifi');
        return { status: 200, data: { ok: true, ...r, ...shared(), at: Date.now() } };
      }
      if (!isAdmin) return { status: 401, data: { ok: false, error: 'Accès hôte requis (code animateur).' } };
      if (method === 'GET' && path === '/api/salon/data') {
        const d = get();
        return { status: 200, data: { ok: true, data: { members: d.members, votes: d.votes, wines: d.wines, communes: d.communes }, syncs: d.syncs.slice(-50) } };
      }
      if (method === 'POST' && path === '/api/salon/import') {
        const list = Array.isArray(body.payloads) ? body.payloads : [body];
        const out = list.map(p => { try { return { ok: true, name: p?.member?.name, ...merge(p, 'fichier') }; } catch (e) { return { ok: false, error: e.message }; } });
        return { status: 200, data: { ok: true, results: out } };
      }
      if (method === 'POST' && path === '/api/salon/reset') {
        if (adminPin !== undefined && String(body.pin ?? '') !== String(adminPin)) return { status: 400, data: { ok: false, error: 'Code animateur incorrect : rien n’a été effacé.' } };
        store.set({ members: {}, votes: {}, wines: {}, communes: {}, syncs: [] });
        return { status: 200, data: { ok: true } };
      }
      return { status: 404, data: { ok: false, error: 'Route inconnue' } };
    } catch (e) {
      return { status: 400, data: { ok: false, error: e.message } };
    }
  }

  return { handle, merge, shared, get };
}

module.exports = { createSalon, cleanVote, cleanWine, LIMITS };
