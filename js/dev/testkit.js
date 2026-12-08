/* =========================================================
 * TESTKIT — describe / it / expect, sans dépendance externe
 * ========================================================= */
LHVC.Test = (() => {
  const suites = [];
  let current = null;

  function describe(name, fn) {
    current = { name, tests: [], before: null };
    suites.push(current);
    fn();
    current = null;
  }
  const it = (name, fn) => current.tests.push({ name, fn });
  const beforeEach = fn => { current.before = fn; };

  const show = v => {
    if (Object.is(v, -0)) return '-0';                 // ← NOUVEAU : rend le -0 visible
    try { return JSON.stringify(v); } catch { return String(v); }
  };
  function expect(actual) {
    const fail = msg => { throw new Error(msg); };
    return {
      toBe: e => (actual === e || Object.is(actual, e)) || fail(`attendu ${show(e)}, reçu ${show(actual)}`),      toEqual:     e => show(actual) === show(e) || fail(`attendu ${show(e)}, reçu ${show(actual)}`),
      toBeCloseTo: (e, tol = 0.01) => Math.abs(actual - e) <= tol || fail(`attendu ≈${e} (±${tol}), reçu ${actual}`),
      toBeBetween: (a, b) => (actual >= a && actual <= b) || fail(`attendu entre ${a} et ${b}, reçu ${actual}`),
      toBeTruthy:  () => !!actual || fail(`attendu vrai, reçu ${show(actual)}`),
      toBeFalsy:   () => !actual  || fail(`attendu faux, reçu ${show(actual)}`),
      toContain:   x => (actual.includes(x)) || fail(`${show(actual)} ne contient pas ${show(x)}`),
      toHaveLength: n => actual.length === n || fail(`longueur attendue ${n}, reçue ${actual.length} : ${show(actual)}`),
      toBeOk:      () => actual?.ok === true || fail(`attendu ok, erreur : "${actual?.error}"`),
      toFailWith:  frag => (actual?.ok === false && (!frag || actual.error.includes(frag)))
                           || fail(`attendu échec contenant "${frag}", reçu ${show(actual)}`),
      toThrow:     () => { try { actual(); } catch { return true; } fail('attendu une exception'); },
    };
  }

  function run({ filter = '' } = {}) {
    const results = [];
    const t0 = performance.now();
    for (const s of suites) {
      for (const t of s.tests) {
        const full = `${s.name} › ${t.name}`;
        if (filter && !full.toLowerCase().includes(filter.toLowerCase())) continue;
        try {
          s.before?.();
          t.fn();
          results.push({ suite: s.name, test: t.name, ok: true });
        } catch (e) {
          results.push({ suite: s.name, test: t.name, ok: false, error: e.message });
          console.error(`❌ ${full}`, e);
        }
      }
    }
    const failed = results.filter(r => !r.ok);
    console.log(`%c${results.length - failed.length}/${results.length} tests OK (${(performance.now() - t0).toFixed(0)} ms)`,
      `color:${failed.length ? 'red' : 'green'};font-weight:bold;font-size:14px`);
    if (failed.length) console.table(failed);
    return results;
  }

  return { describe, it, beforeEach, expect, run };
})();