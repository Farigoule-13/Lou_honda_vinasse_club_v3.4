(() => {
  const { describe, it, beforeEach, expect } = LHVC.Test;
  const S = LHVC.State;

  const reg = (name, num, x = {}) => S.registerMember({
    name, bottleNum: num, color: 'rouge', favColor: 'rouge', price: 9, degree: 13,
    shop: 'supermarche', origin: '', locationKey: '', lat: null, lon: null, ...x,
  });
  const vote = (voterKey, x = {}) => S.castVote({ voterKey, note: 5, degreeGuess: 13, priceGuess: 10, ...x });
  const setupTrio = () => { reg('Alice', 1); reg('Bob', 2); reg('Carla', 3); S.setCurrentBottle(1); };

  describe('State › Enregistrement', () => {
    beforeEach(() => S.resetAll());
    it('enregistrement valide', () => expect(reg('Alice', 1)).toBeOk());
    it('nom vide refusé', () => expect(reg('  ', 1)).toFailWith('Nom'));
    it('nom en double refusé (insensible à la casse)', () => { reg('Alice', 1); expect(reg('ALICE ', 2)).toFailWith('déjà'); });
    it('numéro en double refusé', () => { reg('Alice', 1); expect(reg('Bob', 1)).toFailWith('numéro'); });
    it('numéro non entier refusé', () => expect(reg('Alice', 1.5)).toFailWith('Numéro'));
    it('prix nul refusé', () => expect(reg('Alice', 1, { price: 0 })).toFailWith('Prix'));
    it('prix NaN refusé (champ vide)', () => expect(reg('Alice', 1, { price: NaN })).toFailWith('Prix'));
    it('degré absurde refusé', () => expect(reg('Alice', 1, { degree: 80 })).toFailWith('Degré'));
    it('couleur invalide refusée', () => expect(reg('Alice', 1, { color: 'rosé' })).toFailWith('Couleur'));
  });

  describe('State › Carte de membre', () => {
    beforeEach(() => S.resetAll());
    it('pas de carte à la 1re participation', () => expect(reg('Alice', 1).data.giveCard).toBe(false));
    it('carte à la 2e participation', () => {
      reg('Alice', 1); S.resetSoiree();
      expect(reg('Alice', 4).data.giveCard).toBe(true);
    });
    it('carte remise une seule fois', () => {
      reg('Alice', 1); S.resetSoiree(); reg('Alice', 1); S.resetSoiree();
      const r = reg('Alice', 1);
      expect(r.data.giveCard).toBe(false);
      expect(r.data.participations).toBe(3);
    });
    it('supprimer un membre décrémente ses participations', () => {
      reg('Alice', 1); S.removeMember('alice');
      expect(S.getRegistry().alice.participations).toBe(0);
    });
  });

  describe('State › Votes', () => {
    beforeEach(() => S.resetAll());
    it('pas de bouteille en cours → refus', () => { reg('Alice', 1); expect(vote('alice')).toFailWith('Aucune'); });
    it('vote valide', () => { setupTrio(); expect(vote('bob')).toBeOk(); });
    it('double vote refusé', () => { setupTrio(); vote('bob'); expect(vote('bob')).toFailWith('déjà'); });
    it('note hors bornes refusée', () => { setupTrio(); expect(vote('bob', { note: LHVC.Config.NOTE_MAX + 1 })).toFailWith('Note'); });
    it('votant inconnu refusé', () => { setupTrio(); expect(vote('zorro')).toFailWith('nom'); });
    it('le propriétaire ne peut pas charcler sa bouteille', () => { setupTrio(); expect(vote('alice', { charcleTarget: 'bob' })).toFailWith('propre'); });
    it('auto-charclage refusé', () => { setupTrio(); expect(vote('bob', { charcleTarget: 'bob' })).toFailWith('toi-même'); });
    it('charclage incrémente le compteur', () => {
      setupTrio(); vote('bob', { charcleTarget: 'alice' });
      expect(S.get().members.bob.charclagesUsed).toBe(1);
    });
    it('bouclier refusé à un non-propriétaire', () => { setupTrio(); expect(vote('bob', { shields: 1 })).toFailWith('Bouclier'); });
    it('bouclier : max 2', () => { setupTrio(); expect(vote('alice', { shields: 3 })).toFailWith('boucliers'); });
    it('bouclier : 2 acceptés', () => {
      setupTrio(); expect(vote('alice', { shields: 2 })).toBeOk();
      expect(S.get().members.alice.shieldsUsed).toBe(2);
    });
    it('un vote refusé ne modifie pas l\'état', () => {
      setupTrio(); const before = JSON.stringify(S.get());
      vote('alice', { charcleTarget: 'bob' });
      expect(JSON.stringify(S.get())).toBe(before);
    });
  });

  describe('State › Correction de vote (v2)', () => {
    beforeEach(() => S.resetAll());
    it('note maximale = 20', () => { setupTrio(); expect(vote('bob', { note: 20 })).toBeOk(); });
    it('note 20,5 refusée', () => { setupTrio(); expect(vote('bob', { note: 20.5 })).toFailWith('Note'); });
    it('annuler puis revoter', () => {
      setupTrio(); vote('bob', { note: 8 });
      expect(S.retractVote('bob')).toBeOk();
      expect(vote('bob', { note: 15 })).toBeOk();
      expect(S.get().votes.filter(v => v.voterKey === 'bob')).toHaveLength(1);
      expect(S.get().votes[0].note).toBe(15);
    });
    it('annuler rend le charclage', () => {
      setupTrio(); vote('bob', { charcleTarget: 'alice' });
      S.retractVote('bob');
      expect(S.get().members.bob.charclagesUsed).toBe(0);
    });
    it('annuler rend les boucliers', () => {
      setupTrio(); vote('alice', { shields: 2 });
      S.retractVote('alice');
      expect(S.get().members.alice.shieldsUsed).toBe(0);
    });
    it('annuler sans avoir voté → refus', () => { setupTrio(); expect(S.retractVote('bob')).toFailWith('pas encore'); });
    it('on ne peut pas annuler le vote d\'une bouteille passée', () => {
      setupTrio(); vote('bob'); S.setCurrentBottle(2);
      expect(S.retractVote('bob')).toFailWith('pas encore');
    });
  });

  describe('State › Recommencer la partie (v2.2)', () => {
    beforeEach(() => S.resetAll());
    it('garde les inscrits et leurs bouteilles, efface votes et compétences', () => {
      setupTrio(); vote('bob', { charcleTarget: 'alice' }); vote('alice', { shields: 1 }); S.castLabelVote('carla', 1); S.setRevealed(true);
      expect(S.restartSoiree()).toBeOk();
      const s = S.get();
      expect(Object.keys(s.members)).toHaveLength(3);
      expect(Object.keys(s.bottles)).toHaveLength(3);
      expect(s.votes).toHaveLength(0);
      expect(s.labelVotes).toEqual({});
      expect(s.currentBottle).toBe(null);
      expect(s.revealed).toBe(false);
      expect(s.members.bob.charclagesUsed).toBe(0);
      expect(s.members.alice.shieldsUsed).toBe(0);
    });
    it('ne compte pas une participation de plus', () => {
      setupTrio(); S.restartSoiree();
      expect(S.getRegistry().alice.participations).toBe(1);
    });
  });

  describe('State › Étiquette & suppression', () => {
    beforeEach(() => S.resetAll());
    it('vote étiquette pour sa propre bouteille refusé', () => { setupTrio(); expect(S.castLabelVote('alice', 1)).toFailWith('propre'); });
    it('double vote étiquette refusé', () => { setupTrio(); S.castLabelVote('alice', 2); expect(S.castLabelVote('alice', 3)).toFailWith('déjà'); });
    it('suppression nettoie bouteille, votes et étiquettes', () => {
      setupTrio(); vote('bob'); vote('carla'); S.castLabelVote('carla', 1);
      S.removeMember('alice');
      const s = S.get();
      expect(s.bottles[1]).toBe(undefined);
      expect(s.votes).toHaveLength(0);
      expect(s.labelVotes).toEqual({});
      expect(s.currentBottle).toBe(null);
    });
  });
})();