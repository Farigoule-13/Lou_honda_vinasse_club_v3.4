(() => {
  const { describe, it, expect } = LHVC.Test;
  const St = LHVC.Stats;

(() => {
  const { describe, it, expect } = LHVC.Test;

  describe('API › Les modules exposent bien leurs fonctions', () => {
    const api = {
      State:    ['get', 'getRegistry', 'subscribe', 'registerMember', 'removeMember', 'updateBottle', 'setCurrentBottle',
                 'castVote', 'retractVote', 'castLabelVote', 'setRevealed', 'resetSoiree', 'restartSoiree', 'resetAll', 'reload'],
      Scoring:  ['priceBonus', 'shopBonus', 'distanceBonus', 'colorPrefBonus', 'degreeBonus',
                 'isScoringVote', 'isCharclageSuccess', 'charclageEffects', 'bottleBreakdown'],
      Rankings: ['computeAll', 'topBy', 'normalizedNotes'],
      Stats:    ['mean', 'std', 'olympicMean', 'groupBy'],
      Storage:  ['loadSoiree', 'saveSoiree', 'loadRegistry', 'saveRegistry', 'exportAll', 'importAll'],
      Geo:      ['distanceFromMarseille', 'refDistance', 'options', 'resolve', 'labelOf'],
    };
    Object.entries(api).forEach(([mod, fns]) => fns.forEach(fn =>
      it(`LHVC.${mod}.${fn} existe`, () => expect(typeof LHVC[mod]?.[fn]).toBe('function'))));

    it('mode test actif (stockage isolé)', () => expect(LHVC.Config.TEST_MODE).toBe(true));
  });

  describe('Scoring › Pas de zéro négatif', () => {
    it('aucun -0 dans le détail d\'une bouteille sans charclage', () => {
      const s = LHVC.Fixtures.trio();
      const { meta, ...parts } = LHVC.Scoring.bottleBreakdown(s, 1);
      Object.entries(parts).forEach(([k, v]) => {
        if (Object.is(v, -0)) throw new Error(`${k} vaut -0`);
      });
    });
  });
})();


  describe('Stats', () => {
    it('moyenne simple', () => expect(St.mean([1, 2, 3])).toBe(2));
    it('moyenne vide = NaN', () => expect(Number.isNaN(St.mean([]))).toBe(true));
    it('écart-type de référence (=2)', () => expect(St.std([2, 4, 4, 4, 5, 5, 7, 9])).toBeCloseTo(2, 1e-9));
    it('écart-type d\'une seule valeur = 0', () => expect(St.std([7])).toBe(0));
    it('écart-type de notes identiques = 0', () => expect(St.std([5, 5, 5])).toBe(0));
    it('olympique retire min et max', () => expect(St.olympicMean([1, 5, 6, 10])).toBe(5.5));
    it('olympique < 3 notes = moyenne simple', () => expect(St.olympicMean([3, 7])).toBe(5));
    it('olympique ne retire qu\'UN min et UN max', () => expect(St.olympicMean([2, 2, 8, 8])).toBe(5));
    it('olympique ne modifie pas le tableau', () => {
      const a = [3, 1, 2]; St.olympicMean(a); expect(a).toEqual([3, 1, 2]);
    });
    it('groupBy', () => expect(St.groupBy([1, 2, 3, 4], x => x % 2)).toEqual({ 0: [2, 4], 1: [1, 3] }));
  });
})();