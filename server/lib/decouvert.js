/* =========================================================
 * DÉCOUVERT — Mode « Tout à découvert » (v2.7) : tout le monde
 * sait qui a apporté quelle bouteille, l'étiquette est visible.
 *  - fiche « pour apprendre » de chaque bouteille (cépages,
 *    région, appellation : les fiches du SAVIM) ;
 *  - carte d'une bouteille pour les téléphones : ce qui est
 *    public pendant la dégustation, puis, une fois la bouteille
 *    SCELLÉE (tout le monde a voté), la moyenne, le pari du
 *    propriétaire, les défis annoncés et les mots du groupe.
 * Fonctions pures : testables sans serveur.
 * ========================================================= */
const Fiches = require('../../public/salon/data/fiches.js');

/* Zone choisie à l'inscription (js/geo.js) → fiche région du SAVIM */
const REGION_OF = {
  provence: 'Provence', rhone: 'Rhône', languedoc: 'Languedoc', corse: 'Corse', bordeaux: 'Bordeaux',
  sudouest: 'Sud-Ouest', bourgogne: 'Bourgogne', beaujolais: 'Beaujolais', jura: 'Jura-Savoie', savoie: 'Jura-Savoie',
  loire: 'Loire', alsace: 'Alsace', piemont: 'Italie', toscane: 'Italie', rome: 'Italie', sicile: 'Italie',
};
const WORLD = new Set(['rioja', 'douro', 'moselle', 'valais', 'autriche', 'tokaj', 'grece', 'moscou', 'georgie',
  'liban', 'afriquesud', 'californie', 'chili', 'argentine', 'australie', 'nz', 'chine', 'thailande']);

const r1 = x => (x == null || Number.isNaN(x) ? null : Math.round(x * 10) / 10);

/* Fiche « pour apprendre » d'une bouteille. Rien n'est inventé : on ne montre que les fiches
   qui correspondent à ce que le propriétaire a saisi, plus une notion de base pour la culture. */
function ficheOf(b) {
  const cepages = Fiches.cepageIds(b.origin).filter(id => Fiches.CEPAGES[id]).slice(0, 3)
    .map(id => { const c = Fiches.CEPAGES[id]; return { id, nom: c.nom, couleur: c.c, ou: c.ou, gout: c.gout, fun: c.fun }; });
  const regionName = REGION_OF[b.locationKey] || (WORLD.has(b.locationKey) ? 'Monde' : null);
  const reg = regionName && Fiches.REGIONS[regionName];
  const region = reg ? { nom: regionName, emoji: reg.emoji, resume: reg.resume, faits: (reg.faits || []).slice(0, 2) } : null;
  const appellations = Fiches.appellationsFor(b.origin).slice(0, 2);
  const n = Fiches.NOTIONS[(Number(b.num) || 0) % Fiches.NOTIONS.length];
  return { cepages, region, appellations, notion: n ? { titre: n.titre, txt: n.txt } : null };
}

/* Carte publique d'une bouteille (mode découvert seulement !) */
function bottleCard(LHVC, s, n, { sealed = false } = {}) {
  const b = s.bottles[n];
  if (!b) return null;
  const Sc = LHVC.Scoring, Geo = LHVC.Geo;
  const hc = Sc.isHorsConcours(s, n);
  const card = {
    hc, bulles: b.bulles || '', sansAlcool: !!b.sansAlcool,
    num: b.num, owner: s.members[b.ownerKey]?.name ?? '?', color: b.color, price: b.price, degree: b.degree,
    shop: b.shop, origin: b.origin || '', zone: Geo.labelOf(b.locationKey) || '', pitch: b.pitch || '',
    fiche: ficheOf(b), sealed: !!sealed,
  };
  if (!sealed) return card;
  // hors concours : ses notes ne comptent nulle part, mais on montre quand même la moyenne (pour le plaisir)
  const votes = s.votes.filter(v => v.bottleNum === n && (hc ? v.voterKey !== b.ownerKey : Sc.isScoringVote(s, v)));
  const notes = votes.map(v => v.note);
  const mean = notes.length ? notes.reduce((a, x) => a + x, 0) / notes.length : null;
  const name = k => s.members[k]?.name ?? '?';
  Object.assign(card, {
    nVotes: notes.length, mean: r1(mean),
    min: notes.length ? Math.min(...notes) : null, max: notes.length ? Math.max(...notes) : null,
    prediction: b.prediction ?? null,
    predictionOk: Sc.predictionOk(s, n, Sc.rawMeans(s)),
    defis: votes.filter(v => v.defi).map(v => name(v.voterKey)).sort((x, y) => x.localeCompare(y)),
    // les mots du groupe, sans les noms ni les notes, dans l'ordre alphabétique (pas l'ordre des votes)
    mots: votes.map(v => v.mot).filter(Boolean).sort((x, y) => x.localeCompare(y)),
  });
  return card;
}

module.exports = { ficheOf, bottleCard, REGION_OF };
