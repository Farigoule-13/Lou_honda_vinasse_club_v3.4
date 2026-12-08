/* =========================================================
 * STATE — Données de la soirée + validations.
 * Toute modification passe par ici. Chaque fonction renvoie
 * { ok: true, data } ou { ok: false, error }.
 * ========================================================= */
LHVC.State = (() => {
  const C = LHVC.Config, S = LHVC.Storage;
  const listeners = [];
  let soiree = S.loadSoiree() || newSoiree();
  let registry = S.loadRegistry();   // persistant entre soirées (cartes de membre)

  function newSoiree() {
    return {
      version: 1, createdAt: new Date().toISOString(),
      currentBottle: null, revealed: false,
      members: {}, bottles: {}, votes: [], labelVotes: {}, pitchVotes: {},
    };
  }

  const ok    = data  => ({ ok: true, data });
  const fail  = error => ({ ok: false, error });
  const keyOf = name  => name.trim().toLowerCase();
  const COLORS = ['rouge', 'blanc', 'rose'];
  const BULLES = ['', 'champagne', 'cremant', 'autre'];       // '' = vin tranquille
  /* Hors concours : une bouteille à bulles en soirée « vins », ou un vin tranquille en soirée « bulles » */
  const isHC = b => !!b && (!!b.sansAlcool || ((soiree.theme || 'vins') === 'bulles' ? !b.bulles : !!b.bulles));
  /* 🧃 Sans alcool (≤ 1,2 %) : le degré peut valoir 0 */
  const degreeOk = f => (f.sansAlcool ? f.degree >= 0 && f.degree <= 1.2 : f.degree > 0 && f.degree < 25);

  function persist() {
    S.saveSoiree(soiree);
    S.saveRegistry(registry);
    listeners.forEach(fn => { try { fn(soiree); } catch (e) { console.error('[State] listener', e); } });
  }

  /* Pari du propriétaire (mode à découvert) : vide → null, hors barème → false */
  function predictionOf(x) {
    if (x == null || x === '' || Number.isNaN(Number(x))) return null;
    const p = Number(x);
    return p >= C.NOTE_MIN && p <= C.NOTE_MAX ? p : false;
  }

  /* ---------- Enregistrement ---------- */
  function registerMember(f) {
    const name = (f.name || '').trim();
    const k = keyOf(name);
    const num = Number(f.bottleNum);
    if (!name) return fail('Nom obligatoire.');
    if (soiree.members[k]) return fail('Ce nom est déjà enregistré ce soir.');
    if (!Number.isInteger(num) || num <= 0) return fail('Numéro pioché invalide.');
    if (soiree.bottles[num]) return fail('Ce numéro est déjà pris : vérifie ton papier !');
    if (!COLORS.includes(f.color) || !COLORS.includes(f.favColor)) return fail('Couleur invalide.');
    if (!(f.price > 0)) return fail('Prix invalide.');
    if (!degreeOk(f)) return fail(f.sansAlcool ? 'Sans alcool : un degré entre 0 et 1,2 %.' : 'Degré invalide.');
    const pred = predictionOf(f.prediction);
    if (pred === false) return fail(`Pari : une moyenne entre ${C.NOTE_MIN} et ${C.NOTE_MAX}.`);
    const bulles = f.bulles ?? '';
    if (!BULLES.includes(bulles)) return fail('Type de bulles invalide.');

    soiree.members[k] = { name, bottleNum: num, favColor: f.favColor, shieldsUsed: 0, charclagesUsed: 0, defisUsed: 0 };
    soiree.bottles[num] = {
      num, ownerKey: k, color: f.color, price: f.price, degree: f.degree,
      shop: f.shop, origin: f.origin, locationKey: f.locationKey, lat: f.lat, lon: f.lon,
      pitch: String(f.pitch ?? '').trim().slice(0, 140), prediction: pred, bulles, sansAlcool: !!f.sansAlcool,
    };

    const r = registry[k] || { name, participations: 0, cardGiven: false };
    r.participations += 1;
    const giveCard = !r.cardGiven && r.participations >= C.CARD_AT_PARTICIPATION;
    if (giveCard) r.cardGiven = true;
    registry[k] = r;

    persist();
    return ok({ giveCard, participations: r.participations });
  }

  function removeMember(k) {
    const m = soiree.members[k];
    if (!m) return fail('Membre introuvable.');
    delete soiree.bottles[m.bottleNum];
    delete soiree.members[k];
    // Les votes effacés rendent leurs compétences ; un charclage qui visait le membre supprimé est annulé et rendu
    soiree.votes.forEach(v => {
      const voter = soiree.members[v.voterKey];
      if (!voter) return;
      const gone = v.bottleNum === m.bottleNum;
      if (v.charcleTarget && (gone || v.charcleTarget === k)) {
        voter.charclagesUsed = Math.max(0, voter.charclagesUsed - 1);
        if (!gone) v.charcleTarget = null;
      }
      if (gone && v.shields) voter.shieldsUsed = Math.max(0, voter.shieldsUsed - v.shields);
      if (gone && v.defi) voter.defisUsed = Math.max(0, (voter.defisUsed || 0) - 1);
    });
    soiree.votes = soiree.votes.filter(v => v.voterKey !== k && v.bottleNum !== m.bottleNum);
    delete soiree.labelVotes[k];
    Object.keys(soiree.labelVotes).forEach(v => {
      if (soiree.labelVotes[v] === m.bottleNum) delete soiree.labelVotes[v];
    });
    const pv = soiree.pitchVotes || {};
    delete pv[k];
    Object.keys(pv).forEach(v => { if (pv[v] === m.bottleNum) delete pv[v]; });
    if (soiree.currentBottle === m.bottleNum) soiree.currentBottle = null;
    if (registry[k]) {
      registry[k].participations = Math.max(0, registry[k].participations - 1);
      if (registry[k].participations < C.CARD_AT_PARTICIPATION) registry[k].cardGiven = false;
    }
    persist();
    return ok();
  }

  /* Corrige la fiche d'une bouteille (faute de frappe à l'inscription). Le numéro et le
     propriétaire ne changent pas. Refusé dès que la bouteille est en dégustation ou a des votes. */
  function updateBottle(k, f) {
    const m = soiree.members[k];
    if (!m) return fail('Membre introuvable.');
    const b = soiree.bottles[m.bottleNum];
    if (soiree.revealed || soiree.currentBottle === b.num || soiree.votes.some(v => v.bottleNum === b.num))
      return fail('Trop tard : ta bouteille est déjà en dégustation.');
    if (!COLORS.includes(f.color)) return fail('Couleur invalide.');
    if (f.favColor != null && !COLORS.includes(f.favColor)) return fail('Couleur invalide.');
    if (!(f.price > 0)) return fail('Prix invalide.');
    if (!degreeOk(f)) return fail(f.sansAlcool ? 'Sans alcool : un degré entre 0 et 1,2 %.' : 'Degré invalide.');
    const pred = predictionOf(f.prediction);
    if (pred === false) return fail(`Pari : une moyenne entre ${C.NOTE_MIN} et ${C.NOTE_MAX}.`);
    Object.assign(b, { color: f.color, price: f.price, degree: f.degree, shop: f.shop, origin: f.origin,
                       locationKey: f.locationKey, lat: f.lat, lon: f.lon });
    if ('pitch' in f) b.pitch = String(f.pitch ?? '').trim().slice(0, 140);
    if ('bulles' in f) { if (!BULLES.includes(f.bulles ?? '')) return fail('Type de bulles invalide.'); b.bulles = f.bulles ?? ''; }
    if ('sansAlcool' in f) b.sansAlcool = !!f.sansAlcool;
    if ('prediction' in f) b.prediction = pred;
    if (f.favColor != null && !soiree.votes.some(v => v.voterKey === k)) m.favColor = f.favColor;   // la préférence ne change plus après un 1er vote
    persist();
    return ok();
  }

  /* ---------- Dégustation ---------- */
  function setCurrentBottle(num) {
    num = Number(num);
    if (!soiree.bottles[num]) return fail('Bouteille inconnue.');
    soiree.currentBottle = num;
    persist();
    return ok();
  }

  function castVote(v) {
    const b = soiree.currentBottle;
    if (b == null) return fail('Aucune bouteille en dégustation.');
    const voter = soiree.members[v.voterKey];
    if (!voter) return fail('Sélectionne ton nom.');
    if (soiree.votes.some(x => x.bottleNum === b && x.voterKey === v.voterKey))
      return fail('Tu as déjà voté pour cette bouteille.');

    const note = Number(v.note);
    if (!(note >= C.NOTE_MIN && note <= C.NOTE_MAX)) return fail(`Note entre ${C.NOTE_MIN} et ${C.NOTE_MAX}.`);

    const isOwner = soiree.bottles[b].ownerKey === v.voterKey;
    const target = v.charcleTarget || null;
    if (target) {
      if (isOwner) return fail('Impossible de charcler sur sa propre bouteille.');
      if (target === v.voterKey) return fail('Tu ne peux pas te charcler toi-même.');
      if (!soiree.members[target]) return fail('Cible inconnue.');
      if (C.MAX_CHARCLAGES_PER_MEMBER != null && voter.charclagesUsed >= C.MAX_CHARCLAGES_PER_MEMBER)
        return fail('Plus de charclage disponible.');
    }

    const shields = Number(v.shields || 0);
    if (shields > 0) {
      if (!isOwner && !C.SHIELD_FOR_OTHERS) return fail('Bouclier réservé au propriétaire.');
      if (voter.shieldsUsed + shields > C.SHIELD_MAX_PER_MEMBER) return fail('Plus assez de boucliers.');
    }

    // 🫧 Hors concours : on note pour le plaisir, sans charclage, bouclier ni défi
    if (isHC(soiree.bottles[b]) && (target || shields > 0 || v.defi))
      return fail('Bouteille hors concours : pas de charclage, de bouclier ni de défi.');

    // ⚔️ Défi (mode à découvert) : parier que la bouteille finira sous la médiane
    const defi = !!v.defi;
    if (defi) {
      if (isOwner) return fail('Impossible de défier sa propre bouteille.');
      if ((voter.defisUsed || 0) >= C.DEFI_MAX_PER_MEMBER) return fail('Plus de défi disponible.');
    }

    const vote = {
      bottleNum: b, voterKey: v.voterKey, note,
      degreeGuess: parseFloat(v.degreeGuess), priceGuess: parseFloat(v.priceGuess),
      charcleTarget: target, shields, at: Date.now(),
    };
    if (defi) vote.defi = true;
    if (v.champGuess === 'oui' || v.champGuess === 'non') vote.champGuess = v.champGuess;   // 🍾 soirée bulles : « champagne ou pas ? »
    const mot = String(v.mot ?? '').trim().slice(0, 40);
    if (mot) vote.mot = mot;
    soiree.votes.push(vote);
    if (target) voter.charclagesUsed++;
    if (defi) voter.defisUsed = (voter.defisUsed || 0) + 1;
    voter.shieldsUsed += shields;
    persist();
    return ok();
  }

  /* Annule le vote d'un membre sur la bouteille EN COURS (pour le corriger).
     Les compteurs de charclage et de boucliers sont rendus. */
  function retractVote(voterKey) {
    const b = soiree.currentBottle;
    if (b == null) return fail('Aucune bouteille en dégustation.');
    const voter = soiree.members[voterKey];
    if (!voter) return fail('Sélectionne ton nom.');
    const i = soiree.votes.findIndex(x => x.bottleNum === b && x.voterKey === voterKey);
    if (i < 0) return fail("Tu n'as pas encore voté pour cette bouteille.");
    const [v] = soiree.votes.splice(i, 1);
    if (v.charcleTarget) voter.charclagesUsed = Math.max(0, voter.charclagesUsed - 1);
    if (v.defi) voter.defisUsed = Math.max(0, (voter.defisUsed || 0) - 1);
    voter.shieldsUsed = Math.max(0, voter.shieldsUsed - (v.shields || 0));
    persist();
    return ok(v);
  }

  function castLabelVote(voterKey, bottleNum) {
    const num = Number(bottleNum);
    if (!soiree.members[voterKey]) return fail('Sélectionne ton nom.');
    if (soiree.labelVotes[voterKey] != null) return fail("Tu as déjà voté pour l'étiquette.");
    if (!soiree.bottles[num]) return fail('Bouteille inconnue.');
    if (soiree.bottles[num].ownerKey === voterKey) return fail('Pas le droit de voter pour ta propre étiquette !');
    soiree.labelVotes[voterKey] = num;
    persist();
    return ok();
  }

  /* 🎤 Meilleur pitch (mode à découvert) : une voix par membre, pas pour soi */
  function castPitchVote(voterKey, bottleNum) {
    const num = Number(bottleNum);
    soiree.pitchVotes = soiree.pitchVotes || {};
    if (!soiree.members[voterKey]) return fail('Sélectionne ton nom.');
    if (soiree.pitchVotes[voterKey] != null) return fail('Tu as déjà voté pour le meilleur pitch.');
    if (!soiree.bottles[num]) return fail('Bouteille inconnue.');
    if (soiree.bottles[num].ownerKey === voterKey) return fail('Pas le droit de voter pour ton propre pitch !');
    soiree.pitchVotes[voterKey] = num;
    persist();
    return ok();
  }

  /* ---------- Administration ---------- */
  function setRevealed(val) { soiree.revealed = !!val; persist(); return ok(); }

  function resetSoiree() { soiree = newSoiree(); persist(); return ok(); }

  /* Recommence la partie : garde les inscrits et leurs bouteilles,
     efface votes, étiquettes, compétences utilisées et révélation */
  function restartSoiree() {
    soiree.votes = []; soiree.labelVotes = {}; soiree.pitchVotes = {}; soiree.currentBottle = null; soiree.revealed = false;
    Object.values(soiree.members).forEach(m => { m.shieldsUsed = 0; m.charclagesUsed = 0; m.defisUsed = 0; });
    persist();
    return ok();
  }

  /* Efface soirée ET registre des membres (tests / nouvelle saison) */
  function resetAll() { soiree = newSoiree(); registry = {}; persist(); return ok(); }

  function reload() {
    soiree = S.loadSoiree() || newSoiree();
    registry = S.loadRegistry();
    listeners.forEach(fn => fn(soiree));
  }

  return {
    get: () => soiree,
    getRegistry: () => registry,
    subscribe: fn => listeners.push(fn),
    registerMember, removeMember, updateBottle, setCurrentBottle, castVote, retractVote, castLabelVote, castPitchVote,
    setRevealed, resetSoiree, restartSoiree, resetAll, reload,
  };
})();