(() => {
  const { describe, it, expect } = LHVC.Test;
  const Sc = LHVC.Scoring, G = LHVC.Geo, F = LHVC.Fixtures;

  describe('Scoring › Prix', () => {
    it('10 € = 0', () => expect(Sc.priceBonus(10)).toBe(0));
    it('8,50 € = +0,5', () => expect(Sc.priceBonus(8.5)).toBeCloseTo(0.5));
    it('7 € = +1', () => expect(Sc.priceBonus(7)).toBeCloseTo(1));
    it('6,99 € ≈ +1,01 (palier 2)', () => expect(Sc.priceBonus(6.99)).toBeCloseTo(1.01));
    it('1,99 € = +3', () => expect(Sc.priceBonus(1.99)).toBeCloseTo(3));
    it('< 1,99 € plafonné à +3', () => expect(Sc.priceBonus(1)).toBe(3));
    it('13 € = -1', () => expect(Sc.priceBonus(13)).toBeCloseTo(-1));
    it('13,01 € ≈ -1,01', () => expect(Sc.priceBonus(13.01)).toBeCloseTo(-1.01));
    it('15 € ≈ -2,01', () => expect(Sc.priceBonus(15)).toBeCloseTo(-2.005));
    it('17 € = -3', () => expect(Sc.priceBonus(17)).toBeCloseTo(-3));
    it('> 17 € plafonné à -3', () => expect(Sc.priceBonus(40)).toBe(-3));
    it('barème décroissant au centime près (1→20 €)', () => {
      let prev = Infinity;
      for (let c = 100; c <= 2000; c++) {
        const b = Sc.priceBonus(c / 100);
        if (b > prev + 1e-9) throw new Error(`non monotone à ${c / 100} € (${prev} → ${b})`);
        prev = b;
      }
    });
    it('aucun saut > 0,05 pt entre deux centimes', () => {
      for (let c = 100; c < 2000; c++) {
        const d = Math.abs(Sc.priceBonus((c + 1) / 100) - Sc.priceBonus(c / 100));
        if (d > 0.05) throw new Error(`saut de ${d.toFixed(3)} à ${c / 100} €`);
      }
    });
  });

  describe('Scoring › Achat / distance / couleur', () => {
    it('supermarché = 0', () => expect(Sc.shopBonus('supermarche')).toBe(0));
    it('caviste = -CAVISTE_MALUS', () => expect(Sc.shopBonus('caviste')).toBe(-LHVC.Config.CAVISTE_MALUS));
    it('distance Marseille→Moscou ≈ 2 670 km', () => expect(G.refDistance()).toBeBetween(2600, 2750));
    it('distance Paris→Marseille ≈ 660 km', () => expect(G.distanceFromMarseille(48.8566, 2.3522)).toBeBetween(630, 690));
    it('vin de Moscou = 1 pt', () => expect(Sc.distanceBonus(55.76, 37.62)).toBeCloseTo(1));
    it('vin de Marseille = 0 pt', () => expect(Sc.distanceBonus(43.2965, 5.3698)).toBeCloseTo(0));
    it('vin australien plafonné', () => expect(Sc.distanceBonus(-34.5, 138.95)).toBe(LHVC.Config.DISTANCE_BONUS_CAP));
    it('zone inconnue = 0', () => expect(Sc.distanceBonus(null, null)).toBe(0));
    it('resolve("custom") avec texte invalide → null', () => expect(G.resolve('custom', 'abc', '')).toEqual({ lat: null, lon: null }));
    it('préfère rouge + vin blanc = +0,15', () => expect(Sc.colorPrefBonus('rouge', 'blanc')).toBe(0.15));
    it('préfère rouge + vin rouge = 0', () => expect(Sc.colorPrefBonus('rouge', 'rouge')).toBe(0));
  });

  describe('Scoring › Degré', () => {
    it('majorité à ±0,5 → bonus', () => {
      const s = F.trio(); F.addMember(s, 'dan', { num: 4 });
      F.vote(s, 'bob', 1, 5, { degreeGuess: 13.5 });
      F.vote(s, 'carla', 1, 5, { degreeGuess: 12.6 });
      F.vote(s, 'dan', 1, 5, { degreeGuess: 15 });
      expect(Sc.degreeBonus(s, 1)).toBe(LHVC.Config.DEGREE_MAJORITY_BONUS);
    });
    it('égalité 50/50 → pas de bonus (majorité stricte)', () => {
      const s = F.trio();
      F.vote(s, 'bob', 1, 5, { degreeGuess: 13 });
      F.vote(s, 'carla', 1, 5, { degreeGuess: 16 });
      expect(Sc.degreeBonus(s, 1)).toBe(0);
    });
    it('le vote du propriétaire ne compte pas', () => {
      const s = F.trio();
      F.vote(s, 'alice', 1, 5, { degreeGuess: 13 });   // propriétaire : ignoré
      F.vote(s, 'bob', 1, 5, { degreeGuess: 16 });
      F.vote(s, 'carla', 1, 5, { degreeGuess: 16 });
      expect(Sc.degreeBonus(s, 1)).toBe(0);
    });
  });

  describe('Scoring › Charclage & bouclier', () => {
    it('charclage réussi → -1 sur la bouteille du charclé', () => {
      const s = F.trio(); F.vote(s, 'bob', 1, 5, { charcleTarget: 'alice' });
      expect(Sc.bottleBreakdown(s, 1).charclageRecu).toBe(-1);
    });
    it('charclage raté → -1 sur la bouteille du charcleur', () => {
      const s = F.trio(); F.vote(s, 'carla', 1, 5, { charcleTarget: 'bob' });
      expect(Sc.bottleBreakdown(s, 3).charclageRate).toBe(-1);
      expect(Sc.bottleBreakdown(s, 2).charclageRecu).toBe(0);  // bob n'est pas pénalisé
    });
    it('2 charclages réussis = -2 (cumulatif)', () => {
      const s = F.trio();
      F.vote(s, 'bob', 1, 5, { charcleTarget: 'alice' });
      F.vote(s, 'carla', 1, 5, { charcleTarget: 'alice' });
      expect(Sc.bottleBreakdown(s, 1).charclageRecu).toBe(-2);
    });
    it('2 boucliers annulent un charclage', () => {
      const s = F.trio();
      F.vote(s, 'bob', 1, 5, { charcleTarget: 'alice' });
      F.vote(s, 'alice', 1, 5, { shields: 2 });
      const bd = Sc.bottleBreakdown(s, 1);
      expect(bd.charclageRecu + bd.bouclier).toBe(0);
    });
    it('1 bouclier = +0,5', () => {
      const s = F.trio();
      F.vote(s, 'bob', 1, 5, { charcleTarget: 'alice' });
      F.vote(s, 'alice', 1, 5, { shields: 1 });
      expect(Sc.bottleBreakdown(s, 1).bouclier).toBe(0.5);
    });
    it('bouclier sans charclage = 0 (pas de bonus créé)', () => {
      const s = F.trio(); F.vote(s, 'alice', 1, 5, { shields: 2 });
      expect(Sc.bottleBreakdown(s, 1).bouclier).toBe(0);
    });
    it('le bouclier ne protège pas d\'un charclage RATÉ', () => {
      const s = F.trio();
      F.vote(s, 'alice', 2, 5, { charcleTarget: 'carla' });   // raté
      F.vote(s, 'alice', 1, 5, { shields: 2 });
      expect(Sc.bottleBreakdown(s, 1).total).toBe(-1);
    });
  });

  describe('Scoring › Total', () => {
    it('total = somme des composantes', () => {
      const s = F.makeState();
      F.addMember(s, 'ivan', { num: 1, price: 8.5, shop: 'caviste', lat: 55.76, lon: 37.62 });
      // +0,5 (prix) -0,5 (caviste) +1 (Moscou) = 1
      expect(Sc.bottleBreakdown(s, 1).total).toBeCloseTo(1);
    });
  });
})();