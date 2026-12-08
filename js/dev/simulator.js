/* =========================================================
 * SIMULATOR — Simule une soirée complète via l'API State
 *   LHVC.Sim.run({ members: 8, seed: 42 })
 *   LHVC.Sim.stress(50)
 * ⚠️ Écrase la soirée en cours (confirmation demandée hors mode test)
 * ========================================================= */
LHVC.Sim = (() => {
  const C = LHVC.Config;
  const K = (C.NOTE_MAX - C.NOTE_MIN) / 10;   // échelle : profils pensés sur 10, ramenés à NOTE_MAX (20 en v2)

  /* ---- Hasard reproductible (même graine = même soirée) ---- */
  function rng(seed) {
    return () => {
      seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const gauss   = r => Math.sqrt(-2 * Math.log(r() || 1e-9)) * Math.cos(2 * Math.PI * r());
  const clamp   = (x, a, b) => Math.min(b, Math.max(a, x));
  const roundTo = (x, step) => Math.round(x / step) * step;
  const pick    = (arr, r) => arr[Math.floor(r() * arr.length)];
  const shuffle = (arr, r) => {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };

  const NAMES = ['Marius', 'Fanny', 'César', 'Panisse', 'Escartefigue', 'Honorine',
                 'Norine', 'Félix', 'Titine', 'Momo', 'Zézette', 'Raoul'];
  const ZONES = ['provence', 'provence', 'rhone', 'rhone', 'bordeaux', 'bourgogne', 'languedoc',
                 'loire', 'alsace', 'rioja', 'toscane', 'chili', 'australie', 'afriquesud', 'georgie', ''];

  /* ---- Hypothèses de la simulation (modifiables : LHVC.Sim.run({ profile: {…} })) ----
     Les notes et la qualité sont pensées sur 10 puis ramenées à NOTE_MAX (×K). */
  const PROFILE = Object.freeze({
    favRedProb: 0.6,          // probabilité de préférer le rouge
    biasSd: 1.2,              // écart-type du caractère (généreux > 0, sévère < 0), sur 10
    priceErrMin: 1, priceErrMax: 5,       // erreur typique d'estimation du prix (€)
    degErrMin: 0.3, degErrMax: 1.5,       // erreur typique d'estimation du degré (°)
    charclRateMax: 0.5,       // probabilité max de tenter un charclage à chaque bouteille
    flairMin: 0.2, flairMax: 0.7,         // probabilité de viser le bon propriétaire
    redWineProb: 0.65,        // part de bouteilles de rouge
    priceMin: 3, priceMax: 17,            // prix des bouteilles (€, uniforme)
    degreeMin: 11.5, degreeMax: 14.5,     // degré des bouteilles
    cavisteProb: 0.3,         // part de bouteilles achetées chez un caviste
    qualityMin: 4, qualityMax: 9,         // qualité « réelle » du vin, sur 10
    noteNoiseSd: 1,           // bruit de dégustation, sur 10
    otherColorBoost: 0.3,     // penchant pour la couleur qu'on ne préfère pas (sur 10)
    shieldProb: 0.4,          // probabilité qu'un propriétaire pose 1 bouclier sur sa bouteille
  });

  /* ---- Profils des membres ---- */
  function makeMembers(n, r, P) {
    return NAMES.slice(0, n).map(name => ({
      name, key: name.toLowerCase(),
      favColor: r() < P.favRedProb ? 'rouge' : 'blanc',
      bias: gauss(r) * P.biasSd * K,          // >0 généreux, <0 sévère
      priceErr: P.priceErrMin + r() * (P.priceErrMax - P.priceErrMin),
      degErr: P.degErrMin + r() * (P.degErrMax - P.degErrMin),
      charclRate: r() * P.charclRateMax,
      flair: P.flairMin + r() * (P.flairMax - P.flairMin),
      wine: {
        color: r() < P.redWineProb ? 'rouge' : 'blanc',
        price: +clamp(P.priceMin + r() * (P.priceMax - P.priceMin), 2, 25).toFixed(2),
        degree: roundTo(P.degreeMin + r() * (P.degreeMax - P.degreeMin), 0.5),
        shop: r() < P.cavisteProb ? 'caviste' : 'supermarche',
        locationKey: pick(ZONES, r),
        quality: (P.qualityMin + r() * (P.qualityMax - P.qualityMin)) * K,   // qualité "réelle", inconnue des votants
      },
    }));
  }

  function check(res, ctx) {
    if (!res.ok) throw new Error(`[Sim] ${ctx} : ${res.error}`);
  }

  function pearson(x, y) {
    const mx = LHVC.Stats.mean(x), my = LHVC.Stats.mean(y);
    let num = 0, dx = 0, dy = 0;
    x.forEach((xi, i) => { num += (xi - mx) * (y[i] - my); dx += (xi - mx) ** 2; dy += (y[i] - my) ** 2; });
    return num / Math.sqrt(dx * dy);
  }

  /* ---- Une soirée complète ---- */
  function run({ members = 8, seed = 42, verbose = true, reveal = true, force = false, profile = {} } = {}) {
    const P = { ...PROFILE, ...profile };
    if (!C.TEST_MODE && !force && !confirm('La simulation va ÉCRASER la soirée en cours. Continuer ?')) return null;
    const r = rng(seed), S = LHVC.State;
    const n = clamp(members, 3, NAMES.length);
    S.resetSoiree();

    // 1. Arrivée : chacun pioche un numéro dans l'urne
    const ppl = makeMembers(n, r, P);
    const urn = shuffle([...Array(n)].map((_, i) => i + 1), r);
    ppl.forEach((p, i) => {
      p.num = urn[i];
      const loc = LHVC.Geo.resolve(p.wine.locationKey);
      check(S.registerMember({
        name: p.name, bottleNum: p.num, color: p.wine.color, favColor: p.favColor,
        price: p.wine.price, degree: p.wine.degree, shop: p.wine.shop,
        origin: `Simulé (${p.wine.locationKey || 'inconnu'})`, locationKey: p.wine.locationKey,
        lat: loc.lat, lon: loc.lon,
      }), `inscription ${p.name}`);
    });

    // 2. Dégustation, bouteille par bouteille
    for (const num of shuffle(ppl.map(p => p.num), r)) {
      check(S.setCurrentBottle(num), `lancement bouteille ${num}`);
      const owner = ppl.find(p => p.num === num), w = owner.wine;

      for (const p of shuffle(ppl, r)) {
        const isOwner = p === owner;
        const pref = p.favColor !== w.color ? P.otherColorBoost : 0;   // léger penchant pour l'autre couleur
        const v = {
          voterKey: p.key,
          note: clamp(roundTo(w.quality + p.bias + pref + gauss(r) * P.noteNoiseSd * K, C.NOTE_STEP), C.NOTE_MIN, C.NOTE_MAX),
          degreeGuess: +(w.degree + gauss(r) * p.degErr).toFixed(1),
          priceGuess: Math.max(1, +(w.price + gauss(r) * p.priceErr).toFixed(2)),
        };
        if (!isOwner && r() < p.charclRate) {
          const others = ppl.filter(o => o !== p);
          v.charcleTarget = (r() < p.flair ? owner : pick(others, r)).key;
        }
        if (isOwner) {
          const left = C.SHIELD_MAX_PER_MEMBER - S.get().members[p.key].shieldsUsed;
          if (left > 0 && r() < P.shieldProb) v.shields = 1;
        }
        check(S.castVote(v), `vote ${p.name} → n°${num}`);
      }
    }

    // 3. Élection de l'étiquette
    ppl.forEach(p => {
      const choices = ppl.filter(o => o !== p);
      check(S.castLabelVote(p.key, pick(choices, r).num), `étiquette ${p.name}`);
    });

    if (reveal) S.setRevealed(true);
    const results = LHVC.Rankings.computeAll(S.get());
    if (verbose) print(seed, ppl, results);
    return { seed, members: ppl, results, state: S.get(), profile: P };
  }

  /* ---- Affichage console ---- */
  function print(seed, ppl, res) {
    const quality = num => ppl.find(p => p.num === num).wine.quality;
    console.group(`🍷 Simulation — graine ${seed}, ${ppl.length} membres`);
    console.log('👥 Membres (profils cachés)');
    console.table(ppl.map(p => ({
      nom: p.name, n: p.num, vin: p.wine.color, prix: p.wine.price, degre: p.wine.degree,
      achat: p.wine.shop, zone: p.wine.locationKey || '—', qualiteCachee: +p.wine.quality.toFixed(2),
      biais: +p.bias.toFixed(2), prefere: p.favColor,
    })));
    console.log('🏆 Classement général');
    console.table([...res.bottles].sort((a, b) => b.general - a.general).map(r => ({
      n: r.num, par: r.owner, qualiteCachee: +quality(r.num).toFixed(2),
      brut: +r.rawMean.toFixed(2), general: +r.general.toFixed(2), normalise: +r.normalized.toFixed(2),
      olympique: +r.olympic.toFixed(2), ecartType: +r.std.toFixed(2), bonus: r.breakdown.total,
    })));
    console.log('🏅 Membres');
    console.table(res.members.map(m => ({
      nom: m.name, ecartMoyen: +m.deviation.toFixed(2), raspi: m.raspi, empegue: m.empegue,
      charclOK: m.charclSuccess, charclKO: m.charclFail,
    })));
    const q = res.bottles.map(r => quality(r.num));
    console.log(`📈 Corrélation qualité cachée ↔ brut : ${pearson(q, res.bottles.map(r => r.rawMean)).toFixed(3)}`
              + ` | ↔ normalisé : ${pearson(q, res.bottles.map(r => r.normalized)).toFixed(3)}`);
    const inv = LHVC.Debug?.checkInvariants() ?? [];
    inv.length ? console.warn('⚠️ Incohérences :', inv) : console.log('✅ Données cohérentes');
    console.groupEnd();
  }

  /* ---- Test de charge : beaucoup de soirées, tailles variées ---- */
  function stress(runs = 30, { silent = false } = {}) {
    const issues = [], t0 = performance.now();
    for (let i = 0; i < runs; i++) {
      const n = 3 + (i % 10), seed = 1000 + i;
      try {
        const out = run({ members: n, seed, verbose: false, force: true });
        const inv = LHVC.Debug.checkInvariants();
        const nan = LHVC.Debug.findNaN(out.results);
        if (inv.length || nan.length) issues.push({ seed, n, inv, nan });
      } catch (e) {
        issues.push({ seed, n, error: e.message });
      }
    }
    if (!silent) {
      console.log(`🏋️ ${runs} soirées en ${(performance.now() - t0).toFixed(0)} ms — ${issues.length} problème(s)`);
      if (issues.length) console.table(issues);
    }
    return issues;
  }

  return { run, stress, PROFILE, NAMES, ZONES };
})();