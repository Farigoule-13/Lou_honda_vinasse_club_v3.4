/* =========================================================
 * API — Logique des routes, sans HTTP (testable directement).
 *
 * Règles d'or :
 *  1. Un téléphone ne reçoit QUE ses propres données.
 *  2. La télé et l'animateur ne reçoivent JAMAIS le lien
 *     « bouteille → propriétaire » avant la révélation.
 *     L'animateur joue lui aussi à l'aveugle.
 * ========================================================= */
const { buildSlides, resultOf } = require('./reveal');
const { wifiQrText } = require('./settings');
const { createJsonFile } = require('./file-storage');
const { createBackups, validate, summary, FORMAT } = require('./backup');
const { demoTv, simTv, simProgress, simSetSpeed, SCENES } = require('./demo');
const { computeAnnouncements } = require('./announce');
const { bottleCard } = require('./decouvert');

const VERSION = (() => { try { return require('fs').readFileSync(require('path').join(__dirname, '..', '..', 'VERSION'), 'utf8').trim(); } catch { return '?'; } })();

function createApi({
  LHVC, auth, tickets, settings,
  runtime = createJsonFile(null, { revealStep: 0, nextAt: null, started: false, late: [], sealed: {} }),
  adminPin, now = Date.now, rng = Math.random, backups = createBackups(null),
  network = { hosts: () => [], pickHost: () => 'localhost', port: 3000 },
  mode = 'pc',                                   // 'pc' (normal), 'savim' (appli du salon) ou 'android' (soirée sur le téléphone de l'hôte)
}) {
  const { State, Config: C, Geo, Storage } = LHVC;
  const ADMIN_PIN = String(adminPin ?? process.env.LHVC_ADMIN_PIN ?? C.ADMIN_PIN);

  const ok = (d = {}) => ({ ok: true, ...d });
  const fail = error => ({ ok: false, error });
  /* L'état de la soirée, avec son thème (🍷 vins ou 🫧 bulles) : les calculs en dépendent (hors concours, barème des bulles) */
  const S = () => { const s = State.get(); s.theme = settings.get().theme || 'vins'; return s; };
  const isHC = (s, n) => n != null && LHVC.Scoring.isHorsConcours(s, n);
  const keyOf = name => String(name ?? '').trim().toLowerCase();
  const num = v => Number.parseFloat(String(v ?? '').replace(',', '.'));
  const rt = () => runtime.get();
  const setRt = patch => runtime.set({ ...rt(), ...patch });

  /* ================= Lecture de l'état (sans secret) ================= */
  const memberKeys = s => Object.keys(s.members);
  const votersOf = (s, n) => (n == null ? [] : s.votes.filter(v => v.bottleNum === n).map(v => v.voterKey));
  /* Mode « Tout à découvert » (v2.7) : on sait qui a apporté quoi, le propriétaire présente sa bouteille
     au lieu de la noter. Hors de ce mode, RIEN ne change. */
  const isOpen = () => settings.get().anonMode === 'decouvert';
  /* Qui doit voter pour la bouteille n : tout le monde, sauf (à découvert) son propriétaire */
  const expectedOf = (s, n, open = isOpen()) => {
    const owner = open ? s.bottles[n]?.ownerKey : null;
    return memberKeys(s).filter(k => k !== owner);
  };
  const progressOf = (s, n) => {
    const exp = expectedOf(s, n), voters = votersOf(s, n);
    return { voted: exp.filter(k => voters.includes(k)).length, total: exp.length };
  };
  const tastedSet = s => new Set(s.votes.map(v => v.bottleNum));
  const untasted = s => {
    const t = tastedSet(s);
    return Object.keys(s.bottles).map(Number).filter(n => !t.has(n) && n !== s.currentBottle);
  };
  const allVoted = s => {
    if (s.currentBottle == null || !memberKeys(s).length) return false;
    const p = progressOf(s, s.currentBottle);
    return p.voted >= p.total;
  };

  /* ---- Bouteilles scellées ----
     Dès que tous les présents ont voté pour une bouteille, elle est SCELLÉE pour toujours :
     ses votes ne se modifient plus, même si un retardataire s'inscrit ensuite (sinon le total
     remonte et quelqu'un pourrait retirer un charclage raté après l'avoir vu annoncé).
     Un retardataire peut encore la noter, mais sans charclage (il a vu l'annonce). */
  const sealedMap = () => rt().sealed || {};
  const isSealed = n => n != null && sealedMap()[n] != null;
  function sealIfComplete() {
    const s = S(), n = s.currentBottle;
    if (n != null && !s.revealed && !isSealed(n) && allVoted(s)) setRt({ sealed: { ...sealedMap(), [n]: now() } });
  }
  /* Sauvegarde d'avant la v2.4 : on scelle les bouteilles où tous les inscrits ont voté */
  function deriveSealed(s, open = false) {
    const out = {};
    Object.keys(s.bottles).map(Number).forEach(b => {
      const vs = s.votes.filter(v => v.bottleNum === b);
      const exp = expectedOf(s, b, open);
      if (vs.length && exp.every(k => vs.some(v => v.voterKey === k))) out[b] = Math.max(...vs.map(v => v.at || 0));
    });
    return out;
  }
  /* Journal des annonces (bouteilles scellées, dans l'ordre) : exactement ce que la télé a montré */
  function newsOf(s) {
    if (s.revealed || isOpen()) return [];
    return Object.entries(sealedMap()).sort((a, b) => a[1] - b[1])
      .map(([n]) => computeAnnouncements(C, s, Number(n))).filter(Boolean);
  }

  /* accueil → pret (partie lancée) → dégustation → pause (tout le monde a voté) → … → fin → révélation */
  function phaseOf(s) {
    if (s.revealed) return 'revelation';
    if (s.currentBottle == null) return tastedSet(s).size ? 'pause' : (rt().started ? 'pret' : 'accueil');
    if (!allVoted(s)) return 'degustation';
    return untasted(s).length ? 'pause' : 'fin';
  }

  /* Annonces de charclage pour la bouteille en cours, UNIQUEMENT quand tout le
     monde a voté (le règlement garde le bouclier secret jusque-là).
       reussi : charclage réussi, pas de bouclier      → charcleurs + charclé
       perce  : réussi, bouclier insuffisant (malus)   → charcleurs + charclé
       bloque : réussi, bouclier qui annule tout       → charcleurs seulement (le charclé reste caché)
       rate   : charclage raté                         → charcleurs seulement
     Un bouclier posé sans charclage n'est jamais annoncé (il trahirait le propriétaire). */
  function announcementsOf(s) {
    const n = s.currentBottle;
    if (n == null || s.revealed || !allVoted(s) || isOpen()) return null;
    return computeAnnouncements(C, s, n);
  }

  /* À découvert : la carte de la bouteille en cours (publique) et le journal des bouteilles scellées */
  const cardOf = (s, n) => (n == null ? null : bottleCard(LHVC, s, n, { sealed: isSealed(n) || (n === s.currentBottle && allVoted(s)) }));
  function journalOf(s) {
    if (!isOpen() || s.revealed) return [];
    return Object.entries(sealedMap()).sort((a, b) => a[1] - b[1])
      .map(([n]) => bottleCard(LHVC, s, Number(n), { sealed: true })).filter(Boolean);
  }
  const slidesOf = s => buildSlides(LHVC, s, { open: isOpen() });

  function joinInfo() {
    const st = settings.get();
    const host = network.pickHost(st);
    const wifi = wifiQrText(st);
    return {
      url: `http://${host}:${network.port}/`,
      host, port: network.port,
      wifi: wifi ? { ssid: st.wifiSsid, qr: wifi, open: st.wifiSecurity === 'nopass' } : null,
    };
  }

  /* ================= Lancement automatique (optionnel) ================= */
  function nextBottle() {
    const s = S();
    const left = untasted(s);
    if (!left.length) return fail('Toutes les bouteilles ont été dégustées 🎉');
    const n = left[Math.floor(rng() * left.length)];          // ordre aléatoire = plus d'anonymat
    const r = State.setCurrentBottle(n);
    setRt({ nextAt: null, started: true });
    return r.ok ? ok({ num: n }) : r;
  }

  /* Appelé à chaque requête (la télé interroge le serveur toutes les 1,5 s) */
  function tick() {
    const sec = settings.get().autoNextSec;
    const s = S();
    if (!sec || phaseOf(s) !== 'pause' || s.currentBottle == null) {
      if (rt().nextAt != null) setRt({ nextAt: null });
      return;
    }
    if (rt().nextAt == null) return setRt({ nextAt: now() + sec * 1000 });
    if (now() >= rt().nextAt) nextBottle();
  }

  /* ================= Public ================= */
  function meta() {
    const st = settings.get();
    return ok({
      version: VERSION, mode,
      anonMode: st.anonMode, theme: st.theme || 'vins',
      locationOptionsHtml: Geo.options(),
      note: { min: C.NOTE_MIN, max: C.NOTE_MAX, step: C.NOTE_STEP },
      shieldValue: C.SHIELD_VALUE, shieldForOthers: C.SHIELD_FOR_OTHERS,
      charclageSuccess: C.CHARCLAGE_SUCCESS_MALUS, charclageFail: C.CHARCLAGE_FAIL_MALUS,
      excludeOwnerVote: C.EXCLUDE_OWNER_VOTE,
      defiMax: C.DEFI_MAX_PER_MEMBER, defiSuccess: C.DEFI_SUCCESS_MALUS, defiFail: C.DEFI_FAIL_MALUS,
      predictionTolerance: C.PREDICTION_TOLERANCE, predictionShield: C.PREDICTION_SHIELD,
      extremeLow: C.EXTREME_NOTE_LOW, extremeHigh: C.EXTREME_NOTE_HIGH,
      names: Object.values(S().members).map(m => m.name).sort((a, b) => a.localeCompare(b)),
    });
  }

  function ticketInfo(b) {
    const t = tickets.lookup(b.t);
    if (!t) return fail('Ticket inconnu. Vérifie que tu as scanné le bon QR code.');
    return ok({ num: t.num, used: t.used });
  }

  function drawNumber() {
    const used = new Set(Object.keys(S().bottles).map(Number));
    const max = Math.max(settings.get().tirageMax, used.size + 1);
    const free = [];
    for (let i = 1; i <= max; i++) if (!used.has(i)) free.push(i);
    return free[Math.floor(rng() * free.length)];
  }

  /* Type de bulles saisi à l'inscription : '' (vin tranquille), 'champagne', 'cremant' ou 'autre' */
  const yes = x => x === true || x === 'true' || x === 'on' || x === '1' || x === 1;
  const bullesOf = b => (['champagne', 'cremant', 'autre'].includes(b.bulles) ? b.bulles : '');

  function register(b) {
    if (S().revealed) return fail('La soirée est terminée : les résultats sont révélés.');
    const mode = settings.get().anonMode;
    const pin = String(b.pin ?? '');
    if (!/^\d{4}$/.test(pin)) return fail('Le code secret doit contenir exactement 4 chiffres.');
    const name = String(b.name ?? '').trim().slice(0, 30);
    if (!name) return fail('Nom obligatoire.');

    let bottleNum, ticket = null;
    if (mode === 'tickets') {
      ticket = tickets.lookup(b.ticket);
      if (!ticket) return fail("Scanne le QR code de ton ticket pour t'inscrire.");
      if (ticket.used) return fail('Ce ticket a déjà servi. Pioche-en un autre ou appelle l’animateur.');
      bottleNum = ticket.num;
    } else if (mode === 'tirage') {
      bottleNum = drawNumber();
    } else if (mode === 'decouvert') {                            // à découvert : numéros dans l'ordre d'arrivée
      const used = new Set(Object.keys(S().bottles).map(Number));
      bottleNum = 1; while (used.has(bottleNum)) bottleNum++;
    } else {
      bottleNum = Number.parseInt(b.bottleNum, 10);
    }

    const loc = Geo.resolve(b.location, num(b.lat), num(b.lon));
    const res = State.registerMember({
      name, bottleNum,
      color: b.color, favColor: b.favColor,
      price: num(b.price), degree: num(b.degree),
      shop: b.shop === 'caviste' ? 'caviste' : 'supermarche',
      origin: String(b.origin ?? '').trim().slice(0, 100),
      locationKey: b.location || '', lat: loc.lat, lon: loc.lon,
      pitch: mode === 'decouvert' ? b.pitch : '', prediction: mode === 'decouvert' ? num(b.prediction) : null,
      bulles: bullesOf(b), sansAlcool: yes(b.sansAlcool),
    });
    if (!res.ok) return res;
    if (ticket) tickets.consume(ticket.token);
    const key = keyOf(name);
    if (rt().started) setRt({ late: [...(rt().late || []), key] });     // retardataire
    auth.setPin(key, pin);
    return ok({ token: auth.newSession({ role: 'member', memberKey: key }), bottleNum, mode, ...res.data });
  }

  function login(b, _sess, _token, ctx) {
    const key = keyOf(b.name);
    const pin = String(b.pin ?? '');
    if (!/^\d{4}$/.test(pin)) return fail('Le code secret contient 4 chiffres.');
    if (!S().members[key]) return fail('Nom ou code incorrect.');
    const r = auth.checkPin(key, pin, ctx?.ip);
    if (!r.ok) return r;
    return ok({ token: auth.newSession({ role: 'member', memberKey: key }), claimed: !!r.claimed });
  }

  function adminLogin(b, _sess, _token, ctx) {
    const r = auth.checkAdmin(String(b.pin ?? ''), ADMIN_PIN, ctx?.ip);
    return r.ok ? ok({ token: auth.newSession({ role: 'admin' }) }) : r;
  }

  /* ================= Démo (page de test) ================= */
  function activeDemo() {
    const d = rt().demo;
    if (!d) return null;
    if (d.until && now() > d.until) { setRt({ demo: null }); return null; }
    return d;
  }
  const demoPayload = d => ok(d.sim
    ? simTv(LHVC, d.sim, { join: joinInfo(), id: d.id, now: now() })
    : demoTv(LHVC, d.scene, { join: joinInfo(), id: d.id, now: now(), slide: d.slide }));

  function adminDemo(b) {
    const scene = String(b.scene ?? '');
    if (scene === 'simulation') {                       // partie factice jouée toute seule
      const speed = [1, 2, 4].includes(Number(b.speed)) ? Number(b.speed) : 2;
      setRt({ demo: { scene, onTv: !!b.onTv, id: `sim${now()}`, until: null, sim: { speed, elapsedMs: 0, resumedAt: now() } } });
      return ok({ demo: rt().demo });
    }
    if (!SCENES[scene] && scene !== 'revelation') return fail('Scène inconnue.');
    const sec = Math.max(0, Math.min(3600, Number.parseInt(b.seconds, 10) || 0));
    setRt({ demo: { scene, slide: Number(b.slide) || 0, onTv: !!b.onTv, id: `${now()}`, until: sec ? now() + sec * 1000 : null } });
    return ok({ demo: rt().demo });
  }
  const adminDemoStop = () => { setRt({ demo: null }); return ok(); };
  function adminDemoPause(b) {
    const d = activeDemo();
    if (!d?.sim) return fail('Aucune simulation en cours.');
    const sim = { ...d.sim };
    if (b.play) { if (!sim.resumedAt) sim.resumedAt = now(); }
    else if (sim.resumedAt) { sim.elapsedMs += now() - sim.resumedAt; sim.resumedAt = null; }
    setRt({ demo: { ...d, sim } });
    return ok({ demo: rt().demo });
  }
  function adminDemoSpeed(b) {
    const d = activeDemo();
    if (!d?.sim) return fail('Aucune simulation en cours.');
    const speed = [1, 2, 4].includes(Number(b.speed)) ? Number(b.speed) : 2;
    setRt({ demo: { ...d, sim: simSetSpeed(LHVC, d.sim, speed, now()) } });
    return ok({ demo: rt().demo });
  }
  function adminDemoOnTv(b) {
    const d = activeDemo();
    if (!d) return ok();
    setRt({ demo: { ...d, onTv: !!b.onTv } });
    return ok({ demo: rt().demo });
  }
  const adminDemoInfo = () => ok({ demo: activeDemo(), scenes: SCENES,
    sim: activeDemo()?.sim ? (({ step, ...p }) => p)(simProgress(LHVC, activeDemo().sim, now())) : null,
    slideCount: demoTv(LHVC, 'revelation', { join: joinInfo(), id: 'x', now: now() }).slideCount });
  /* Aperçu de la page de test : la démo si elle tourne, sinon la vraie télé */
  function adminTvPreview() { const d = activeDemo(); return d ? demoPayload(d) : tv({}, true); }

  /* Écran télé : AUCUNE donnée secrète avant la révélation */
  function tv(b = {}, skipDemo = false) {
    const demo = skipDemo === true ? null : activeDemo();
    if (demo?.onTv) return demoPayload(demo);
    const s = S(), cur = s.currentBottle, voters = votersOf(s, cur);
    const phase = phaseOf(s), open = isOpen();
    const prog = cur == null ? { voted: voters.length, total: memberKeys(s).length } : progressOf(s, cur);
    const owner = open && cur != null ? s.bottles[cur]?.ownerKey : null;
    const out = {
      phase, currentBottle: cur, theme: s.theme, currentHC: isHC(s, cur), currentSansAlcool: !!(cur != null && s.bottles[cur]?.sansAlcool),
      voted: prog.voted, total: prog.total,
      members: Object.entries(s.members)
        .map(([k, m]) => ({ name: m.name, voted: voters.includes(k), label: s.labelVotes[k] != null, ...(k === owner ? { owner: true } : {}) }))
        .sort((a, b) => a.name.localeCompare(b.name)),
      bottleCount: Object.keys(s.bottles).length,
      tastedCount: tastedSet(s).size,
      labelVotes: Object.keys(s.labelVotes).length,
      nextAt: rt().nextAt, now: now(),
      anonMode: settings.get().anonMode,
      join: joinInfo(),
      slide: null, slideIndex: 0, slideCount: 0,
      annonces: announcementsOf(s),
      sansTele: !!settings.get().sansTele, solo: false,
      open,
      bottle: open && !s.revealed ? cardOf(s, cur) : null,          // à découvert seulement : tout est public
    };
    if (phase === 'revelation') {
      const slides = slidesOf(s);
      // Soirée sans télé : chacun feuillette sur son téléphone (?slide=n). Sinon tout le monde suit l'animateur.
      const asked = Number.parseInt(b?.slide, 10);
      out.solo = out.sansTele && Number.isInteger(asked);
      const i = Math.max(0, Math.min(out.solo ? asked : rt().revealStep, slides.length - 1));
      Object.assign(out, { slide: slides[i], slideIndex: i, slideCount: slides.length });
    }
    return ok(out);
  }

  /* ================= Membre ================= */
  function me(b, sess) {
    const s = S(), key = sess.memberKey, m = s.members[key], cur = s.currentBottle;
    const voters = votersOf(s, cur), open = isOpen();
    const my = cur == null ? null : s.votes.find(v => v.bottleNum === cur && v.voterKey === key);
    const mine = s.bottles[m.bottleNum];
    const out = {
      me: {
        name: m.name, bottleNum: m.bottleNum, favColor: m.favColor,
        shieldsLeft: C.SHIELD_MAX_PER_MEMBER - m.shieldsUsed,
        charclagesLeft: C.MAX_CHARCLAGES_PER_MEMBER == null ? null : C.MAX_CHARCLAGES_PER_MEMBER - m.charclagesUsed,
        defisLeft: C.DEFI_MAX_PER_MEMBER - (m.defisUsed || 0),
      },
      phase: phaseOf(s),
      currentBottle: cur, theme: s.theme, currentHC: isHC(s, cur), currentSansAlcool: !!(cur != null && s.bottles[cur]?.sansAlcool),
      isOwner: cur != null && s.bottles[cur]?.ownerKey === key,      // envoyé UNIQUEMENT au concerné
      hasVoted: !!my,
      myVote: my ? { note: my.note, degreeGuess: my.degreeGuess, priceGuess: my.priceGuess,
                     charcleTarget: my.charcleTarget ? s.members[my.charcleTarget]?.name ?? null : null, shields: my.shields,
                     defi: !!my.defi, mot: my.mot || '', champGuess: my.champGuess || '' } : null,
      progress: cur == null ? { voted: 0, total: memberKeys(s).length } : progressOf(s, cur),
      others: Object.entries(s.members).filter(([k]) => k !== key)
        .map(([k, x]) => ({ key: k, name: x.name }))
        .sort((a, c) => a.name.localeCompare(c.name)),
      bottleNums: Object.keys(s.bottles).map(Number).sort((a, c) => a - c),   // TOUTES (exclure la sienne trahirait son numéro)
      hasLabelVoted: s.labelVotes[key] != null,
      revealed: s.revealed,
      nextAt: rt().nextAt, now: now(),
      myResult: null,
      locked: allVoted(s) || isSealed(cur),
      noSkill: isSealed(cur) && !my,                 // retardataire sur une bouteille déjà annoncée : note seulement
      news: newsOf(s),                               // annonces de charclage déjà faites (rien de plus que la télé)
      sansTele: !!settings.get().sansTele,
      // MA bouteille, pour corriger une faute de frappe (envoyée UNIQUEMENT à son propriétaire)
      myBottle: mine ? { color: mine.color, price: mine.price, degree: mine.degree, shop: mine.shop, origin: mine.origin,
                         locationKey: mine.locationKey || '', lat: mine.lat ?? null, lon: mine.lon ?? null, bulles: mine.bulles || '', sansAlcool: !!mine.sansAlcool,
                         ...(open ? { pitch: mine.pitch || '', prediction: mine.prediction ?? null } : {}),
                         editable: !s.revealed && cur !== mine.num && !s.votes.some(v => v.bottleNum === mine.num) } : null,
      open,
    };
    if (open) {
      Object.assign(out, {
        bottle: s.revealed ? null : cardOf(s, cur),                 // la bouteille en cours (publique, à découvert)
        journal: journalOf(s),                                      // les bouteilles déjà goûtées, avec leur fiche
        bottleList: Object.values(s.bottles).sort((x, y) => x.num - y.num)
          .map(x => ({ num: x.num, owner: s.members[x.ownerKey]?.name ?? '?', mine: x.ownerKey === key })),
        hasPitchVoted: (s.pitchVotes || {})[key] != null,
      });
    }
    if (s.revealed) out.myResult = resultOf(slidesOf(s), m.bottleNum);
    return ok(out);
  }

  /* Compétence secrète : '' | 'charcle:<clé>' | 'shield:<n>' */
  function parseSkill(skill) {
    const [kind, val] = String(skill ?? '').split(':');
    if (kind === 'charcle' && val) return { charcleTarget: val, shields: 0 };
    if (kind === 'shield') return { charcleTarget: null, shields: Math.max(0, Number.parseInt(val, 10) || 0) };
    return { charcleTarget: null, shields: 0 };
  }

  function vote(b, sess) {
    const s = S();
    if (s.revealed) return fail('Les résultats sont déjà révélés.');
    if (Number(b.bottleNum) !== s.currentBottle)
      return fail('La bouteille a changé entre-temps : ton écran va se mettre à jour.');
    if (isOpen()) return voteOpen(b, sess, s);
    if (isHC(s, s.currentBottle)) {                               // 🫧 hors concours : une note pour le plaisir, rien d'autre
      const r = State.castVote({ voterKey: sess.memberKey, note: num(b.note), degreeGuess: NaN, priceGuess: NaN });
      if (r.ok) setRt({ nextAt: null });
      return r;
    }
    const degreeGuess = num(b.degreeGuess), priceGuess = num(b.priceGuess);
    if (Number.isNaN(degreeGuess) || degreeGuess <= 0 || degreeGuess >= 25) return fail('Degré estimé invalide.');
    if (Number.isNaN(priceGuess) || priceGuess < 0 || priceGuess > 1000) return fail('Prix estimé invalide.');
    const skill = parseSkill(b.skill);
    if (isSealed(s.currentBottle) && (skill.charcleTarget || skill.shields))
      return fail('Cette bouteille a déjà été annoncée : tu peux la noter, mais sans charclage ni bouclier.');
    const r = State.castVote({
      voterKey: sess.memberKey,                       // identité imposée par le jeton, jamais par le corps
      note: num(b.note), degreeGuess, priceGuess,
      ...skill,
      ...(s.theme === 'bulles' && ['oui', 'non'].includes(b.champGuess) ? { champGuess: b.champGuess } : {}),
    });
    if (r.ok) setRt({ nextAt: null });
    return r;
  }

  /* Vote à découvert : une note, un mot si elle est extrême, un défi éventuel. Pas de devinettes (l'étiquette est visible). */
  function voteOpen(b, sess, s) {
    if (s.bottles[s.currentBottle]?.ownerKey === sess.memberKey)
      return fail('C’est ta bouteille : tu ne la notes pas, tu la présentes ! 🎤');
    const note = num(b.note);
    if (!(note >= C.NOTE_MIN && note <= C.NOTE_MAX)) return fail(`Note entre ${C.NOTE_MIN} et ${C.NOTE_MAX}.`);
    const mot = String(b.mot ?? '').trim().slice(0, 40);
    if ((note <= C.EXTREME_NOTE_LOW || note >= C.EXTREME_NOTE_HIGH) && !mot)
      return fail(`Une note de ${C.EXTREME_NOTE_LOW} ou moins (ou ${C.EXTREME_NOTE_HIGH} ou plus), ça s’explique : écris un mot (ex : bouchonné, fruité).`);
    const defi = (b.defi === true || b.defi === 'true' || b.defi === 'on' || b.defi === '1') && !isHC(s, s.currentBottle);
    if (defi && isSealed(s.currentBottle))
      return fail('Cette bouteille a déjà été annoncée : tu peux la noter, mais sans défi.');
    const r = State.castVote({ voterKey: sess.memberKey, note, degreeGuess: NaN, priceGuess: NaN, defi, mot });
    if (r.ok) setRt({ nextAt: null });
    return r;
  }

  function retract(b, sess) {
    const s = S();
    if (s.revealed) return fail('Les résultats sont déjà révélés.');
    if (Number(b.bottleNum) !== s.currentBottle) return fail('Trop tard : la bouteille suivante est lancée.');
    if (allVoted(s) || isSealed(s.currentBottle)) return fail('Tout le monde a voté : les votes de cette bouteille sont verrouillés.');
    const r = State.retractVote(sess.memberKey);
    if (r.ok) setRt({ nextAt: null });
    return r.ok ? ok() : r;
  }

  /* Corriger sa propre bouteille (faute de frappe), tant qu'elle n'est pas en dégustation */
  function fixBottle(b, sess) {
    const loc = Geo.resolve(b.location, num(b.lat), num(b.lon));
    const r = State.updateBottle(sess.memberKey, {
      color: b.color, favColor: b.favColor ?? null, price: num(b.price), degree: num(b.degree),
      shop: b.shop === 'caviste' ? 'caviste' : 'supermarche',
      origin: String(b.origin ?? '').trim().slice(0, 100),
      locationKey: b.location || '', lat: loc.lat, lon: loc.lon,
      ...(isOpen() ? { pitch: b.pitch, prediction: num(b.prediction) } : {}),
      ...('bulles' in b ? { bulles: bullesOf(b) } : {}),
      sansAlcool: yes(b.sansAlcool),
    });
    return r.ok ? ok() : r;
  }

  const label = (b, sess) => State.castLabelVote(sess.memberKey, b.bottleNum);
  const pitchVote = (b, sess) => (isOpen() ? State.castPitchVote(sess.memberKey, b.bottleNum) : fail('Vote du pitch : seulement à découvert.'));
  const logout = (b, sess, token) => { auth.endSession(token); return ok(); };

  /* ================= Animateur ================= */
  function overview() {
    const s = S(), cur = s.currentBottle, voters = votersOf(s, cur), open = isOpen();
    const slides = s.revealed ? slidesOf(s) : [];
    const prog = cur == null ? { voted: voters.length, total: memberKeys(s).length } : progressOf(s, cur);
    const ownerOf = n => (open ? s.members[s.bottles[n]?.ownerKey]?.name ?? '?' : undefined);   // à découvert seulement
    return ok({
      phase: phaseOf(s), currentBottle: cur, nextAt: rt().nextAt, now: now(), theme: s.theme, currentHC: isHC(s, cur), currentSansAlcool: !!(cur != null && s.bottles[cur]?.sansAlcool),
      voted: prog.voted, total: prog.total, open,
      members: Object.entries(s.members).map(([k, m]) => ({
        key: k, name: m.name, voted: voters.includes(k), labelVoted: s.labelVotes[k] != null, pinSet: auth.hasPin(k),
        owner: open && cur != null && s.bottles[cur]?.ownerKey === k,
      late: (rt().late || []).includes(k),
      })).sort((a, b) => a.name.localeCompare(b.name)),
      bottleNums: Object.keys(s.bottles).map(Number).sort((a, b) => a - b),
      tasted: [...tastedSet(s)].sort((a, b) => a - b),
      untastedCount: untasted(s).length,
      started: !!rt().started,
      bottles: Object.keys(s.bottles).map(Number).sort((a, b) => a - b).map(n => ({
        num: n, votes: votersOf(s, n).length, owner: ownerOf(n), expected: expectedOf(s, n).length, hc: isHC(s, n),
        state: n === cur ? 'current' : votersOf(s, n).length ? 'done' : 'todo',
      })),
      labelVotes: Object.keys(s.labelVotes).length,
      pitchVotes: Object.keys(s.pitchVotes || {}).length,
      revealed: s.revealed, revealStep: rt().revealStep,
      slideTitles: slides.map(sl => sl.title),
      settings: settings.get(),
      hosts: network.hosts(), join: joinInfo(), mode,
      tickets: tickets.stats(),
      demo: activeDemo(),
      version: VERSION,
    });
  }

  function adminBottle(b) {
    const r = State.setCurrentBottle(b.num);
    if (r.ok) setRt({ nextAt: null, started: true });
    return r.ok ? ok({ num: Number(b.num) }) : r;
  }
  function adminStart() {
    if (Object.keys(S().members).length < 2) return fail('Il faut au moins 2 participants inscrits.');
    setRt({ started: true });
    return ok();
  }
  function adminReveal(b) {
    const r = State.setRevealed(!!b.value);
    setRt({ revealStep: 0, nextAt: null });
    return r;
  }
  function adminSlide(b) {
    if (!S().revealed) return fail("Lance d'abord la révélation.");
    const count = slidesOf(S()).length;
    const target = b.index != null ? Number(b.index) : rt().revealStep + (Number(b.delta) || 0);
    setRt({ revealStep: Math.max(0, Math.min(count - 1, target)) });
    return ok({ revealStep: rt().revealStep, count });
  }
  function adminRemove(b) {
    const key = String(b.key ?? '');
    const m = S().members[key];
    const r = State.removeMember(key);
    if (r.ok) {
      auth.removeMember(key); if (m) tickets.release(m.bottleNum);
      const sealed = { ...sealedMap() }; if (m) delete sealed[m.bottleNum];
      setRt({ late: (rt().late || []).filter(k => k !== key), sealed });
    }
    return r;
  }
  function adminUnlock(b) {
    const key = String(b.key ?? '');
    if (!S().members[key]) return fail('Membre introuvable.');
    auth.clearPin(key);
    return ok();
  }
  /* Passer à « À découvert » ou en sortir une fois des membres inscrits trahirait (ou n'aurait plus de sens) :
     il faut d'abord une « Nouvelle soirée ». Les autres réglages restent libres (télé ou pas, etc.). */
  function adminSettings(b) {
    const cur = settings.get().anonMode;
    if ('anonMode' in b && b.anonMode !== cur && (b.anonMode === 'decouvert' || cur === 'decouvert') && memberKeys(S()).length)
      return fail('Des membres sont déjà inscrits : pour passer « À découvert » ou en sortir, faites d’abord ♻️ Nouvelle soirée.');
    if ('theme' in b && b.theme !== (settings.get().theme || 'vins') && memberKeys(S()).length)
      return fail('Des membres sont déjà inscrits : pour changer de thème (🍷 vins / 🫧 bulles), faites d’abord ♻️ Nouvelle soirée.');
    return settings.update(b);
  }
  const adminExport = () => ok({ json: Storage.exportAll() });
  /* Réinitialisation : le code animateur est redemandé (pas de fausse manip possible).
     mode 'partie'  : on recommence en gardant les inscrits (codes et téléphones restent connectés)
     mode 'soiree'  : on efface tout (nouvelle soirée) */
  function adminReset(b) {
    if (String(b.pin ?? '') !== ADMIN_PIN) return fail('Code de confirmation incorrect : rien n’a été effacé.');
    const mode = b.mode === 'partie' ? 'partie' : 'soiree';
    backups.auto(collect, mode === 'partie' ? 'avant-recommencer' : 'avant-reset', true);
    if (mode === 'partie') {
      State.restartSoiree();
      setRt({ revealStep: 0, nextAt: null, started: false, late: [], demo: null, sealed: {} });
    } else {
      State.resetSoiree(); auth.resetMembers(); tickets.releaseAll();
      setRt({ revealStep: 0, nextAt: null, started: false, late: [], demo: null, sealed: {} });
    }
    return ok({ mode });
  }
  function adminTicketsGenerate(b) {
    if (Object.keys(S().members).length) return fail('Des membres sont déjà inscrits : faites « Nouvelle soirée » avant de réimprimer.');
    tickets.generate(b.count);
    return ok(tickets.stats());
  }
  const adminTickets = () => ok({ list: tickets.list(), join: joinInfo() });

  /* ================= Sauvegardes ================= */
  const collect = () => ({
    format: FORMAT, version: 2, savedAt: new Date(now()).toISOString(),
    soiree: S(), registry: State.getRegistry(), auth: auth.dump(),
    tickets: tickets.list(), runtime: rt(), settings: settings.get(),
  });
  const stampName = () => {
    const d = new Date(now()), p = n => String(n).padStart(2, '0');
    return `lhvc_sauvegarde_${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}_${p(d.getHours())}h${p(d.getMinutes())}.json`;
  };

  const adminBackup = () => ok({ name: stampName(), data: collect() });
  const adminBackups = () => ok({ list: backups.list() });

  function adminRestore(b) {
    const obj = b.name ? backups.read(b.name) : b.data;
    if (!obj) return fail('Sauvegarde introuvable.');
    const err = validate(obj);
    if (err) return fail(err);
    backups.auto(collect, 'avant-restauration', true);          // on peut toujours revenir en arrière
    Storage.saveSoiree(obj.soiree);
    if (obj.registry) Storage.saveRegistry(obj.registry);
    State.reload();
    if (obj.auth) auth.load(obj.auth);
    else {                                                        // ancienne sauvegarde (v1) : chacun choisira un nouveau code
      auth.load({ pins: {}, sessions: {} });
      Object.keys(obj.soiree.members).forEach(k => auth.clearPin(k));
    }
    if (Array.isArray(obj.tickets)) tickets.load(obj.tickets);
    const r0 = obj.runtime || {};
    runtime.set({ demo: null, revealStep: Number(r0.revealStep) || 0, nextAt: null,
                  started: r0.started ?? Object.keys(obj.soiree.members).length > 0, late: Array.isArray(r0.late) ? r0.late : [],
                  sealed: r0.sealed && typeof r0.sealed === 'object' ? r0.sealed : deriveSealed(obj.soiree, obj.settings?.anonMode === 'decouvert') });
    if (obj.settings) settings.update(obj.settings);
    return ok({ restored: summary(obj), full: !!obj.auth });
  }

  /* ================= Table des routes ================= */
  const routes = {
    'GET /api/meta':              { role: 'public', fn: meta },
    'GET /api/tv':                { role: 'public', fn: tv },
    'GET /api/ticket':            { role: 'public', fn: ticketInfo },
    'POST /api/register':         { role: 'public', fn: register },
    'POST /api/login':            { role: 'public', fn: login },
    'POST /api/admin/login':      { role: 'public', fn: adminLogin },
    'GET /api/me':                { role: 'member', fn: me },
    'POST /api/vote':             { role: 'member', fn: vote },
    'POST /api/vote/retract':     { role: 'member', fn: retract },
    'POST /api/label':            { role: 'member', fn: label },
    'POST /api/pitch':            { role: 'member', fn: pitchVote },
    'POST /api/bottle':           { role: 'member', fn: fixBottle },
    'POST /api/logout':           { role: 'member', fn: logout },
    'GET /api/admin/overview':    { role: 'admin',  fn: overview },
    'POST /api/admin/start':      { role: 'admin',  fn: adminStart },
    'POST /api/admin/next':       { role: 'admin',  fn: nextBottle },
    'POST /api/admin/bottle':     { role: 'admin',  fn: adminBottle },
    'POST /api/admin/reveal':     { role: 'admin',  fn: adminReveal },
    'POST /api/admin/slide':      { role: 'admin',  fn: adminSlide },
    'POST /api/admin/remove':     { role: 'admin',  fn: adminRemove },
    'POST /api/admin/unlock':     { role: 'admin',  fn: adminUnlock },
    'POST /api/admin/settings':   { role: 'admin',  fn: adminSettings },
    'POST /api/admin/reset':      { role: 'admin',  fn: adminReset },
    'GET /api/admin/export':      { role: 'admin',  fn: adminExport },
    'GET /api/admin/tickets':     { role: 'admin',  fn: adminTickets },
    'GET /api/admin/backup':      { role: 'admin',  fn: adminBackup },
    'GET /api/admin/backups':     { role: 'admin',  fn: adminBackups },
    'POST /api/admin/restore':    { role: 'admin',  fn: adminRestore },
    'POST /api/admin/demo':       { role: 'admin',  fn: adminDemo },
    'POST /api/admin/demo/stop':  { role: 'admin',  fn: adminDemoStop },
    'POST /api/admin/demo/pause': { role: 'admin',  fn: adminDemoPause },
    'POST /api/admin/demo/speed': { role: 'admin',  fn: adminDemoSpeed },
    'POST /api/admin/demo/ontv':  { role: 'admin',  fn: adminDemoOnTv },
    'GET /api/admin/demo':        { role: 'admin',  fn: adminDemoInfo },
    'GET /api/admin/tv-preview':  { role: 'admin',  fn: adminTvPreview },
    'POST /api/admin/tickets':    { role: 'admin',  fn: adminTicketsGenerate },
  };

  /* Sauvegarde automatique après chaque action (au plus toutes les 2 min), forcée aux étapes clés */
  const NO_BACKUP = new Set(['/api/login', '/api/admin/login', '/api/logout', '/api/admin/restore', '/api/admin/reset', '/api/admin/demo', '/api/admin/demo/stop', '/api/admin/demo/pause', '/api/admin/demo/speed', '/api/admin/demo/ontv']);
  const KEY_STEPS = { '/api/admin/start': 'lancement', '/api/admin/reveal': 'revelation', '/api/admin/settings': 'reglages' };

  function handle(method, url, body = {}, token = null, ctx = {}) {
    const route = routes[`${method} ${url}`];
    if (!route) return { status: 404, data: fail('Route inconnue.') };
    try { tick(); } catch (e) { console.error('[auto-next]', e); }
    const sess = auth.getSession(token);
    if (route.role === 'member') {
      if (sess?.role !== 'member') return { status: 401, data: fail('Non connecté.') };
      if (!S().members[sess.memberKey]) { auth.endSession(token); return { status: 401, data: fail('Session expirée.') }; }
    }
    if (route.role === 'admin' && sess?.role !== 'admin')
      return { status: 401, data: fail('Accès animateur requis.') };
    try {
      const data = route.fn(body || {}, sess, token, ctx || {});
      if (method === 'POST' && data?.ok) sealIfComplete();
      if (method === 'POST' && data?.ok && !NO_BACKUP.has(url)) {
        try { backups.auto(collect, KEY_STEPS[url] || 'auto', !!KEY_STEPS[url]); } catch (e) { console.error('[sauvegarde]', e.message); }
      }
      return { status: data && data.ok === false ? 400 : 200, data };
    } catch (e) {
      console.error('[API]', method, url, e);
      return { status: 500, data: fail('Erreur interne du serveur.') };
    }
  }

  const isAdminToken = token => auth.getSession(token)?.role === 'admin';

  return { handle, routes, phaseOf, tick, collect, isAdminToken };
}

module.exports = { createApi };
