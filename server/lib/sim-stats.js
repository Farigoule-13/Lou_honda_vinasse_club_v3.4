/* =========================================================
 * SIM-STATS — Lance beaucoup de soirées simulées et mesure ce
 * que les règles de notation produisent vraiment :
 *   • quel classement trouve le mieux le meilleur vin ?
 *   • qu'est-ce qui pèse le plus dans le classement général ?
 *   • le prix, le caviste, la distance, la couleur… avantagent-ils ?
 *   • charclage et bouclier : efficaces ou pas ?
 * Utilise le vrai moteur de calcul (js/scoring.js, js/rankings.js)
 * et le simulateur (js/dev/simulator.js), dans un stockage en
 * mémoire : la vraie soirée n'est jamais touchée.
 * ========================================================= */
const RANKINGS = [
  ['rawMean', 'Brut', 'Moyenne des notes, sans rien d’autre'],
  ['general', 'Général', 'Notes + préférence couleur + bonus/malus'],
  ['normalized', 'Normalisé', 'Juges trop gentils ou trop sévères ramenés à la moyenne'],
  ['olympic', 'Olympique', 'Sans la note la plus haute ni la plus basse'],
];
const PRICE_BRACKETS = [['< 7 €', 0, 7], ['7 – 10 €', 7, 10], ['10 – 13 €', 10, 13], ['> 13 €', 13, 1e9]];
const DIST_BRACKETS = [['Provence / inconnu', -1, 0.2], ['France & voisins', 0.2, 0.6],   // bonus distance < 0,2 / 0,2–0,6
                       ['Europe lointaine', 0.6, 1], ['Bout du monde', 1, 99]];            // 0,6–1 / > 1 pt
const EPS = 1e-9;

/* ---------- Petites fonctions statistiques ---------- */
const mean = a => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN);
const sd = a => { if (a.length < 2) return 0; const m = mean(a); return Math.sqrt(mean(a.map(x => (x - m) ** 2))); };
const variance = a => sd(a) ** 2;
function ranks(values) {                        // rangs moyens (ex-aequo partagés), 1 = plus grand
  const idx = values.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]);
  const r = Array(values.length);
  for (let i = 0; i < idx.length;) {
    let j = i; while (j + 1 < idx.length && Math.abs(idx[j + 1][0] - idx[i][0]) < EPS) j++;
    for (let k = i; k <= j; k++) r[idx[k][1]] = (i + j) / 2 + 1;
    i = j + 1;
  }
  return r;
}
function pearson(x, y) {
  const mx = mean(x), my = mean(y);
  let n = 0, dx = 0, dy = 0;
  x.forEach((xi, i) => { n += (xi - mx) * (y[i] - my); dx += (xi - mx) ** 2; dy += (y[i] - my) ** 2; });
  return dx && dy ? n / Math.sqrt(dx * dy) : 0;
}
const spearman = (x, y) => pearson(ranks(x), ranks(y));
const pct = (a, b) => (b ? (100 * a) / b : 0);

/* ---------- Une soirée → mesures ---------- */
function analyseOne(LHVC, out) {
  const { results: res, members: ppl, state: s } = out;
  const C = LHVC.Config, Sc = LHVC.Scoring;
  const quality = Object.fromEntries(ppl.map(p => [p.num, p.wine.quality]));
  const B = res.bottles;
  const qs = B.map(r => quality[r.num]);
  const bestQ = Math.max(...qs);
  const m = { n: ppl.length, bottles: [], rankings: {}, votes: s.votes.length };

  RANKINGS.forEach(([key]) => {
    const vals = B.map(r => r[key]);
    const top = Math.max(...vals);
    const winners = B.filter(r => Math.abs(r[key] - top) < EPS);
    const rk = ranks(vals);
    m.rankings[key] = {
      hit: winners.some(r => Math.abs(quality[r.num] - bestQ) < EPS) && winners.length === 1,
      top3: B.some((r, i) => rk[i] <= 3 && Math.abs(quality[r.num] - bestQ) < EPS),
      rho: spearman(vals, qs),
      tie: winners.length > 1,
      winner: winners[0]?.num,
      gap: (() => { const sorted = [...vals].sort((a, b) => b - a); return sorted[0] - (sorted[1] ?? sorted[0]); })(),
      topScore: top,
    };
  });

  const rkRaw = ranks(B.map(r => r.rawMean)), rkGen = ranks(B.map(r => r.general));
  B.forEach((r, i) => {
    const bd = r.breakdown, b = r.bottle;
    const notesPart = r.general - (C.APPLY_BONUS.general ? bd.total : 0);
    m.bottles.push({
      num: r.num, price: b.price, shop: b.shop, color: b.color, quality: quality[r.num],
      distance: bd.distance, priceBonus: bd.prix, shopBonus: bd.achat, degreeBonus: bd.degre,
      charclage: bd.charclageRecu + bd.bouclier + bd.charclageRate,
      notes: notesPart, general: r.general, raw: r.rawMean,
      rankGen: rkGen[i], rankRaw: rkRaw[i], pctGen: B.length > 1 ? (rkGen[i] - 1) / (B.length - 1) : 0,
      win: Math.abs(rkGen[i] - 1) < EPS, shields: bd.meta.shields, hitsReceived: bd.meta.received,
      shieldRelief: bd.bouclier,
    });
  });

  // Charclages et boucliers (vote par vote)
  const tries = s.votes.filter(v => v.charcleTarget);
  m.charclTries = tries.length;
  m.charclHits = tries.filter(v => Sc.isCharclageSuccess(s, v)).length;
  m.shieldsUsed = s.votes.reduce((a, v) => a + (v.shields || 0), 0);
  m.shieldsUseful = m.bottles.reduce((a, b) => a + (b.hitsReceived ? Math.min(b.shields, Math.ceil(b.hitsReceived * C.CHARCLAGE_SUCCESS_MALUS / C.SHIELD_VALUE)) : 0), 0);
  m.pointsSaved = m.bottles.reduce((a, b) => a + b.shieldRelief, 0);
  /* Variantes « et si… » recalculées à partir du détail (Config n'est pas modifiée) */
  const variants = {
    sansCharclage: m.bottles.map(b => b.general - b.charclage),
    bonusX2: m.bottles.map(b => b.notes + 2 * (b.general - b.notes)),
    sansPrix: m.bottles.map(b => b.general - b.priceBonus),
  };
  m.variants = {};
  Object.entries(variants).forEach(([k, vals]) => {
    const top = Math.max(...vals), w = m.bottles.filter((b, i) => Math.abs(vals[i] - top) < EPS);
    m.variants[k] = { hit: w.length === 1 && Math.abs(w[0].quality - bestQ) < EPS, rho: spearman(vals, m.bottles.map(b => b.quality)),
                      changed: w[0].num !== m.rankings.general.winner };
  });
  m.generalWinnerChanged = m.rankings.general.winner !== m.rankings.rawMean.winner;
  m.normalizedWinnerChanged = m.rankings.normalized.winner !== m.rankings.rawMean.winner;
  m.meanShift = mean(m.bottles.map(b => Math.abs(b.rankGen - b.rankRaw)));
  m.maxShift = Math.max(...m.bottles.map(b => Math.abs(b.rankGen - b.rankRaw)));
  const notes = s.votes.map(v => v.note);
  m.noteMean = mean(notes); m.noteSd = sd(notes);
  m.devRange = (() => { const d = res.members.map(x => x.deviation).filter(x => !Number.isNaN(x)); return Math.max(...d) - Math.min(...d); })();
  return m;
}

/* ---------- Beaucoup de soirées → synthèse ---------- */
function runMany(LHVC, { runs = 1000, minMembers = 6, maxMembers = 12, seed = 1, profile = {}, onProgress } = {}) {
  const t0 = Date.now();
  const all = [];
  for (let i = 0; i < runs; i++) {
    const members = minMembers + ((i + seed) % (maxMembers - minMembers + 1));   // toutes les tailles, à parts égales
    const out = LHVC.Sim.run({ members, seed: seed * 100003 + i, verbose: false, force: true, profile });
    all.push(analyseOne(LHVC, out));
    if (onProgress && i % 100 === 99) onProgress(i + 1, runs);
  }
  const bottles = all.flatMap(m => m.bottles);
  const N = all.length;

  const rankingStats = RANKINGS.map(([key, label, desc]) => ({
    key, label, desc,
    hit: pct(all.filter(m => m.rankings[key].hit).length, N),
    top3: pct(all.filter(m => m.rankings[key].top3).length, N),
    rho: mean(all.map(m => m.rankings[key].rho)),
    tie: pct(all.filter(m => m.rankings[key].tie).length, N),
    gap: mean(all.map(m => m.rankings[key].gap)),
    topScore: mean(all.map(m => m.rankings[key].topScore)),
  })).sort((a, b) => b.hit - a.hit);

  /* Groupes de bouteilles : part des bouteilles, part des victoires, rang moyen */
  function groupStats(groups, test) {
    const totalWins = bottles.filter(b => b.win).length;
    return groups.map(([label, ...args]) => {
      const g = bottles.filter(b => test(b, ...args));
      const wins = g.filter(b => b.win).length;
      const share = pct(g.length, bottles.length), winShare = pct(wins, totalWins);
      return { label, count: g.length, share, winShare, ratio: share ? winShare / share : 0,
               pctGen: mean(g.map(b => b.pctGen)), quality: mean(g.map(b => b.quality)) };
    });
  }
  const price = groupStats(PRICE_BRACKETS, (b, lo, hi) => b.price >= lo && b.price < hi);
  const shop = groupStats([['Supermarché', 'supermarche'], ['Caviste', 'caviste']], (b, v) => b.shop === v);
  const dist = groupStats(DIST_BRACKETS, (b, lo, hi) => (lo < 0 ? b.distance <= hi : b.distance > lo && b.distance <= hi))
    .filter(g => g.count);
  const color = groupStats([['Rouge', 'rouge'], ['Blanc', 'blanc']], (b, v) => b.color === v);

  /* Poids de chaque composante dans le score général : part de variance */
  const comps = [
    ['Notes des dégustateurs', b => b.notes], ['Bonus / malus prix', b => b.priceBonus], ['Malus caviste', b => b.shopBonus],
    ['Bonus distance', b => b.distance], ['Bonus degré', b => b.degreeBonus], ['Charclages & boucliers', b => b.charclage],
  ].map(([label, f]) => ({ label, variance: variance(bottles.map(f)), mean: mean(bottles.map(f)) }));
  const totVar = comps.reduce((a, c) => a + c.variance, 0);
  comps.forEach(c => { c.share = pct(c.variance, totVar); });
  comps.sort((a, b) => b.share - a.share);

  const sum = k => all.reduce((a, m) => a + m[k], 0);
  return {
    meta: { runs: N, minMembers, maxMembers, seed, seconds: (Date.now() - t0) / 1000, bottles: bottles.length,
            votes: sum('votes'), date: new Date().toISOString(), profile: { ...LHVC.Sim.PROFILE, ...profile } },
    rankingStats, components: comps, price, shop, dist, color,
    bonusChangesWinner: pct(all.filter(m => m.generalWinnerChanged).length, N),
    normalizedChangesWinner: pct(all.filter(m => m.normalizedWinnerChanged).length, N),
    meanShift: mean(all.map(m => m.meanShift)), maxShift: Math.max(...all.map(m => m.maxShift)),
    priceCorrRaw: pearson(bottles.map(b => b.price), bottles.map(b => b.raw)),
    priceCorrGeneral: pearson(bottles.map(b => b.price), bottles.map(b => b.general)),
    priceBonusMean: mean(bottles.map(b => b.priceBonus)),
    priceBonusPositive: pct(bottles.filter(b => b.priceBonus > 0).length, bottles.length),
    degreeBonusRate: pct(bottles.filter(b => b.degreeBonus > 0).length, bottles.length),
    charcl: {
      triesPerSoiree: sum('charclTries') / N,
      successRate: pct(sum('charclHits'), sum('charclTries')),
      malusPerBottle: mean(bottles.map(b => b.charclage)),
      shieldsPerSoiree: sum('shieldsUsed') / N,
      shieldUseful: pct(sum('shieldsUseful'), sum('shieldsUsed')),
      pointsSavedPerSoiree: sum('pointsSaved') / N,
      breakEven: 50,
    },
    notes: { mean: mean(all.map(m => m.noteMean)), sd: mean(all.map(m => m.noteSd)), devRange: mean(all.map(m => m.devRange)) },
    variants: [
      ['general', 'Règles actuelles (classement général)'],
      ['sansCharclage', 'Sans charclage ni bouclier'],
      ['sansPrix', 'Sans le bonus/malus de prix'],
      ['bonusX2', 'Bonus/malus doublés (adaptés aux notes sur 20)'],
    ].map(([k, label]) => k === 'general'
      ? { key: k, label, hit: pct(all.filter(m => m.rankings.general.hit).length, N), rho: mean(all.map(m => m.rankings.general.rho)), changed: 0 }
      : { key: k, label, hit: pct(all.filter(m => m.variants[k].hit).length, N), rho: mean(all.map(m => m.variants[k].rho)),
          changed: pct(all.filter(m => m.variants[k].changed).length, N) }),
    bySize: [[6, 7], [8, 9], [10, 10], [11, 12]].map(([lo, hi]) => {
      const g = all.filter(m => m.n >= lo && m.n <= hi);
      return { label: lo === hi ? `${lo} joueurs` : `${lo} à ${hi} joueurs`, count: g.length,
               hit: pct(g.filter(m => m.rankings.general.hit).length, g.length),
               rho: mean(g.map(m => m.rankings.general.rho)) };
    }).filter(x => x.count),
  };
}

module.exports = { runMany, analyseOne, spearman, ranks, pearson, RANKINGS };
