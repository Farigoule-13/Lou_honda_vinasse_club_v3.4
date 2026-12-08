/* =========================================================
 * DEMO — Fausse soirée (8 Marseillais, 8 bouteilles) pour la
 * page de test : on peut faire défiler TOUS les écrans de la
 * télé et toutes les annonces sans toucher à la vraie partie.
 * ========================================================= */
const { buildSlides } = require('./reveal');
const { computeAnnouncements } = require('./announce');

const NAMES = ['Marius', 'Fanny', 'César', 'Panisse', 'Escartefigue', 'Honorine', 'Norine', 'M. Brun'];
const ZONES = ['provence', 'rhone', 'bordeaux', 'chili', 'languedoc', 'corse', 'toscane', 'australie'];
const ORIGINS = ['Bandol', 'Côtes-du-Rhône', 'Médoc', 'Carménère', 'Corbières', 'Patrimonio', 'Chianti', 'Shiraz'];
const PRICES = [4.5, 6.9, 8, 9.5, 11, 12.5, 5.2, 15];
const DEGREES = [12.5, 13, 13.5, 14, 12, 13, 12.5, 14.5];
const QUALITY = [13, 11, 15, 9, 12, 16, 8, 14];          // qualité « cachée » des vins (sur 20)

const key = n => n.toLowerCase();
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

function fakeState(LHVC) {
  const s = { version: 1, currentBottle: null, revealed: true, members: {}, bottles: {}, votes: [], labelVotes: {} };
  NAMES.forEach((n, i) => {
    const loc = LHVC.Geo.resolve(ZONES[i]);
    s.members[key(n)] = { name: n, bottleNum: i + 1, favColor: i % 3 ? 'rouge' : 'blanc', shieldsUsed: 0, charclagesUsed: 0 };
    s.bottles[i + 1] = {
      num: i + 1, ownerKey: key(n), color: i % 3 === 1 ? 'blanc' : 'rouge', price: PRICES[i], degree: DEGREES[i],
      shop: i % 4 === 3 ? 'caviste' : 'supermarche', origin: ORIGINS[i], locationKey: ZONES[i], lat: loc.lat, lon: loc.lon,
    };
  });
  const bias = [1.5, -2, 0.5, 2.5, -1, 0, -3, 1];
  for (let b = 1; b <= 8; b++) {
    NAMES.forEach((n, v) => {
      s.votes.push({
        bottleNum: b, voterKey: key(n),
        note: clamp(Math.round((QUALITY[b - 1] + bias[v] + (((b * 7 + v * 3) % 5) - 2) * 0.8) * 2) / 2, 0, 20),
        degreeGuess: Math.round((DEGREES[b - 1] + (((b + v) % 5) - 2) * 0.4) * 10) / 10,
        priceGuess: Math.round((PRICES[b - 1] + (((b * 3 + v) % 7) - 3) * 0.9) * 100) / 100,
        charcleTarget: null, shields: 0,
      });
    });
  }
  const vote = (b, who) => s.votes.find(v => v.bottleNum === b && v.voterKey === key(who));
  const charcle = (b, who, target) => { vote(b, who).charcleTarget = key(target); s.members[key(who)].charclagesUsed++; };
  charcle(1, 'Fanny', 'Marius'); charcle(1, 'César', 'Marius');              // réussis
  charcle(2, 'Panisse', 'César');                                             // raté
  charcle(3, 'Honorine', 'César'); vote(3, 'César').shields = 1; s.members.césar.shieldsUsed = 1;          // percé
  charcle(4, 'Marius', 'Panisse'); vote(4, 'Panisse').shields = 2; s.members.panisse.shieldsUsed = 2;      // bloqué
  charcle(6, 'Escartefigue', 'Fanny');                                        // raté
  NAMES.forEach((n, i) => { s.labelVotes[key(n)] = ((i + 2) % 8) + 1; });
  return s;
}

/* Les scènes proposées sur la page de test */
const SCENES = {
  accueil: 'Accueil (inscriptions)', pret: 'Partie lancée', vote: 'Vote en cours (5/8)', tous: 'Tout le monde a voté',
  fin: 'Fin de la dégustation',
  reussi: 'Charclage réussi', perce: 'Bouclier percé', bloque: 'Charclage bloqué', rate: 'Charclage raté',
  combo: 'Réussi + raté sur la même bouteille', trio: 'Réussi à trois charcleurs',
};

const EVENTS = {
  reussi: [{ type: 'reussi', charcleurs: ['César', 'Fanny'], charcle: 'Marius', malus: 2, shields: 0 }],
  perce: [{ type: 'perce', charcleurs: ['Honorine'], charcle: 'César', malus: 0.5, shields: 1 }],
  bloque: [{ type: 'bloque', charcleurs: ['Marius'], shields: 2 }],
  rate: [{ type: 'rate', charcleurs: ['Panisse'], malus: 1 }],
  combo: [{ type: 'reussi', charcleurs: ['Norine'], charcle: 'Escartefigue', malus: 1, shields: 0 },
          { type: 'rate', charcleurs: ['M. Brun', 'Fanny'], malus: 1 }],
  trio: [{ type: 'reussi', charcleurs: ['Fanny', 'Honorine', 'Panisse'], charcle: 'M. Brun', malus: 3, shields: 0 }],
};

/* Fabrique une réponse identique à /api/tv pour la scène demandée */
function demoTv(LHVC, scene, { join, id, now, slide = 0 }) {
  const all = NAMES.map(n => ({ name: n, voted: true, label: true })).sort((a, b) => a.name.localeCompare(b.name));
  const base = {
    phase: 'pause', currentBottle: 4, voted: 8, total: 8, members: all,
    bottleCount: 8, tastedCount: 4, labelVotes: 0, nextAt: null, now, anonMode: 'tirage', join,
    slide: null, slideIndex: 0, slideCount: 0, annonces: null, demo: { scene, id },
  };
  if (scene === 'accueil') return { ...base, phase: 'accueil', currentBottle: null, tastedCount: 0, total: 5, voted: 0,
    members: all.slice(0, 5).map(m => ({ ...m, voted: false })) };
  if (scene === 'pret') return { ...base, phase: 'pret', currentBottle: null, tastedCount: 0, voted: 0, members: all.map(m => ({ ...m, voted: false })) };
  if (scene === 'vote') return { ...base, phase: 'degustation', voted: 5, members: all.map((m, i) => ({ ...m, voted: i % 3 !== 1 })) };
  if (scene === 'tous') return base;
  if (scene === 'fin') return { ...base, phase: 'fin', tastedCount: 8, labelVotes: 6 };
  if (EVENTS[scene]) return { ...base, annonces: { bottle: 4, id, events: EVENTS[scene] } };
  if (scene === 'revelation') {
    const slides = buildSlides(LHVC, fakeState(LHVC));
    const i = clamp(Number(slide) || 0, 0, slides.length - 1);
    return { ...base, phase: 'revelation', slide: slides[i], slideIndex: i, slideCount: slides.length };
  }
  return null;
}

/* =========================================================
 * SIMULATION ÉCLAIR — une partie factice complète jouée toute
 * seule sur l'aperçu (et la télé si demandé) : arrivées, votes
 * un par un, annonces de charclage, révélation diapo par diapo.
 * Durée : ≈ 2 min 50 en ×1, ≈ 2 min en ×2, ≈ 1 min 40 en ×4
 * (les annonces gardent leur durée pour qu'on les voie en entier).
 * ========================================================= */
const ORDER = [3, 1, 6, 2, 8, 4, 7, 5];
const cache = new Map();

function simTimeline(LHVC, speed) {
  const k = 1 / (speed || 1);
  if (cache.has(k)) return cache.get(k);
  const s = fakeState(LHVC), C = LHVC.Config;
  const slides = buildSlides(LHVC, s);
  const steps = [];
  const add = (dur, frame, label) => steps.push({ dur, frame, label });
  for (let i = 1; i <= NAMES.length; i++) add(0.5 * k, { scene: 'accueil', count: i }, `Arrivée de ${NAMES[i - 1]}`);
  add(1.5 * k, { scene: 'accueil', count: NAMES.length }, 'Tout le monde est là');
  add(3 * k, { scene: 'pret' }, 'Zou ! La partie commence');
  ORDER.forEach((b, idx) => {
    const perm = NAMES.map((_, i) => (i * 3 + b) % NAMES.length);         // ordre de passage dans l'isoloir
    for (let v = 0; v <= NAMES.length; v++)
      add((v === 0 ? 1.8 : 0.45) * k, { scene: 'vote', bottle: b, idx, voted: v, perm }, `Bouteille n°${b} : ${v}/${NAMES.length} votes`);
    const ann = computeAnnouncements(C, s, b);
    const last = idx === ORDER.length - 1;
    add(ann ? 10 * ann.events.length + 1 : 2.5 * k, { scene: last ? 'fin' : 'tous', bottle: b, idx, ann },
        ann ? `Annonces de charclage (n°${b})` : `Tout le monde a voté (n°${b})`);
  });
  add(3 * k, { scene: 'fin', bottle: ORDER[ORDER.length - 1], idx: ORDER.length - 1, labels: true }, 'Vote pour la plus belle étiquette');
  const SLIDE_SEC = { intro: 4, awards: 7, ranking: 6, table: 7 };
  slides.forEach((sl, i) => add(Math.max(3.5, (SLIDE_SEC[sl.type] + (sl.podium ? 3 : 0)) * k), { scene: 'revelation', slide: i }, `Révélation : ${sl.title}`));
  let t = 0;
  steps.forEach(st => { st.start = t; t += st.dur; });
  const out = { steps, total: t, slides };
  cache.set(k, out);
  return out;
}

function simElapsed(sim, now) { return sim.elapsedMs / 1000 + (sim.resumedAt ? (now - sim.resumedAt) / 1000 : 0); }

function simProgress(LHVC, sim, now) {
  const tl = simTimeline(LHVC, sim.speed);
  const t = Math.min(simElapsed(sim, now), tl.total);
  const step = tl.steps.find(st => t < st.start + st.dur) || tl.steps[tl.steps.length - 1];
  return { t, total: tl.total, label: step.label, paused: !sim.resumedAt, done: t >= tl.total, speed: sim.speed, step };
}

/* Changer de vitesse en cours de route : on reste au même moment de la partie
   (même étape, même avancement dans l'étape), seule la suite va plus ou moins vite. */
function simSetSpeed(LHVC, sim, speed, now) {
  const from = simTimeline(LHVC, sim.speed), to = simTimeline(LHVC, speed);
  const t = Math.min(simElapsed(sim, now), from.total);
  const i = from.steps.findIndex(st => t < st.start + st.dur);
  const idx = i === -1 ? from.steps.length - 1 : i;
  const a = from.steps[idx], b = to.steps[idx] || to.steps[to.steps.length - 1];
  const frac = a.dur ? Math.min(1, (t - a.start) / a.dur) : 0;
  const nt = t >= from.total ? to.total : b.start + frac * b.dur;
  return { ...sim, speed, elapsedMs: nt * 1000, resumedAt: sim.resumedAt ? now : null };
}

function simTv(LHVC, sim, { join, id, now }) {
  const p = simProgress(LHVC, sim, now), f = p.step.frame, tl = simTimeline(LHVC, sim.speed);
  const sorted = NAMES.map(n => ({ name: n })).sort((a, b) => a.name.localeCompare(b.name));
  const base = {
    phase: 'pause', currentBottle: null, voted: 0, total: NAMES.length, members: [], bottleCount: NAMES.length,
    tastedCount: 0, labelVotes: 0, nextAt: null, now, anonMode: 'tirage', join,
    slide: null, slideIndex: 0, slideCount: 0, annonces: null, demo: { scene: 'simulation', id },
  };
  if (f.scene === 'accueil') {
    const here = NAMES.slice(0, f.count);
    return { ...base, phase: 'accueil', total: f.count, members: sorted.filter(m => here.includes(m.name)).map(m => ({ ...m, voted: false, label: false })) };
  }
  if (f.scene === 'pret') return { ...base, phase: 'pret', members: sorted.map(m => ({ ...m, voted: false, label: false })) };
  if (f.scene === 'vote') {
    const done = new Set(f.perm.slice(0, f.voted).map(i => NAMES[i]));
    return { ...base, phase: 'degustation', currentBottle: f.bottle, voted: f.voted, tastedCount: f.idx,
      members: sorted.map(m => ({ ...m, voted: done.has(m.name), label: false })) };
  }
  if (f.scene === 'tous' || f.scene === 'fin') {
    return { ...base, phase: f.scene === 'fin' ? 'fin' : 'pause', currentBottle: f.bottle, voted: NAMES.length,
      tastedCount: f.idx + 1, labelVotes: f.labels ? NAMES.length : 0,
      members: sorted.map(m => ({ ...m, voted: true, label: !!f.labels })),
      annonces: f.ann ? { ...f.ann, id: `${id}-${f.bottle}` } : null };
  }
  return { ...base, phase: 'revelation', slide: tl.slides[f.slide], slideIndex: f.slide, slideCount: tl.slides.length };
}

module.exports = { demoTv, fakeState, simTimeline, simProgress, simSetSpeed, simTv, SCENES, NAMES };
