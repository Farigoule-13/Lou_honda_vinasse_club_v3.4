/* =========================================================
 * UI RESULTS — Affichage des 12 classements
 * ========================================================= */
LHVC.UI.Results = (() => {
  const { esc, fmt, signed, medal, table } = LHVC.UI.Common;
  const R = LHVC.Rankings;
  let root;

  const bottleLabel = r => `N°${r.num} <small>(${r.bottle.color})</small>`;

  function rankCard(title, rows, key, { desc = true, digits = 2, suffix = '' } = {}) {
    const sorted = [...rows].sort((a, b) => desc ? b[key] - a[key] : a[key] - b[key]);
    return `<div class="card"><h2>${title}</h2>${table(['#', 'Bouteille', 'Apportée par', 'Score'],
      sorted.map((r, i) => [medal(i), bottleLabel(r), esc(r.owner), fmt(r[key], digits) + suffix]))}</div>`;
  }

  function award(title, list, valueFn) {
    const winner = list.length ? list.map(x => esc(x.name ?? `N°${x.num} (${x.owner})`)).join(' & ') : '—';
    return `<div class="award"><h3>${title}</h3><div class="winner">${winner}</div>
      <div class="hint">${list.length ? valueFn(list[0]) : ''}</div></div>`;
  }

  function awardsCard(res) {
    const { bottles: b, members: m, labels } = res;
    const voters = m.filter(x => !isNaN(x.deviation));
    return `<div class="card"><h2>🏅 Trophées</h2><div class="awards">
      ${award('⚡ Vin le plus clivant', R.topBy(b, 'std'), x => `écart-type ${fmt(x.std)}`)}
      ${award('🤝 Vin qui met tout le monde corda', R.topBy(b, 'std', false), x => `écart-type ${fmt(x.std)}`)}
      ${award('🏷️ Plus belle étiquette', labels.length ? R.topBy(labels, 'votes') : [], x => `${x.votes} vote(s)`)}
      ${award('💰 Meilleur rapport qualité/prix', R.topBy(b, 'qp'), x => `${fmt(x.qp, 3)} pt/€`)}
      ${award('😇 Le brave', R.topBy(voters, 'deviation'), x => `écart moyen ${signed(x.deviation)}`)}
      ${award("😈 L'enculé", R.topBy(voters, 'deviation', false), x => `écart moyen ${signed(x.deviation)}`)}
      ${award('🔍 Le raspi (prix)', R.topBy(m, 'raspi').filter(x => x.raspi > 0), x => `${x.raspi} bouteille(s)`)}
      ${award("🥴 L'empégué (degré)", R.topBy(m, 'empegue').filter(x => x.empegue > 0), x => `${x.empegue} bouteille(s)`)}
      ${award('🎯 Charcleur of the night', R.topBy(m, 'charclSuccess').filter(x => x.charclSuccess > 0), x => `${x.charclSuccess} réussi(s)`)}
      ${award('🤡 Vier of the night', R.topBy(m, 'charclFail').filter(x => x.charclFail > 0), x => `${x.charclFail} raté(s)`)}
    </div></div>`;
  }

  function breakdownCard(rows) {
    const body = [...rows].sort((a, b) => a.num - b.num).map(r => {
      const d = r.breakdown;
      return [bottleLabel(r), esc(r.owner), fmt(r.bottle.price) + ' €', signed(d.prix), signed(d.achat),
        signed(d.distance), signed(d.degre), signed(d.charclageRecu), signed(d.bouclier),
        signed(d.charclageRate), `<strong>${signed(d.total)}</strong>`];
    });
    return `<div class="card"><h2>🧮 Détail des bonus/malus</h2>
      <details><summary>Afficher</summary>${table(['Bouteille', 'Par', 'Prix', 'Bonus prix', 'Achat', 'Distance',
        'Degré', 'Charcl. reçu', 'Bouclier', 'Charcl. raté', 'Total'], body)}</details></div>`;
  }

  function render() {
    const s = LHVC.State.get();
    if (!s.revealed) {
      root.innerHTML = `<div class="card success"><div class="big">🙈</div>
        <h2>Résultats pas encore révélés</h2><p>L'organisateur les révélera quand tout le monde aura voté.</p></div>`;
      return;
    }
    const res = R.computeAll(s);
    if (!res.bottles.length) { root.innerHTML = `<div class="card"><p>Aucun vote pour l'instant.</p></div>`; return; }
    root.innerHTML =
      rankCard('1️⃣ Classement brut (notes brutes)', res.bottles, 'rawMean') +
      rankCard('🏆 Classement général (bonus/malus)', res.bottles, 'general') +
      rankCard('2️⃣ Classement normalisé', res.bottles, 'normalized') +
      rankCard('3️⃣ Classement olympique', res.bottles, 'olympic') +
      awardsCard(res) +
      breakdownCard(res.bottles);
  }

  return { init: el => { root = el; }, render };
})();