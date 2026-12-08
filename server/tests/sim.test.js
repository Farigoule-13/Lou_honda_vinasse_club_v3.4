/* =========================================================
 * Tests des simulations en masse (v2.2) : statistiques, rapport
 * HTML et garde-fous du lanceur. Petites séries pour rester rapide.
 * ========================================================= */
const { runMany, spearman, ranks } = require('../lib/sim-stats');
const { renderReport } = require('../lib/sim-report');
const { clampRuns, MAX_RUNS } = require('../lib/sim-runner');
const { createAuth } = require('../lib/auth');
const { createApi } = require('../lib/api');
const { createSettings } = require('../lib/settings');
const { createTickets } = require('../lib/tickets');

module.exports = (LHVC) => {
  const { describe, it, expect } = LHVC.Test;
  let cache = null;
  const stats = () => (cache ||= runMany(LHVC, { runs: 30, seed: 3 }));

  describe('Simulations › Statistiques', () => {
    it('rangs et Spearman : ordre identique = 1, inverse = −1, ex-æquo partagés', () => {
      expect(spearman([1, 2, 3, 4], [10, 20, 30, 40])).toBe(1);
      expect(spearman([1, 2, 3, 4], [4, 3, 2, 1])).toBe(-1);
      expect(ranks([5, 9, 5]).join(',')).toBe('2.5,1,2.5');
    });
    it('compte les soirées, bouteilles et votes', () => {
      const s = stats();
      expect(s.meta.runs).toBe(30);
      expect(s.meta.bottles > 30 * 5).toBe(true);
      expect(s.meta.votes > s.meta.bottles).toBe(true);
    });
    it('les 4 classements sont mesurés, pourcentages entre 0 et 100', () => {
      const s = stats();
      expect(s.rankingStats.map(r => r.key).sort().join()).toBe('general,normalized,olympic,rawMean');
      s.rankingStats.forEach(r => { expect(r.hit >= 0 && r.hit <= 100).toBe(true); expect(r.rho >= -1 && r.rho <= 1).toBe(true); });
    });
    it('les parts de variance des ingrédients font 100 %', () => {
      const tot = stats().components.reduce((a, c) => a + c.share, 0);
      expect(Math.abs(tot - 100) < 1e-6).toBe(true);
    });
    it('toutes les tailles de groupe sont représentées (6 à 12 joueurs)', () => {
      expect(stats().bySize.reduce((a, b) => a + b.count, 0)).toBe(30);
      expect(stats().bySize.length).toBe(4);
    });
    it('même graine → mêmes résultats', () => {
      const a = runMany(LHVC, { runs: 5, seed: 11 }), b = runMany(LHVC, { runs: 5, seed: 11 });
      expect(JSON.stringify(a.rankingStats)).toBe(JSON.stringify(b.rankingStats));
    });
  });

  describe('Simulations › Rapport HTML', () => {
    const html = () => renderReport(stats(), LHVC.Config, { version: 'test' });
    it('page autonome avec les deux onglets', () => {
      const h = html();
      expect(h.startsWith('<!DOCTYPE html>')).toBe(true);
      expect(h.includes('🏆 Résultats')).toBe(true);
      expect(h.includes('📊 Statistiques &amp; paramètres')).toBe(true);
      expect(/<script[^>]+src=|<link[^>]+href=/.test(h)).toBe(false);   // aucun fichier externe
    });
    it('aucune valeur cassée (NaN, undefined)', () => {
      const h = html();
      expect(/NaN|undefined/.test(h)).toBe(false);
    });
    it('rappelle les règles et les hypothèses de simulation', () => {
      const h = html();
      expect(h.includes('Malus caviste')).toBe(true);
      expect(h.includes('flairMin')).toBe(true);
      expect(h.includes(`de ${LHVC.Config.NOTE_MIN} à ${LHVC.Config.NOTE_MAX}`)).toBe(true);
    });
  });

  describe('Simulations › Lanceur & accès', () => {
    it('nombre de soirées borné', () => {
      expect(clampRuns(3)).toBe(10);
      expect(clampRuns(999999)).toBe(MAX_RUNS);
      expect(clampRuns('abc')).toBe(1000);
    });
    it('seul l’animateur peut lancer les simulations', () => {
      LHVC.State.resetAll();
      const api = createApi({ LHVC, auth: createAuth(null), settings: createSettings(null), tickets: createTickets(null) });
      const t = api.handle('POST', '/api/admin/login', { pin: LHVC.Config.ADMIN_PIN }).data.token;
      expect(api.isAdminToken(t)).toBe(true);
      expect(api.isAdminToken(null)).toBe(false);
      expect(api.isAdminToken('bidon')).toBe(false);
    });
    it('le script tourne dans un processus à part et renvoie le rapport', () => {
      const { execFileSync } = require('child_process');
      const out = execFileSync(process.execPath, [require('path').join(__dirname, '..', 'tools', 'simulations.js'), '--stdout', '--n', '10', '--seed', '1'],
        { encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 });
      expect(out.startsWith('<!DOCTYPE html>')).toBe(true);
      expect(out.includes('10 soirées imaginaires')).toBe(true);
    });
  });
};
