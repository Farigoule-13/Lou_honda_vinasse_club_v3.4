/* =========================================================
 * SCORING — Bonus/malus d'une bouteille. Fonctions pures :
 * tests possibles en console, ex. LHVC.Scoring.priceBonus(8.5)
 * ========================================================= */
LHVC.Scoring = (() => {
  const C = LHVC.Config, G = LHVC.Geo;
  const r2  = x => Math.round(x * 100) / 100;
  const neg = x => (x === 0 ? 0 : -x);          // évite le -0

  /* ---- Prix ---- */
  function interpTiers(price, tiers, cap) {
    for (const t of tiers) {
      const lo = Math.min(t.from, t.to), hi = Math.max(t.from, t.to);
      if (price >= lo && price <= hi) {
        const ratio = (price - t.from) / (t.to - t.from);
        return t.ptsFrom + ratio * (t.ptsTo - t.ptsFrom);
      }
    }
    return cap;                                  // hors barème → plafond
  }

  function priceBonus(price, bulles = false) {
    const pivot = bulles ? C.BULLES_PRICE_PIVOT : C.PRICE_PIVOT;
    if (price === pivot) return 0;
    return price < pivot
      ? r2(interpTiers(price, bulles ? C.BULLES_PRICE_BONUS_TIERS : C.PRICE_BONUS_TIERS, C.PRICE_CAP))
      : neg(r2(interpTiers(price, bulles ? C.BULLES_PRICE_MALUS_TIERS : C.PRICE_MALUS_TIERS, C.PRICE_CAP)));
  }

  /* ---- 🫧 Thème de la soirée : 'vins' (défaut) ou 'bulles' ----
     Hors concours = bouteille qui ne correspond pas au thème (bulles en soirée vins, vin tranquille en soirée bulles) :
     elle est goûtée et notée, mais ses notes ne comptent NULLE PART (classements, trophées, bonus). */
  const isBullesSoiree = s => s.theme === 'bulles';
  const isHorsConcours = (s, num) => {
    const b = s.bottles[num];
    return !!b && (!!b.sansAlcool || (isBullesSoiree(s) ? !b.bulles : !!b.bulles));   // 🧃 sans alcool : toujours hors concours
  };

  /* ---- Lieu d'achat ---- */
  const shopBonus = shop => (shop === 'caviste' ? neg(C.CAVISTE_MALUS) : 0);

  /* ---- Distance ---- */
  function distanceBonus(lat, lon) {
    if (lat == null || lon == null || isNaN(lat) || isNaN(lon)) return 0;
    const ratio = G.distanceFromMarseille(lat, lon) / G.refDistance();
    return r2(Math.min(ratio * C.DISTANCE_BONUS_AT_REF, C.DISTANCE_BONUS_CAP));
  }

  /* ---- Couleur préférée (s'applique aux NOTES, pas à la bouteille) ---- */
  const colorPrefBonus = (favColor, bottleColor) =>
    (favColor !== bottleColor ? C.COLOR_PREF_BONUS : 0);

  /* ---- Votes qui comptent ---- */
  const isScoringVote = (s, v) =>
    !(C.EXCLUDE_OWNER_VOTE && s.bottles[v.bottleNum]?.ownerKey === v.voterKey) && !isHorsConcours(s, v.bottleNum);

  /* ---- Degré : bonus si la majorité trouve à ±0,5 ---- */
  function degreeBonus(s, num) {
    const votes = s.votes.filter(v =>
      v.bottleNum === num && isScoringVote(s, v) && !isNaN(v.degreeGuess));
    if (!votes.length) return 0;
    const good = votes.filter(v =>
      Math.abs(v.degreeGuess - s.bottles[num].degree) <= C.DEGREE_TOLERANCE).length;
    return good > votes.length / 2 ? C.DEGREE_MAJORITY_BONUS : 0;
  }

  /* ---- Charclage & bouclier ---- */
  const isCharclageSuccess = (s, v) =>
    !!v.charcleTarget && s.bottles[v.bottleNum]?.ownerKey === v.charcleTarget;

  function charclageEffects(s, num) {
    const b = s.bottles[num];
    const received = s.votes.filter(v =>
      v.bottleNum === num && isCharclageSuccess(s, v)).length;
    const failedByOwner = s.votes.filter(v =>
      v.voterKey === b.ownerKey && v.charcleTarget && !isCharclageSuccess(s, v)).length;
    const shields = s.votes
      .filter(v => v.bottleNum === num)
      .reduce((a, v) => a + (v.shields || 0), 0);

    const receivedMalus = received * C.CHARCLAGE_SUCCESS_MALUS;
    const shieldRelief  = Math.min(shields * C.SHIELD_VALUE, receivedMalus);

    return {
      received,
      failedByOwner,
      shields,
      receivedMalus: neg(receivedMalus),
      shieldRelief,
      failMalus: neg(failedByOwner * C.CHARCLAGE_FAIL_MALUS),
    };
  }

  /* ---- ⚔️ Défis et 🔮 pari du propriétaire (mode à découvert) ----
     Un défi parie que la bouteille finira STRICTEMENT sous la médiane des moyennes brutes
     (notes seules, sans bonus) de toutes les bouteilles notées. Résultat connu à la révélation.
     Pari du propriétaire juste à PREDICTION_TOLERANCE près → bouclier de PREDICTION_SHIELD pt. */
  const EPS = 1e-9;
  function rawMeans(s) {
    const sum = {}, n = {};
    s.votes.forEach(v => {
      if (!isScoringVote(s, v) || !s.bottles[v.bottleNum]) return;
      sum[v.bottleNum] = (sum[v.bottleNum] || 0) + v.note; n[v.bottleNum] = (n[v.bottleNum] || 0) + 1;
    });
    return Object.fromEntries(Object.keys(n).map(k => [k, sum[k] / n[k]]));
  }
  function medianOf(xs) {
    if (!xs.length) return NaN;
    const a = [...xs].sort((x, y) => x - y), m = a.length >> 1;
    return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
  }
  /* 'gagne' | 'perdu' | 'nul' (moins de 2 bouteilles notées, ou bouteille sans note) */
  function defiOutcome(s, v, means = rawMeans(s)) {
    if (!v.defi) return null;
    const vals = Object.values(means);
    const mean = means[v.bottleNum];
    if (vals.length < 2 || mean == null) return 'nul';
    return mean < medianOf(vals) - EPS ? 'gagne' : 'perdu';
  }
  function predictionOk(s, num, means = rawMeans(s)) {
    const b = s.bottles[num], mean = means[num];
    return b?.prediction != null && mean != null && Math.abs(b.prediction - mean) <= C.PREDICTION_TOLERANCE + EPS;
  }
  function defiEffects(s, num) {
    const b = s.bottles[num];
    if (!s.votes.some(v => v.defi)) return { received: 0, won: 0, lost: 0, shield: false, receivedMalus: 0, shieldRelief: 0, failMalus: 0 };
    const means = rawMeans(s);
    const won = s.votes.filter(v => v.bottleNum === num && defiOutcome(s, v, means) === 'gagne').length;
    const received = s.votes.filter(v => v.bottleNum === num && v.defi).length;
    const lost = s.votes.filter(v => v.voterKey === b.ownerKey && defiOutcome(s, v, means) === 'perdu').length;
    const receivedMalus = won * C.DEFI_SUCCESS_MALUS;
    const shield = predictionOk(s, num, means);
    return {
      received, won, lost, shield,
      receivedMalus: neg(receivedMalus),
      shieldRelief: shield ? Math.min(C.PREDICTION_SHIELD, receivedMalus) : 0,
      failMalus: neg(lost * C.DEFI_FAIL_MALUS),
    };
  }

  /* ---- Détail complet d'une bouteille ---- */
  function bottleBreakdown(s, num) {
    const b  = s.bottles[num];
    const ch = charclageEffects(s, num);
    const df = defiEffects(s, num);
    const parts = {
      prix:          priceBonus(b.price, isBullesSoiree(s)),
      achat:         shopBonus(b.shop),
      distance:      distanceBonus(b.lat, b.lon),
      degre:         degreeBonus(s, num),
      charclageRecu: ch.receivedMalus,
      bouclier:      ch.shieldRelief,
      charclageRate: ch.failMalus,
      defiRecu:      df.receivedMalus,
      pariBouclier:  df.shieldRelief,
      defiRate:      df.failMalus,
    };
    const total = r2(Object.values(parts).reduce((a, x) => a + x, 0)) + 0; // "+ 0" convertit -0 en 0
    return { ...parts, total, meta: ch, defi: df };
  }

  return {
    priceBonus, shopBonus, distanceBonus, colorPrefBonus, degreeBonus, isHorsConcours, isBullesSoiree,
    isScoringVote, isCharclageSuccess, charclageEffects, bottleBreakdown,
    rawMeans, medianOf, defiOutcome, predictionOk, defiEffects,
  };
})();