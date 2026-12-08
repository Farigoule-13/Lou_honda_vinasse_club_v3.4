/* =========================================================
 * FIXTURES — Construit des états "à la main" (sans validation)
 * pour tester Scoring et Rankings indépendamment de State.
 * ========================================================= */
LHVC.Fixtures = (() => {
  const makeState = () => ({
    version: 1, currentBottle: null, revealed: false,
    members: {}, bottles: {}, votes: [], labelVotes: {},
  });

  function addMember(s, key, { num, color = 'rouge', favColor = 'rouge', price = 10, degree = 13,
                               shop = 'supermarche', lat = null, lon = null } = {}) {
    s.members[key] = { name: key.charAt(0).toUpperCase() + key.slice(1), bottleNum: num,
                       favColor, shieldsUsed: 0, charclagesUsed: 0 };
    s.bottles[num] = { num, ownerKey: key, color, price, degree, shop, origin: '', locationKey: '', lat, lon };
    return s;
  }

  function vote(s, voterKey, bottleNum, note, x = {}) {
    s.votes.push({
      bottleNum, voterKey, note,
      degreeGuess: x.degreeGuess ?? NaN, priceGuess: x.priceGuess ?? NaN,
      charcleTarget: x.charcleTarget ?? null, shields: x.shields ?? 0,
    });
    if (x.charcleTarget) s.members[voterKey].charclagesUsed++;
    if (x.shields) s.members[voterKey].shieldsUsed += x.shields;
    return s;
  }

  /* Trio standard : alice(1, rouge) / bob(2, blanc, préfère blanc) / carla(3, rouge) */
  function trio() {
    const s = makeState();
    addMember(s, 'alice', { num: 1 });
    addMember(s, 'bob',   { num: 2, color: 'blanc', favColor: 'blanc' });
    addMember(s, 'carla', { num: 3 });
    return s;
  }

  /* N membres, bouteille i apportée par mi, tout en rouge à 10 € */
  function group(n) {
    const s = makeState();
    for (let i = 1; i <= n; i++) addMember(s, `m${i}`, { num: i });
    return s;
  }

  return { makeState, addMember, vote, trio, group };
})();