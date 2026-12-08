/* =========================================================
 * STATS — Fonctions mathématiques pures (testables en console)
 * ========================================================= */
LHVC.Stats = (() => {
  const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN;

  const std = a => {                        // écart-type de population
    if (a.length < 2) return 0;
    const m = mean(a);
    return Math.sqrt(mean(a.map(x => (x - m) ** 2)));
  };

  const olympicMean = a => {                // retire 1 min et 1 max si ≥ 3 notes
    if (a.length < 3) return mean(a);
    const s = [...a].sort((x, y) => x - y);
    return mean(s.slice(1, -1));
  };

  const groupBy = (arr, fn) => arr.reduce((acc, x) => {
    (acc[fn(x)] = acc[fn(x)] || []).push(x); return acc;
  }, {});

  return { mean, std, olympicMean, groupBy };
})();