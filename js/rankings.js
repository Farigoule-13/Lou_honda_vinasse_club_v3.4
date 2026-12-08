/* =========================================================
 * RANKINGS — Calcule toutes les données des classements.
 * N'affiche rien : renvoie des objets que ui/results.js met en forme.
 * ========================================================= */
LHVC.Rankings = (() => {
  const C = LHVC.Config, St = LHVC.Stats, Sc = LHVC.Scoring;
  const EPS = 1e-9;

  function noteOf(s, v, withPref) {
    if (!withPref || (Sc.isBullesSoiree(s) && !C.BULLES_COLOR_PREF)) return v.note;
    return v.note + Sc.colorPrefBonus(s.members[v.voterKey].favColor, s.bottles[v.bottleNum].color);
  }

  /* Normalisation : z-score par votant, remis à l'échelle globale.
     Un votant qui note tout à 9 ou tout à 3 pèse ainsi moins lourd. */
  function normalizedNotes(s, withPref) {
    const votes = s.votes.filter(v => Sc.isScoringVote(s, v));
    const all = votes.map(v => noteOf(s, v, withPref));
    const gm = St.mean(all), gs = St.std(all) || 1;
    const out = new Map();
    Object.values(St.groupBy(votes, v => v.voterKey)).forEach(vs => {
      const notes = vs.map(v => noteOf(s, v, withPref));
      const m = St.mean(notes), sd = St.std(notes);
      vs.forEach((v, i) => out.set(v, sd > 0 ? gm + ((notes[i] - m) / sd) * gs : gm));
    });
    return out;
  }

  /* ---- Classements par bouteille ---- */
  function bottleRows(s) {
    const norm = normalizedNotes(s, C.APPLY_COLOR_PREF.normalized);
    return Object.keys(s.bottles).map(Number).map(num => {
      const b = s.bottles[num];
      const votes = s.votes.filter(v => v.bottleNum === num && Sc.isScoringVote(s, v));
      const raw = votes.map(v => v.note);
      const bd = Sc.bottleBreakdown(s, num);
      const bonus = kind => C.APPLY_BONUS[kind] ? bd.total : 0;
      return {
        num, bottle: b, owner: s.members[b.ownerKey]?.name ?? '?', nVotes: votes.length, breakdown: bd,
        rawMean:    St.mean(raw),
        std:        St.std(raw),
        general:    St.mean(votes.map(v => noteOf(s, v, C.APPLY_COLOR_PREF.general))) + bonus('general'),
        normalized: St.mean(votes.map(v => norm.get(v))) + bonus('normalized'),
        olympic:    St.olympicMean(votes.map(v => noteOf(s, v, C.APPLY_COLOR_PREF.olympic))) + bonus('olympic'),
        qp:         St.mean(raw) / b.price,
      };
    }).filter(r => r.nVotes > 0);
  }

  /* ---- Nombre de bouteilles où le membre a été le plus proche ---- */
  function closestCount(s, k, guessField, realField) {
    let count = 0;
    Object.keys(s.bottles).map(Number).forEach(num => {
      const votes = s.votes.filter(v => v.bottleNum === num && Sc.isScoringVote(s, v) && !isNaN(v[guessField]));
      if (!votes.length) return;
      const real = s.bottles[num][realField];
      const best = Math.min(...votes.map(v => Math.abs(v[guessField] - real)));
      if (votes.some(v => v.voterKey === k && Math.abs(v[guessField] - real) - best < EPS)) count++;
    });
    return count;
  }

  /* ---- Trophées individuels ---- */
  function memberRows(s, rows) {
    const meanByBottle = Object.fromEntries(rows.map(r => [r.num, r.rawMean]));
    const means = Sc.rawMeans(s);
    return Object.entries(s.members).map(([k, m]) => {
      const my = s.votes.filter(v => v.voterKey === k && Sc.isScoringVote(s, v) && meanByBottle[v.bottleNum] != null);
      const charcl = s.votes.filter(v => v.voterKey === k && v.charcleTarget);
      const success = charcl.filter(v => Sc.isCharclageSuccess(s, v)).length;
      return {
        key: k, name: m.name,
        deviation: St.mean(my.map(v => v.note - meanByBottle[v.bottleNum])), // <0 sévère, >0 généreux
        raspi: closestCount(s, k, 'priceGuess', 'price'),
        empegue: closestCount(s, k, 'degreeGuess', 'degree'),
        charclSuccess: success,
        charclFail: charcl.length - success,
        defiWon: s.votes.filter(v => v.voterKey === k && Sc.defiOutcome(s, v, means) === 'gagne').length,
        defiLost: s.votes.filter(v => v.voterKey === k && Sc.defiOutcome(s, v, means) === 'perdu').length,
        mots: s.votes.filter(v => v.voterKey === k && v.mot).length,
      };
    });
  }

  function labelRows(s) {
    const counts = {};
    Object.values(s.labelVotes).forEach(n => counts[n] = (counts[n] || 0) + 1);
    return Object.entries(counts).map(([num, votes]) => ({
      num: Number(num), votes, owner: s.members[s.bottles[num]?.ownerKey]?.name ?? '?',
    })).sort((a, b) => b.votes - a.votes);
  }

  /* Renvoie TOUS les ex-aequo */
  function topBy(list, key, desc = true) {
    const valid = list.filter(x => !isNaN(x[key]));
    if (!valid.length) return [];
    const best = desc ? Math.max(...valid.map(x => x[key])) : Math.min(...valid.map(x => x[key]));
    return valid.filter(x => Math.abs(x[key] - best) < EPS);
  }

  function computeAll(s) {
    const bottles = bottleRows(s);
    return { bottles, members: memberRows(s, bottles), labels: labelRows(s) };
  }

  return { computeAll, topBy, normalizedNotes };
})();