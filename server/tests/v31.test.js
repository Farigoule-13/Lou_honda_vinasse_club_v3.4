/* =========================================================
 * Tests v3.1 : 🌸 rosé et 🫧 bulles.
 *  - le rosé est une couleur comme les autres (bouteille et préférence) ;
 *  - soirée « vins » : une bouteille à bulles est HORS CONCOURS (notée, jamais classée) ;
 *  - soirée « bulles » : barème de prix propre, pas de bonus couleur, devinette « champagne ou pas ? »,
 *    et un vin tranquille y est hors concours.
 * ========================================================= */
const { createAuth } = require('../lib/auth');
const { createApi } = require('../lib/api');
const { createSettings } = require('../lib/settings');
const { createTickets } = require('../lib/tickets');

module.exports = (LHVC) => {
  const { describe, it, beforeEach, expect } = LHVC.Test;
  const C = LHVC.Config, Sc = LHVC.Scoring;
  let api, settings, tAdmin;

  const fresh = (st = {}) => {
    LHVC.State.resetAll();
    settings = createSettings(null);
    settings.update({ anonMode: 'manuel', ...st });
    api = createApi({ LHVC, auth: createAuth(null, { now: () => 1e6 }), settings, tickets: createTickets(null), now: () => 1e6 });
    tAdmin = api.handle('POST', '/api/admin/login', { pin: C.ADMIN_PIN }).data.token;
  };
  const call = (m, u, body, token) => api.handle(m, u, body, token);
  const reg = (name, num, x = {}) => call('POST', '/api/register', {
    name, bottleNum: num, pin: '1234', color: 'rouge', favColor: 'rouge', price: '10', degree: '12', shop: 'supermarche', ...x,
  }).data;
  const S = () => LHVC.State.get();
  const vote = (t, n, note, x = {}) => call('POST', '/api/vote', { bottleNum: n, note, degreeGuess: '12', priceGuess: '10', ...x }, t).data;
  /* 3 membres, 3 bouteilles ; chacun vote pour toutes (le propriétaire aussi, comme à l'aveugle) */
  function soiree(bottles, notes, extra = () => ({})) {
    const t = bottles.map((x, i) => reg(`M${i + 1}`, i + 1, x).token);
    call('POST', '/api/admin/start', {}, tAdmin);
    bottles.forEach((_, i) => {
      call('POST', '/api/admin/bottle', { num: i + 1 }, tAdmin);
      t.forEach((tk, j) => { const r = vote(tk, i + 1, notes[i], extra(i, j)); if (!r.ok) throw new Error(r.error); });
    });
    return t;
  }

  describe('v3.1 › 🌸 Le rosé', () => {
    beforeEach(() => fresh());
    it('une bouteille rosée et une préférence rosé sont acceptées', () => {
      expect(reg('Rose', 1, { color: 'rose', favColor: 'rose' })).toBeOk();
      expect(S().bottles[1].color).toBe('rose');
      expect(reg('X', 2, { color: 'jaune' })).toFailWith('Couleur');
    });
    it('bonus « couleur préférée » : quelqu’un qui préfère le rosé gagne le bonus sur les rouges', () => {
      expect(Sc.colorPrefBonus('rose', 'rouge')).toBe(C.COLOR_PREF_BONUS);
      expect(Sc.colorPrefBonus('rose', 'rose')).toBe(0);
    });
  });

  describe('v3.1 › 🫧 Soirée « vins » : les bulles sont hors concours', () => {
    beforeEach(() => fresh());
    it('le type de bulles est enregistré ; un type inconnu est ramené à « vin tranquille »', () => {
      reg('A', 1, { bulles: 'champagne', color: 'blanc' });
      reg('B', 2, { bulles: 'n’importe quoi' });
      expect(S().bottles[1].bulles).toBe('champagne');
      expect(S().bottles[2].bulles).toBe('');
    });
    it('notée mais absente des classements, des trophées et des bonus', () => {
      soiree([{ bulles: 'cremant', color: 'blanc' }, {}, {}], [19, 12, 8]);
      const res = LHVC.Rankings.computeAll(S());
      expect(res.bottles.map(r => r.num).sort()).toEqual([2, 3]);
      expect(Sc.isHorsConcours(S(), 1)).toBe(true);
      expect(Sc.rawMeans(S())[1]).toBe(undefined);
    });
    it('vote simplifié : pas besoin de deviner le prix ni le degré', () => {
      const t = soiree([{ bulles: 'champagne', color: 'blanc' }, {}], [15, 12]).slice(0);
      expect(S().votes.filter(v => v.bottleNum === 1).every(v => Number.isNaN(v.degreeGuess))).toBe(true);
    });
    it('pas de charclage, de bouclier ni de défi sur une bouteille hors concours', () => {
      const a = reg('A', 1, { bulles: 'champagne', color: 'blanc' }).token, b = reg('B', 2).token;
      call('POST', '/api/admin/start', {}, tAdmin);
      call('POST', '/api/admin/bottle', { num: 1 }, tAdmin);
      expect(LHVC.State.castVote({ voterKey: 'b', note: 12, degreeGuess: 12, priceGuess: 10, charcleTarget: 'a' })).toFailWith('hors concours');
      expect(vote(b, 1, 12, { skill: 'charcle:a' })).toBeOk();           // le serveur ignore la compétence
      expect(S().votes[0].charcleTarget).toBe(null);
    });
    it('les téléphones et la télé savent que la bouteille en cours est hors concours', () => {
      const a = reg('A', 1, { bulles: 'autre', color: 'rose' }).token; reg('B', 2);
      call('POST', '/api/admin/start', {}, tAdmin);
      call('POST', '/api/admin/bottle', { num: 1 }, tAdmin);
      expect(call('GET', '/api/me', null, a).data.currentHC).toBe(true);
      expect(call('GET', '/api/tv').data.currentHC).toBe(true);
      call('POST', '/api/admin/bottle', { num: 2 }, tAdmin);
      expect(call('GET', '/api/tv').data.currentHC).toBe(false);
    });
    it('la révélation a une diapo « hors concours » avec la moyenne pour le plaisir', () => {
      soiree([{ bulles: 'cremant', color: 'blanc' }, {}, {}], [16, 12, 8]);
      call('POST', '/api/admin/reveal', { value: true }, tAdmin);
      const titles = call('GET', '/api/admin/overview', null, tAdmin).data.slideTitles;
      const i = titles.indexOf('🫧 Hors concours : les bulles');
      expect(i > 0).toBe(true);
      expect(i < titles.findIndex(x => /Classement/.test(x))).toBe(true);
      call('POST', '/api/admin/slide', { index: i }, tAdmin);
      const row = call('GET', '/api/tv').data.slide.rows[0];
      expect(row[0]).toBe(1); expect(row[4]).toBe('16,00');
    });
  });

  describe('v3.1 › 🍾 Soirée « bulles »', () => {
    beforeEach(() => fresh({ theme: 'bulles' }));
    it(`barème de prix des bulles (${C.BULLES_PRICE_PIVOT} €) au lieu de ${C.PRICE_PIVOT} €`, () => {
      reg('A', 1, { bulles: 'champagne', color: 'blanc', price: '20' });
      reg('B', 2, { bulles: 'cremant', color: 'blanc', price: '10' });
      expect(Sc.bottleBreakdown(S(), 1).prix).toBe(0);
      expect(Sc.bottleBreakdown(S(), 2).prix > 1).toBe(true);
      expect(Sc.priceBonus(10, true)).toBe(Sc.bottleBreakdown(S(), 2).prix);
    });
    it('pas de bonus « couleur préférée »', () => {
      soiree([{ bulles: 'champagne', color: 'blanc' }, { bulles: 'cremant', color: 'rose' }], [14, 12]);
      const r = LHVC.Rankings.computeAll(S()).bottles.find(x => x.num === 1);
      expect(r.general - r.breakdown.total).toBeCloseTo(r.rawMean);
    });
    it('un vin tranquille y est hors concours', () => {
      soiree([{ bulles: 'champagne', color: 'blanc' }, { bulles: 'cremant', color: 'blanc' }, {}], [15, 13, 18]);
      expect(LHVC.Rankings.computeAll(S()).bottles.map(r => r.num).sort()).toEqual([1, 2]);
      call('POST', '/api/admin/reveal', { value: true }, tAdmin);
      expect(call('GET', '/api/admin/overview', null, tAdmin).data.slideTitles.includes('🍷 Hors concours : les vins tranquilles')).toBe(true);
    });
    it('🍾 « champagne ou pas ? » : le nez de Reims et champagne contre le reste', () => {
      // M1 répond toujours juste, M2 toujours faux, M3 ne répond pas
      soiree([{ bulles: 'champagne', color: 'blanc', price: '25' }, { bulles: 'cremant', color: 'blanc', price: '11' }, { bulles: 'autre', color: 'blanc', price: '8' }],
        [13, 14, 11], (i, j) => (j === 2 ? {} : { champGuess: (i === 0) === (j === 0) ? 'oui' : 'non' }));
      call('POST', '/api/admin/reveal', { value: true }, tAdmin);
      const titles = call('GET', '/api/admin/overview', null, tAdmin).data.slideTitles;
      call('POST', '/api/admin/slide', { index: titles.indexOf('🫧 Spécial bulles') }, tAdmin);
      const aw = Object.fromEntries(call('GET', '/api/tv').data.slide.awards.map(a => [a.title, a.winners]));
      expect(aw['Le nez de Reims']).toEqual(['M1']);
      expect(aw['L’œil de taupe']).toEqual(['M2']);
      call('POST', '/api/admin/slide', { index: titles.indexOf('🍾 Champagne contre le reste') }, tAdmin);
      expect(call('GET', '/api/tv').data.slide.rows.length).toBe(3);
    });
    it('la devinette n’est pas enregistrée en soirée « vins »', () => {
      fresh();
      const a = reg('A', 1).token; reg('B', 2);
      call('POST', '/api/admin/start', {}, tAdmin);
      call('POST', '/api/admin/bottle', { num: 1 }, tAdmin);
      vote(a, 1, 12, { champGuess: 'oui' });
      expect(S().votes[0].champGuess).toBe(undefined);
    });
  });

  describe('v3.4 › 🧃 Sans alcool', () => {
    beforeEach(() => fresh());
    it('degré 0 accepté seulement pour une bouteille sans alcool', () => {
      expect(reg('A', 1, { degree: '0' })).toFailWith('Degré');
      expect(reg('A', 1, { degree: '0', sansAlcool: '1' })).toBeOk();
      expect(S().bottles[1].sansAlcool).toBe(true);
      expect(reg('B', 2, { degree: '5', sansAlcool: 'on' })).toFailWith('Sans alcool');
    });
    it('toujours hors concours, en soirée vins comme en soirée bulles', () => {
      soiree([{ degree: '0', sansAlcool: '1' }, {}, {}], [18, 12, 9]);
      expect(LHVC.Rankings.computeAll(S()).bottles.map(r => r.num).sort()).toEqual([2, 3]);
      S().theme = 'bulles'; S().bottles[1].bulles = 'cremant';
      expect(Sc.isHorsConcours(S(), 1)).toBe(true);
    });
    it('les téléphones le savent ; la révélation a sa diapo', () => {
      const t = soiree([{ degree: '0', sansAlcool: '1', color: 'rose' }, {}], [15, 12]);
      call('POST', '/api/admin/bottle', { num: 1 }, tAdmin);
      expect(call('GET', '/api/me', null, t[1]).data.currentSansAlcool).toBe(true);
      call('POST', '/api/admin/reveal', { value: true }, tAdmin);
      expect(call('GET', '/api/admin/overview', null, tAdmin).data.slideTitles.includes('🧃 Hors concours : sans alcool')).toBe(true);
    });
  });

  describe('v3.1 › Choix du thème', () => {
    beforeEach(() => fresh());
    it('libre avant les inscriptions, verrouillé ensuite', () => {
      expect(call('POST', '/api/admin/settings', { theme: 'cidre' }, tAdmin).data).toFailWith('Thème');
      expect(call('POST', '/api/admin/settings', { theme: 'bulles' }, tAdmin).data).toBeOk();
      expect(call('GET', '/api/meta').data.theme).toBe('bulles');
      reg('A', 1, { bulles: 'champagne', color: 'blanc' });
      expect(call('POST', '/api/admin/settings', { theme: 'vins' }, tAdmin).data).toFailWith('Nouvelle soirée');
    });
  });
};
