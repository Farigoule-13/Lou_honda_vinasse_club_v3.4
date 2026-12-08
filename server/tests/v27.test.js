/* =========================================================
 * Tests v2.7 : mode « Tout à découvert » (pas d'anonymat) :
 * inscription sans tirage, le propriétaire présente au lieu
 * de noter, mots pour les notes extrêmes, ⚔️ défis, 🔮 pari
 * du propriétaire, 🎤 vote du pitch, fiches, révélation,
 * verrou du mode, et mode « soirée sur l'Android de l'hôte ».
 * ========================================================= */
const { createAuth } = require('../lib/auth');
const { createApi } = require('../lib/api');
const { createSettings } = require('../lib/settings');
const { createTickets } = require('../lib/tickets');
const { resolveStatic } = require('../lib/static');
const { isAndroid, applyAndroidDefaults, ANDROID } = require('../lib/android');
const { ficheOf } = require('../lib/decouvert');

module.exports = (LHVC) => {
  const { describe, it, beforeEach, expect } = LHVC.Test;
  const C = LHVC.Config;
  let auth, api, settings, clock, tAdmin;

  const fresh = (st = {}) => {
    LHVC.State.resetAll();
    clock = 2_000_000;
    auth = createAuth(null, { now: () => clock });
    settings = createSettings(null);
    settings.update({ anonMode: 'decouvert', sansTele: true, ...st });
    api = createApi({ LHVC, auth, settings, tickets: createTickets(null), now: () => clock, mode: 'android' });
    tAdmin = api.handle('POST', '/api/admin/login', { pin: C.ADMIN_PIN }).data.token;
  };
  const call = (m, u, body, token) => api.handle(m, u, body, token);
  const regR = (name, x = {}) => call('POST', '/api/register', {
    name, pin: '1234', color: 'rouge', favColor: 'rouge', price: '10', degree: '13',
    shop: 'supermarche', origin: 'Syrah – Côtes-du-Rhône', location: 'rhone', ...x,
  }).data;
  const reg = (name, x) => regR(name, x).token;
  const me = t => call('GET', '/api/me', null, t).data;
  const voteAs = (t, n, note, x = {}) => call('POST', '/api/vote', { bottleNum: n, note, ...x }, t);
  const bottle = n => call('POST', '/api/admin/bottle', { num: n }, tAdmin);
  const S = () => LHVC.State.get();

  /* 4 copains : Alice (n°1), Bob (n°2), Chloé (n°3), Dédé (n°4) */
  function four(x = {}) {
    const t = { a: reg('Alice', x.a), b: reg('Bob', x.b), c: reg('Chloé', x.c), d: reg('Dédé', x.d) };
    call('POST', '/api/admin/start', {}, tAdmin);
    return t;
  }
  /* Fait voter les 3 non-propriétaires de la bouteille n avec les notes données (dans l'ordre a, b, c, d) */
  function play(t, n, notes, extra = {}) {
    bottle(n);
    ['a', 'b', 'c', 'd'].forEach((k, i) => {
      if (i + 1 === n) return;                             // le propriétaire ne vote pas
      const r = voteAs(t[k], n, notes[i], extra[k] || {});
      if (!r.data.ok) throw new Error(`${k} → ${r.data.error}`);
    });
  }

  describe('v2.7 › À découvert : inscription', () => {
    beforeEach(() => fresh());
    it('numéros dans l’ordre d’arrivée, sans tirage ni numéro à taper', () => {
      expect(regR('Alice').bottleNum).toBe(1);
      expect(regR('Bob').bottleNum).toBe(2);
      expect(regR('Chloé', { bottleNum: 99 }).bottleNum).toBe(3);   // un numéro envoyé est ignoré
    });
    it('un numéro libéré (inscription supprimée) est réutilisé', () => {
      reg('Alice'); reg('Bob'); reg('Chloé');
      call('POST', '/api/admin/remove', { key: 'bob' }, tAdmin);
      expect(regR('Dédé').bottleNum).toBe(2);
    });
    it('accroche et pari du propriétaire enregistrés', () => {
      reg('Alice', { pitch: '  Trouvée chez le cousin de Marius  ', prediction: '13,5' });
      expect(S().bottles[1].pitch).toBe('Trouvée chez le cousin de Marius');
      expect(S().bottles[1].prediction).toBe(13.5);
    });
    it('pari facultatif ; hors barème → refusé', () => {
      reg('Alice', { prediction: '' });
      expect(S().bottles[1].prediction).toBe(null);
      expect(regR('Bob', { prediction: '25' })).toFailWith('Pari');
    });
    it('en mode aveugle, l’accroche et le pari ne sont pas enregistrés', () => {
      fresh({ anonMode: 'manuel' });
      call('POST', '/api/register', { name: 'Alice', bottleNum: 4, pin: '1234', color: 'rouge', favColor: 'rouge',
        price: '9', degree: '13', pitch: 'coucou', prediction: '12' });
      expect(S().bottles[4].pitch).toBe('');
      expect(S().bottles[4].prediction).toBe(null);
    });
  });

  describe('v2.7 › À découvert : le vote', () => {
    beforeEach(() => fresh());
    it('le propriétaire ne note pas sa bouteille, et le vote se termine sans lui', () => {
      const t = four();
      bottle(1);
      expect(voteAs(t.a, 1, 15).data).toFailWith('tu la présentes');
      expect(me(t.a).progress).toEqual({ voted: 0, total: 3 });
      voteAs(t.b, 1, 12); voteAs(t.c, 1, 13); voteAs(t.d, 1, 14);
      expect(call('GET', '/api/tv').data.phase).toBe('pause');
      expect(me(t.a).locked).toBe(true);
      expect(call('GET', '/api/tv').data.members.find(m => m.name === 'Alice').owner).toBe(true);
    });
    it('pas de devinette de prix ni de degré à fournir', () => {
      const t = four(); bottle(1);
      expect(voteAs(t.b, 1, 12).data).toBeOk();
      expect(Number.isNaN(S().votes[0].degreeGuess)).toBe(true);
    });
    it(`note extrême (≤ ${C.EXTREME_NOTE_LOW} ou ≥ ${C.EXTREME_NOTE_HIGH}) : un mot est demandé`, () => {
      const t = four(); bottle(1);
      expect(voteAs(t.b, 1, 5).data).toFailWith('écris un mot');
      expect(voteAs(t.b, 1, 18.5).data).toFailWith('écris un mot');
      expect(voteAs(t.b, 1, 5, { mot: '  Bouchonné  ' }).data).toBeOk();
      expect(S().votes[0].mot).toBe('Bouchonné');
      expect(voteAs(t.c, 1, 6.5).data).toBeOk();                // pas extrême : rien à justifier
    });
    it('une compétence de charclage envoyée est ignorée (pas de charclage à découvert)', () => {
      const t = four(); bottle(1);
      expect(voteAs(t.b, 1, 12, { skill: 'charcle:alice' }).data).toBeOk();
      expect(S().votes[0].charcleTarget).toBe(null);
    });
  });

  describe('v2.7 › ⚔️ Défis', () => {
    beforeEach(() => fresh());
    it(`${C.DEFI_MAX_PER_MEMBER} défis par soirée, puis refusé`, () => {
      const t = four();
      play(t, 1, [0, 12, 12, 12], { b: { defi: true } });
      play(t, 3, [12, 12, 0, 12], { b: { defi: true } });
      expect(me(t.b).me.defisLeft).toBe(0);
      bottle(4);
      expect(voteAs(t.b, 4, 12, { defi: true }).data).toFailWith('Plus de défi');
    });
    it('« Modifier mon vote » rend le défi', () => {
      const t = four(); bottle(1);
      voteAs(t.b, 1, 12, { defi: true });
      expect(me(t.b).me.defisLeft).toBe(C.DEFI_MAX_PER_MEMBER - 1);
      expect(call('POST', '/api/vote/retract', { bottleNum: 1 }, t.b).data).toBeOk();
      expect(me(t.b).me.defisLeft).toBe(C.DEFI_MAX_PER_MEMBER);
    });
    it('retardataire sur une bouteille scellée : note oui, défi non', () => {
      const t = four();
      play(t, 1, [0, 12, 12, 12]);
      const e = reg('Émile');
      expect(voteAs(e, 1, 12, { defi: true }).data).toFailWith('sans défi');
      expect(voteAs(e, 1, 12).data).toBeOk();
    });
    it('supprimer une bouteille rend les défis posés dessus', () => {
      const t = four(); bottle(1);
      voteAs(t.b, 1, 12, { defi: true });
      call('POST', '/api/admin/remove', { key: 'alice' }, tAdmin);
      expect(me(t.b).me.defisLeft).toBe(C.DEFI_MAX_PER_MEMBER);
    });
    /* Moyennes brutes : n°1 = 8, n°2 = 12, n°3 = 14, n°4 = 16 → médiane 13 */
    function soiree(extra) {
      const t = four(extra?.reg);
      play(t, 1, [0, 8, 8, 8], extra?.v1);
      play(t, 2, [12, 0, 12, 12], extra?.v2);
      play(t, 3, [14, 14, 0, 14], extra?.v3);
      play(t, 4, [16, 16, 16, 0], extra?.v4);
      return t;
    }
    it('défi gagné (bouteille sous la médiane) : −1 pt pour la bouteille défiée', () => {
      soiree({ v1: { b: { defi: true } } });
      const s = S();
      expect(LHVC.Scoring.medianOf(Object.values(LHVC.Scoring.rawMeans(s)))).toBe(13);
      expect(LHVC.Scoring.defiOutcome(s, s.votes.find(v => v.defi))).toBe('gagne');
      expect(LHVC.Scoring.bottleBreakdown(s, 1).defiRecu).toBe(-C.DEFI_SUCCESS_MALUS);
      expect(LHVC.Scoring.bottleBreakdown(s, 2).defiRate).toBe(0);
    });
    it('défi perdu : −1 pt pour la bouteille du défieur', () => {
      soiree({ v4: { b: { defi: true } } });
      expect(LHVC.Scoring.bottleBreakdown(S(), 4).defiRecu).toBe(0);
      expect(LHVC.Scoring.bottleBreakdown(S(), 2).defiRate).toBe(-C.DEFI_FAIL_MALUS);
    });
    it('🔮 pari juste à 1 pt près : le bouclier annule un défi gagné', () => {
      soiree({ reg: { a: { prediction: '8,5' } }, v1: { b: { defi: true }, c: { defi: true } } });
      const bd = LHVC.Scoring.bottleBreakdown(S(), 1);
      expect(bd.defiRecu).toBe(-2 * C.DEFI_SUCCESS_MALUS);
      expect(bd.pariBouclier).toBe(C.PREDICTION_SHIELD);
      expect(bd.defiRecu + bd.pariBouclier).toBeCloseTo(-2 * C.DEFI_SUCCESS_MALUS + C.PREDICTION_SHIELD);
    });
    it('🔮 pari raté : pas de bouclier', () => {
      soiree({ reg: { a: { prediction: '15' } }, v1: { b: { defi: true } } });
      expect(LHVC.Scoring.bottleBreakdown(S(), 1).pariBouclier).toBe(0);
    });
    it('sans aucun défi, rien ne change pour les bonus (et pas de −0)', () => {
      soiree();
      const { meta, defi, ...parts } = LHVC.Scoring.bottleBreakdown(S(), 1);
      expect(parts.defiRecu).toBe(0); expect(parts.pariBouclier).toBe(0); expect(parts.defiRate).toBe(0);
      Object.entries(parts).forEach(([k, v]) => { if (Object.is(v, -0)) throw new Error(`${k} vaut -0`); });
    });
    it('la révélation affiche les défis, leurs résultats et les trophées du jeu', () => {
      soiree({ reg: { a: { prediction: '8' }, d: { prediction: '19' } }, v1: { b: { defi: true } }, v4: { c: { defi: true } } });
      call('POST', '/api/admin/reveal', { value: true }, tAdmin);
      const titles = call('GET', '/api/admin/overview', null, tAdmin).data.slideTitles;
      expect(titles.includes('⚔️ Les défis')).toBe(true);
      expect(titles.includes('Les trophées du jeu')).toBe(true);
      expect(titles.some(x => /charcl/i.test(x))).toBe(false);
      const i = titles.indexOf('⚔️ Les défis');
      call('POST', '/api/admin/slide', { index: i }, tAdmin);
      const rows = call('GET', '/api/tv').data.slide.rows;
      expect(rows.length).toBe(2);
      expect(rows[0][0]).toBe('Bob'); expect(rows[0][3]).toBe('⚔️ Gagné');
      expect(rows[1][0]).toBe('Chloé'); expect(rows[1][3]).toBe('💣 Perdu');
      call('POST', '/api/admin/slide', { index: titles.indexOf('Les trophées du jeu') }, tAdmin);
      const aw = Object.fromEntries(call('GET', '/api/tv').data.slide.awards.map(a => [a.title, a.winners]));
      expect(aw['Le lucide']).toEqual(['Alice']);                  // pari 8, moyenne 8
      expect(aw['Le mytho']).toEqual(['Dédé']);                    // pari 19, moyenne 16
      expect(aw['Le duelliste']).toEqual(['Bob']);
      expect(aw['Le kamikaze']).toEqual(['Chloé']);
    });
  });

  describe('v2.7 › Fiches et journal sur les téléphones', () => {
    beforeEach(() => fresh());
    it('la bouteille en cours est publique (propriétaire, accroche, fiche), sans moyenne avant la fin du vote', () => {
      const t = four({ a: { pitch: 'Le vin de mon mariage', prediction: '14' } });
      bottle(1);
      voteAs(t.b, 1, 4, { mot: 'Piquette', defi: true });
      const card = me(t.c).bottle;
      expect(card.owner).toBe('Alice');
      expect(card.pitch).toBe('Le vin de mon mariage');
      expect(card.fiche.cepages[0].nom).toBe('Syrah');
      expect(card.fiche.region.nom).toBe('Rhône');
      expect(card.sealed).toBe(false);
      expect(card.mean).toBe(undefined);
      expect(card.prediction).toBe(undefined);                     // le pari reste secret pendant le vote
      expect(card.defis).toBe(undefined);
      expect(card.mots).toBe(undefined);
    });
    it('une fois tout le monde passé : moyenne, pari, défis annoncés et mots du groupe (sans les noms)', () => {
      const t = four({ a: { prediction: '9' } });
      play(t, 1, [0, 4, 10, 18.5], { b: { mot: 'Piquette', defi: true }, d: { mot: 'Fada' } });
      const card = me(t.c).bottle;
      expect(card.sealed).toBe(true);
      expect(card.mean).toBe(10.8);
      expect(card.prediction).toBe(9);
      expect(card.predictionOk).toBe(false);
      expect(card.defis).toEqual(['Bob']);
      expect(card.mots).toEqual(['Fada', 'Piquette']);
      bottle(2);
      const j = me(t.c).journal;
      expect(j.length).toBe(1);
      expect(j[0].num).toBe(1);
    });
    it('liste des bouteilles avec leur propriétaire, la sienne repérée', () => {
      const t = four();
      const l = me(t.b).bottleList;
      expect(l.map(x => x.owner)).toEqual(['Alice', 'Bob', 'Chloé', 'Dédé']);
      expect(l.find(x => x.mine).num).toBe(2);
    });
    it('fiche sans rien de reconnu : une notion de base quand même, rien d’inventé', () => {
      const f = ficheOf({ num: 3, origin: 'Rouge du cousin', locationKey: '' });
      expect(f.cepages).toEqual([]); expect(f.region).toBe(null); expect(!!f.notion.titre).toBe(true);
    });
    it('vin du monde → fiche « Monde »', () => expect(ficheOf({ num: 1, origin: 'Malbec', locationKey: 'argentine' }).region.nom).toBe('Monde'));
  });

  describe('v2.7 › 🎤 Vote du pitch', () => {
    beforeEach(() => fresh());
    it('une voix par membre, pas pour soi', () => {
      const t = four();
      expect(call('POST', '/api/pitch', { bottleNum: 1 }, t.a).data).toFailWith('propre pitch');
      expect(call('POST', '/api/pitch', { bottleNum: 1 }, t.b).data).toBeOk();
      expect(call('POST', '/api/pitch', { bottleNum: 3 }, t.b).data).toFailWith('déjà voté');
      expect(me(t.b).hasPitchVoted).toBe(true);
    });
    it('« Recommencer la partie » efface les votes du pitch et rend les défis', () => {
      const t = four(); bottle(1);
      voteAs(t.b, 1, 12, { defi: true });
      call('POST', '/api/pitch', { bottleNum: 1 }, t.b);
      call('POST', '/api/admin/reset', { mode: 'partie', pin: C.ADMIN_PIN }, tAdmin);
      expect(me(t.b).hasPitchVoted).toBe(false);
      expect(me(t.b).me.defisLeft).toBe(C.DEFI_MAX_PER_MEMBER);
    });
    it('refusé en mode aveugle', () => {
      fresh({ anonMode: 'tirage' });
      const a = reg('Alice'); reg('Bob');
      expect(call('POST', '/api/pitch', { bottleNum: 2 }, a).data).toFailWith('seulement à découvert');
    });
  });

  describe('v2.7 › Le mode aveugle ne change pas', () => {
    beforeEach(() => fresh({ anonMode: 'tirage' }));
    it('aucune carte de bouteille ni propriétaire envoyés (téléphone, télé, animateur)', () => {
      const a = reg('Alice'), b = reg('Bob');
      call('POST', '/api/admin/start', {}, tAdmin);
      call('POST', '/api/admin/next', {}, tAdmin);
      const m = me(a), tv = call('GET', '/api/tv').data, ov = call('GET', '/api/admin/overview', null, tAdmin).data;
      expect('bottle' in m).toBe(false); expect('journal' in m).toBe(false); expect('bottleList' in m).toBe(false);
      expect(tv.bottle).toBe(null);
      expect(tv.members.some(x => 'owner' in x)).toBe(false);
      expect(ov.bottles.every(x => x.owner === undefined)).toBe(true);
      expect(ov.members.every(x => x.owner === false)).toBe(true);
      expect(me(b).progress.total).toBe(2);                         // le propriétaire vote, comme avant
    });
  });

  describe('v2.7 › Choix du mode', () => {
    beforeEach(() => fresh({ anonMode: 'tirage' }));
    it('passer à découvert : libre tant que personne n’est inscrit', () => {
      expect(call('POST', '/api/admin/settings', { anonMode: 'decouvert' }, tAdmin).data).toBeOk();
      expect(call('GET', '/api/meta').data.anonMode).toBe('decouvert');
    });
    it('verrouillé dès qu’il y a des inscrits (dans les deux sens)', () => {
      reg('Alice');
      expect(call('POST', '/api/admin/settings', { anonMode: 'decouvert' }, tAdmin).data).toFailWith('Nouvelle soirée');
      fresh();
      reg('Alice');
      expect(call('POST', '/api/admin/settings', { anonMode: 'tirage' }, tAdmin).data).toFailWith('Nouvelle soirée');
    });
    it('télé ou pas : modifiable à tout moment', () => {
      fresh(); four();
      expect(call('POST', '/api/admin/settings', { sansTele: false }, tAdmin).data).toBeOk();
      expect(call('POST', '/api/admin/settings', { anonMode: 'decouvert', sansTele: true }, tAdmin).data).toBeOk();
    });
    it('restauration d’une ancienne sauvegarde à découvert : bouteilles complètes scellées sans le propriétaire', () => {
      fresh();
      const t = four();
      play(t, 1, [0, 12, 12, 12]);
      const data = JSON.parse(JSON.stringify(api.collect()));
      delete data.runtime.sealed;
      expect(call('POST', '/api/admin/restore', { data }, tAdmin).data).toBeOk();
      expect(me(t.b).locked).toBe(true);
    });
  });

  describe('v2.7 › Soirée sur l’Android de l’hôte', () => {
    it('activé par LHVC_MODE=android ou --android', () => {
      expect(isAndroid({ LHVC_MODE: 'android' }, [])).toBe(true);
      expect(isAndroid({}, ['node', 'server.js', '--android'])).toBe(true);
      expect(isAndroid({ LHVC_MODE: 'savim' }, [])).toBe(false);
    });
    it('1er démarrage : sans télé et tout à découvert ; ensuite on ne touche plus aux réglages', () => {
      const st = createSettings(null);
      expect(applyAndroidDefaults(st, 0)).toBe(true);
      expect(st.get().anonMode).toBe(ANDROID.defaults.anonMode);
      expect(st.get().sansTele).toBe(true);
      st.update({ sansTele: false });
      expect(applyAndroidDefaults(st, 3)).toBe(false);
      expect(st.get().sansTele).toBe(false);
    });
    it('écran de l’hôte servi sur /hote', () => expect(resolveStatic('/x', '/hote').file.endsWith('hote.html')).toBe(true));
    it('meta annonce le mode et les règles du jeu', () => {
      fresh();
      const m = call('GET', '/api/meta').data;
      expect(m.mode).toBe('android');
      expect(m.defiMax).toBe(C.DEFI_MAX_PER_MEMBER);
      expect(m.extremeLow).toBe(C.EXTREME_NOTE_LOW);
    });
  });
};
