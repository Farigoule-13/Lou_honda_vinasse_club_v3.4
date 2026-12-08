(() => {
  const { describe, it, beforeEach, expect } = LHVC.Test;
  const D = LHVC.Debug, F = LHVC.Fixtures;

  describe('Debug › Invariants', () => {
    it('état propre → aucune alerte', () => {
      const s = F.trio(); F.vote(s, 'bob', 1, 5, { charcleTarget: 'alice' });
      expect(D.checkInvariants(s)).toHaveLength(0);
    });
    it('détecte un vote en double', () => {
      const s = F.trio(); F.vote(s, 'bob', 1, 5); F.vote(s, 'bob', 1, 6);
      expect(D.checkInvariants(s).join()).toContain('double');
    });
    it('détecte un compteur de boucliers faux', () => {
      const s = F.trio(); s.members.alice.shieldsUsed = 2;
      expect(D.checkInvariants(s).join()).toContain('shieldsUsed');
    });
    it('détecte une bouteille orpheline', () => {
      const s = F.trio(); delete s.members.carla;
      expect(D.checkInvariants(s).join()).toContain('inconnu');
    });
  });

  describe('Simulation', () => {
    beforeEach(() => LHVC.State.resetAll());
    it('une soirée de 8 membres se déroule sans erreur', () => {
      const out = LHVC.Sim.run({ members: 8, seed: 1, verbose: false });
      expect(out.results.bottles).toHaveLength(8);
      expect(D.checkInvariants()).toHaveLength(0);
      expect(D.findNaN(out.results)).toHaveLength(0);
    });
    it('chaque bouteille a (membres − 1) votes comptés', () => {
      const out = LHVC.Sim.run({ members: 6, seed: 7, verbose: false });
      out.results.bottles.forEach(r => expect(r.nVotes).toBe(5));
    });
    it('même graine → mêmes résultats (déterminisme)', () => {
      const a = LHVC.Sim.run({ members: 6, seed: 99, verbose: false }).results.bottles.map(r => r.general);
      const b = LHVC.Sim.run({ members: 6, seed: 99, verbose: false }).results.bottles.map(r => r.general);
      expect(a).toEqual(b);
    });
    it('test de charge : 20 soirées de 3 à 12 membres', () => {
      expect(LHVC.Sim.stress(20, { silent: true })).toHaveLength(0);
    });
  });
})();