/* =========================================================
 * DEBUG — Diagnostic depuis la console (F12)
 *   LHVC.Debug.report()        → cohérence des données
 *   LHVC.Debug.explain(3)      → calcul détaillé de la bouteille 3
 *   LHVC.Debug.explainMember('marius')
 *   LHVC.Debug.progress()      → qui n'a pas encore voté
 *   LHVC.Debug.priceCurve()    → barème prix de 1 à 20 €
 *   LHVC.Debug.snapshot() / restore()
 * ========================================================= */
LHVC.Debug = (() => {
  const C = LHVC.Config;
  const get = () => LHVC.State.get();

  /* ---- Vérifie que les données sont cohérentes entre elles ---- */
  function checkInvariants(s = get()) {
    const p = [];
    for (const [k, m] of Object.entries(s.members)) {
      const b = s.bottles[m.bottleNum];
      if (!b) p.push(`Membre ${k} : bouteille n°${m.bottleNum} absente`);
      else if (b.ownerKey !== k) p.push(`Membre ${k} : la bouteille n°${m.bottleNum} appartient à ${b.ownerKey}`);

      const sh = s.votes.filter(v => v.voterKey === k).reduce((a, v) => a + (v.shields || 0), 0);
      if (sh !== m.shieldsUsed) p.push(`${k} : shieldsUsed=${m.shieldsUsed} mais ${sh} dans les votes`);
      if (m.shieldsUsed > C.SHIELD_MAX_PER_MEMBER) p.push(`${k} : trop de boucliers (${m.shieldsUsed})`);

      const ch = s.votes.filter(v => v.voterKey === k && v.charcleTarget).length;
      if (ch !== m.charclagesUsed) p.push(`${k} : charclagesUsed=${m.charclagesUsed} mais ${ch} dans les votes`);
    }
    for (const [n, b] of Object.entries(s.bottles))
      if (!s.members[b.ownerKey]) p.push(`Bouteille n°${n} : propriétaire "${b.ownerKey}" inconnu`);

    const seen = new Set();
    s.votes.forEach((v, i) => {
      const id = `${v.bottleNum}|${v.voterKey}`;
      if (seen.has(id)) p.push(`Vote en double : ${id}`);
      seen.add(id);
      if (!s.members[v.voterKey]) p.push(`Vote #${i} : votant "${v.voterKey}" inconnu`);
      if (!s.bottles[v.bottleNum]) p.push(`Vote #${i} : bouteille n°${v.bottleNum} inconnue`);
      if (!(v.note >= C.NOTE_MIN && v.note <= C.NOTE_MAX)) p.push(`Vote #${i} : note hors bornes (${v.note})`);
      if (v.charcleTarget && v.charcleTarget === v.voterKey) p.push(`Vote #${i} : auto-charclage`);
      if (v.charcleTarget && s.bottles[v.bottleNum]?.ownerKey === v.voterKey) p.push(`Vote #${i} : charclage sur sa propre bouteille`);
    });

    Object.entries(s.labelVotes).forEach(([k, n]) => {
      if (s.bottles[n]?.ownerKey === k) p.push(`Étiquette : ${k} a voté pour sa propre bouteille`);
      if (!s.bottles[n]) p.push(`Étiquette : ${k} a voté pour une bouteille inconnue (${n})`);
    });
    if (s.currentBottle != null && !s.bottles[s.currentBottle]) p.push(`currentBottle (${s.currentBottle}) n'existe pas`);
    return p;
  }

  function report() {
    const p = checkInvariants();
    p.length ? console.warn(`⚠️ ${p.length} incohérence(s)`, p) : console.log('%c✅ État cohérent', 'color:green');
    return p;
  }

  /* ---- Recherche les NaN dans les résultats (souvent un champ vide) ---- */
  function findNaN(results) {
    const out = [];
    results.bottles.forEach(r => ['rawMean', 'std', 'general', 'normalized', 'olympic', 'qp'].forEach(f => {
      if (Number.isNaN(r[f])) out.push(`Bouteille n°${r.num}.${f}`);
    }));
    results.members.forEach(m => ['raspi', 'empegue', 'charclSuccess', 'charclFail'].forEach(f => {
      if (Number.isNaN(m[f])) out.push(`Membre ${m.key}.${f}`);
    }));
    return out;
  }

  /* ---- Détail du calcul d'une bouteille ---- */
  function explain(num) {
    const s = get(), b = s.bottles[num];
    if (!b) return console.warn(`Bouteille n°${num} inconnue`);
    const Sc = LHVC.Scoring;
    console.group(`🍷 Bouteille n°${num} — apportée par ${s.members[b.ownerKey]?.name}`);
    console.table({ ...b, distanceKm: b.lat != null ? Math.round(LHVC.Geo.distanceFromMarseille(b.lat, b.lon)) : '—' });
    console.table(s.votes.filter(v => v.bottleNum === num).map(v => ({
      votant: v.voterKey,
      compte: Sc.isScoringVote(s, v),
      note: v.note,
      bonusCouleur: Sc.colorPrefBonus(s.members[v.voterKey].favColor, b.color),
      degre: v.degreeGuess, ecartDegre: +(v.degreeGuess - b.degree).toFixed(2),
      prix: v.priceGuess, ecartPrix: +(v.priceGuess - b.price).toFixed(2),
      charclage: v.charcleTarget ?? '', reussi: v.charcleTarget ? Sc.isCharclageSuccess(s, v) : '',
      boucliers: v.shields,
    })));
    const { meta, ...parts } = Sc.bottleBreakdown(s, num);
    console.table(parts);
    console.log('Méta charclage :', meta);
    console.groupEnd();
  }

  function explainMember(key) {
    const s = get(), m = s.members[key];
    if (!m) return console.warn(`Membre "${key}" inconnu. Clés :`, Object.keys(s.members));
    console.group(`👤 ${m.name}`);
    console.table(m);
    console.table(s.votes.filter(v => v.voterKey === key));
    console.groupEnd();
  }

  function progress() {
    const s = get();
    const rows = Object.keys(s.bottles).map(Number).sort((a, b) => a - b).map(n => {
      const done = s.votes.filter(v => v.bottleNum === n).map(v => v.voterKey);
      return { bouteille: n, votes: done.length, manquants: Object.keys(s.members).filter(k => !done.includes(k)).join(', ') };
    });
    console.table(rows);
    return rows;
  }

  function priceCurve(from = 1, to = 20, step = 0.5) {
    const rows = [];
    for (let p = from; p <= to + 1e-9; p += step) rows.push({ prix: +p.toFixed(2), bonus: LHVC.Scoring.priceBonus(+p.toFixed(2)) });
    console.table(rows);
    return rows;
  }

  /* ---- Sauvegarde rapide avant une manipulation risquée ---- */
  const SNAP = 'lhvc_debug_snapshot';
  const snapshot = () => { localStorage.setItem(SNAP, JSON.stringify(get())); console.log('📸 Snapshot enregistré'); };
  function restore() {
    const raw = localStorage.getItem(SNAP);
    if (!raw) return console.warn('Aucun snapshot');
    localStorage.setItem(C.STORAGE_KEYS.soiree, raw);
    LHVC.State.reload();
    console.log('♻️ Snapshot restauré');
  }

  /* ---- Capture les erreurs JS non gérées ---- */
  function installErrorHandler() {
    window.addEventListener('error', e => {
      console.error('[LHVC] Erreur non gérée :', e.message, `${e.filename}:${e.lineno}`);
      LHVC.UI?.Common?.toast?.(`Erreur : ${e.message}`, 'error');
    });
  }

  return { checkInvariants, report, findNaN, explain, explainMember, progress, priceCurve,
           snapshot, restore, installErrorHandler };
})();