(() => {
  const { describe, it, expect } = LHVC.Test;
  const R = LHVC.Rankings, F = LHVC.Fixtures;
  const row = (res, num) => res.bottles.find(r => r.num === num);

  describe('Rankings › Classements bouteilles', () => {
    it('la note du propriétaire est exclue', () => {
      const s = F.trio();
      F.vote(s, 'alice', 1, 10); F.vote(s, 'bob', 1, 8); F.vote(s, 'carla', 1, 6);
      expect(row(R.computeAll(s), 1).rawMean).toBe(7);
    });
    it('général = moyenne + préférence couleur + bonus', () => {
      const s = F.trio();               // bob préfère le blanc, bouteille 1 rouge → +0,15
      F.vote(s, 'bob', 1, 8); F.vote(s, 'carla', 1, 6);
      expect(row(R.computeAll(s), 1).general).toBeCloseTo(7.075, 0.001);
    });
    it('olympique retire la plus haute et la plus basse', () => {
      const s = F.group(5);
      [2, 6, 7, 10].forEach((n, i) => F.vote(s, `m${i + 2}`, 1, n));
      const r = row(R.computeAll(s), 1);
      expect(r.olympic).toBeCloseTo(6.5);
      expect(r.rawMean).toBeCloseTo(6.25);
    });
    it('rapport qualité/prix = moyenne brute / prix', () => {
      const s = F.makeState();
      F.addMember(s, 'a', { num: 1, price: 5 }); F.addMember(s, 'b', { num: 2 });
      F.vote(s, 'b', 1, 6);
      expect(row(R.computeAll(s), 1).qp).toBeCloseTo(1.2);
    });
    it('une bouteille sans vote est ignorée', () => {
      const s = F.trio(); F.vote(s, 'bob', 1, 5);
      expect(R.computeAll(s).bottles).toHaveLength(1);
    });
    it('normalisé : décaler toutes les notes d\'un votant ne change pas l\'ordre', () => {
      const notes = { m1: [0, 6, 7, 4], m2: [5, 0, 8, 6], m3: [3, 7, 0, 9], m4: [6, 5, 4, 0] };
      const build = shift => {
        const s = F.group(4);
        Object.entries(notes).forEach(([k, arr]) => arr.forEach((n, j) => {
          if (`m${j + 1}` !== k) F.vote(s, k, j + 1, n + (k === 'm1' ? shift : 0));
        }));
        return [...R.computeAll(s).bottles].sort((a, b) => b.normalized - a.normalized).map(r => r.num);
      };
      expect(build(2)).toEqual(build(0));
    });
    it('normalisé : un votant qui met toujours la même note n\'influence rien', () => {
      const s = F.group(4);
      F.vote(s, 'm1', 2, 9); F.vote(s, 'm1', 3, 9);   // m1 note toujours pareil
      const res = R.computeAll(s);
      expect(row(res, 2).normalized).toBeCloseTo(row(res, 3).normalized, 1e-9);
    });
  });

  describe('Rankings › Trophées membres', () => {
    it('brave / enculé via écart à la moyenne', () => {
      const s = F.trio(); F.vote(s, 'bob', 1, 8); F.vote(s, 'carla', 1, 4);
      const m = R.computeAll(s).members;
      expect(m.find(x => x.key === 'bob').deviation).toBe(2);
      expect(R.topBy(m.filter(x => !isNaN(x.deviation)), 'deviation', false)[0].key).toBe('carla');
    });
    it('raspi : les ex-aequo marquent tous les deux', () => {
      const s = F.trio();
      F.vote(s, 'bob', 1, 5, { priceGuess: 9 }); F.vote(s, 'carla', 1, 5, { priceGuess: 11 });
      const m = R.computeAll(s).members;
      expect(m.find(x => x.key === 'bob').raspi).toBe(1);
      expect(m.find(x => x.key === 'carla').raspi).toBe(1);
    });
    it('empégué : seul le plus proche marque', () => {
      const s = F.trio();
      F.vote(s, 'bob', 1, 5, { degreeGuess: 13.2 }); F.vote(s, 'carla', 1, 5, { degreeGuess: 14 });
      const m = R.computeAll(s).members;
      expect(m.find(x => x.key === 'bob').empegue).toBe(1);
      expect(m.find(x => x.key === 'carla').empegue).toBe(0);
    });
    it('compte charclages réussis / ratés', () => {
      const s = F.trio();
      F.vote(s, 'bob', 1, 5, { charcleTarget: 'alice' });
      F.vote(s, 'carla', 1, 5, { charcleTarget: 'bob' });
      const m = R.computeAll(s).members;
      expect(m.find(x => x.key === 'bob').charclSuccess).toBe(1);
      expect(m.find(x => x.key === 'carla').charclFail).toBe(1);
    });
    it('étiquettes triées par nombre de votes', () => {
      const s = F.trio(); s.labelVotes = { bob: 1, carla: 1, alice: 2 };
      F.vote(s, 'bob', 1, 5);
      expect(R.computeAll(s).labels[0]).toEqual({ num: 1, votes: 2, owner: 'Alice' });
    });
  });

  describe('Rankings › topBy', () => {
    it('renvoie tous les ex-aequo', () => expect(R.topBy([{ x: 1 }, { x: 3 }, { x: 3 }], 'x')).toHaveLength(2));
    it('liste vide → []', () => expect(R.topBy([], 'x')).toEqual([]));
    it('ignore les NaN', () => expect(R.topBy([{ x: NaN }, { x: 2 }], 'x')[0].x).toBe(2));
  });
})();