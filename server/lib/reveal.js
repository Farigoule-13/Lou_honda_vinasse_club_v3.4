/* =========================================================
 * REVEAL — Construit les « diapos » de la révélation à partir
 * des calculs existants (LHVC.Rankings). Ces données ne sont
 * envoyées qu'APRÈS la révélation : elles contiennent les noms
 * des propriétaires.
 * ========================================================= */
const EPS = 1e-9;
const r2 = x => (x == null || Number.isNaN(x) ? null : Math.round(x * 100) / 100);

function buildSlides(LHVC, s, { open = false } = {}) {
  const R = LHVC.Rankings, Geo = LHVC.Geo, C = LHVC.Config, Sc = LHVC.Scoring;
  const res = R.computeAll(s);
  const B = res.bottles, M = res.members;

  const bottleInfo = r => ({
    num: r.num, owner: r.owner, color: r.bottle.color, price: r.bottle.price,
    degree: r.bottle.degree, shop: r.bottle.shop, origin: r.bottle.origin || '',
    zone: Geo.labelOf(r.bottle.locationKey),
  });

  /* Rang avec ex-aequo : 1 + nombre de scores strictement meilleurs */
  function ranking(key, title, subtitle) {
    const valid = B.filter(r => !Number.isNaN(r[key]));
    const rows = [...valid].sort((a, b) => b[key] - a[key]).map(r => ({
      rank: 1 + valid.filter(o => o[key] > r[key] + EPS).length,
      ...bottleInfo(r), score: r2(r[key]), nVotes: r.nVotes,
    }));
    return { type: 'ranking', key, title, subtitle, max: C.NOTE_MAX, rows };
  }

  const bottleLabel = x => `N°${x.num} · ${x.owner}`;
  function award(icon, title, list, label, detail) {
    return { icon, title, winners: list.map(label), detail: list.length ? detail(list[0]) : '' };
  }
  const voters = M.filter(x => !Number.isNaN(x.deviation));
  const f = (x, d = 2) => (x == null || Number.isNaN(x) ? '—' : Number(x).toFixed(d).replace('.', ','));
  const signed = x => (x > 0 ? '+' : '') + f(x);

  if (open) return withExtras(openSlides());

  const slides = [
    {
      type: 'intro', title: 'Les résultats',
      nBottles: B.length, nVoters: Object.keys(s.members).length, nVotes: s.votes.length,
    },
    {
      type: 'awards', title: 'Les trophées des bouteilles',
      awards: [
        award('⚡', 'Vin le plus clivant', R.topBy(B, 'std'), bottleLabel, x => `écart-type ${f(x.std)}`),
        award('🤝', 'Vin qui met tout le monde corda', R.topBy(B, 'std', false), bottleLabel, x => `écart-type ${f(x.std)}`),
        award('🏷️', 'Plus belle étiquette', res.labels.length ? R.topBy(res.labels, 'votes') : [], bottleLabel, x => `${x.votes} vote(s)`),
        award('💰', 'Meilleur rapport qualité/prix', R.topBy(B, 'qp'), bottleLabel, x => `${f(x.qp, 2)} pt par €`),
      ],
    },
    {
      type: 'awards', title: 'Les trophées des membres',
      awards: [
        award('😇', 'Le brave', R.topBy(voters, 'deviation'), x => x.name, x => `${signed(x.deviation)} pt en moyenne`),
        award('😈', "L'enculé", R.topBy(voters, 'deviation', false), x => x.name, x => `${signed(x.deviation)} pt en moyenne`),
        award('🔍', 'Le raspi (prix)', R.topBy(M, 'raspi').filter(x => x.raspi > 0), x => x.name, x => `${x.raspi} bouteille(s)`),
        award('🥴', "L'empégué (degré)", R.topBy(M, 'empegue').filter(x => x.empegue > 0), x => x.name, x => `${x.empegue} bouteille(s)`),
        award('🎯', 'Charcleur of the night', R.topBy(M, 'charclSuccess').filter(x => x.charclSuccess > 0), x => x.name, x => `${x.charclSuccess} réussi(s)`),
        award('🤡', 'Vier of the night', R.topBy(M, 'charclFail').filter(x => x.charclFail > 0), x => x.name, x => `${x.charclFail} raté(s)`),
      ],
    },
    ranking('olympic', '3️⃣ Classement olympique', 'Sans la note la plus haute ni la plus basse'),
    ranking('normalized', '2️⃣ Classement normalisé', 'Les juges trop gentils ou trop sévères pèsent moins'),
    ranking('rawMean', '1️⃣ Classement brut', 'Moyenne des notes, sans aucun bonus ni malus'),
    { ...ranking('general', '🏆 Classement général', 'Notes + préférence couleur + bonus et malus'), podium: true },
    {
      type: 'table', title: '🧮 Qui a apporté quoi ?',
      head: ['N°', 'Apportée par', 'Vin', 'Prix', 'Bonus prix', 'Achat', 'Distance', 'Degré', 'Charcl. reçu', 'Bouclier', 'Charcl. raté', 'Total bonus'],
      rows: [...B].sort((a, b) => a.num - b.num).map(r => {
        const d = r.breakdown;
        return [r.num, r.owner, `${r.bottle.color}${r.bottle.origin ? ' · ' + r.bottle.origin : ''}`, `${f(r.bottle.price)} €`,
          signed(d.prix), signed(d.achat), signed(d.distance), signed(d.degre),
          signed(d.charclageRecu), signed(d.bouclier), signed(d.charclageRate), signed(d.total)];
      }),
    },
  ];
  return withExtras(slides);

  /* ---------- 🫧 Bulles et hors concours (v3.1) : glissés juste avant les classements ---------- */
  function withExtras(list) {
    const extra = [...bullesSlides(), ...hcSlides()];
    const i = list.findIndex(x => x.type === 'ranking');
    list.splice(i < 0 ? list.length : i, 0, ...extra);
    return list;
  }
  /* (des fonctions et non des constantes : elles servent avant d'être atteintes dans le code, après le « return ») */
  function BUL(t) { return { champagne: '🍾 Champagne', cremant: '🥂 Crémant', autre: '🫧 Autres bulles' }[t] || '🍷 Vin tranquille'; }
  function COUL(c) { return { rouge: 'rouge', blanc: 'blanc', rose: 'rosé' }[c] || c; }
  function ownerOf(n) { return s.members[s.bottles[n]?.ownerKey]?.name ?? '?'; }
  /* Les bouteilles hors concours : moyenne pour le plaisir, sans aucun bonus (notes des autres que le propriétaire) */
  function hcSlides() {
    const hc = Object.keys(s.bottles).map(Number).filter(n => Sc.isHorsConcours(s, n));
    if (!hc.length) return [];
    const rows = hc.map(n => {
      const notes = s.votes.filter(v => v.bottleNum === n && v.voterKey !== s.bottles[n].ownerKey).map(v => v.note);
      return { n, mean: notes.length ? notes.reduce((a, x) => a + x, 0) / notes.length : NaN, nv: notes.length };
    }).sort((a, b) => (Number.isNaN(b.mean) ? -1 : b.mean) - (Number.isNaN(a.mean) ? -1 : a.mean));
    const kind = n => (s.bottles[n].sansAlcool ? 'sa' : s.bottles[n].bulles ? 'bu' : 'tr');
    const kinds = [...new Set(hc.map(kind))];
    const TITLES = { bu: '🫧 Hors concours : les bulles', tr: '🍷 Hors concours : les vins tranquilles', sa: '🧃 Hors concours : sans alcool' };
    return [{
      type: 'table', title: kinds.length === 1 ? TITLES[kinds[0]] : '🥂 Hors concours',
      subtitle: 'Goûtées et notées pour le plaisir : elles ne comptent dans aucun classement',
      head: ['N°', 'Apportée par', 'Vin', 'Prix', 'Moyenne', 'Notes'],
      rows: rows.map(r => {
        const b = s.bottles[r.n];
        return [r.n, ownerOf(r.n), `${b.sansAlcool ? '🧃 Sans alcool · ' : ''}${BUL(b.bulles || '')} ${COUL(b.color)}${b.origin ? ' · ' + b.origin : ''}`, `${f(b.price)} €`, f(r.mean), r.nv];
      }),
    }];
  }
  /* Soirée bulles : 🍾 le nez de Reims (champagne reconnu à l'aveugle) et champagne contre le reste */
  function bullesSlides() {
    if (!Sc.isBullesSoiree(s)) return [];
    const out = [];
    const guesses = s.votes.filter(v => v.champGuess && Sc.isScoringVote(s, v));
    if (guesses.length) {
      const score = {};
      guesses.forEach(v => {
        const ok = (s.bottles[v.bottleNum].bulles === 'champagne') === (v.champGuess === 'oui');
        score[v.voterKey] = score[v.voterKey] || { name: s.members[v.voterKey]?.name ?? '?', good: 0, n: 0 };
        score[v.voterKey].n++; if (ok) score[v.voterKey].good++;
      });
      const L = Object.values(score);
      out.push({ type: 'awards', title: '🫧 Spécial bulles', awards: [
        award('🍾', 'Le nez de Reims', R.topBy(L, 'good').filter(x => x.good > 0), x => x.name, x => `${x.good} / ${x.n} champagnes bien reconnus`),
        award('🙈', 'L’œil de taupe', R.topBy(L.map(x => ({ ...x, bad: x.n - x.good })), 'bad').filter(x => x.bad > 0), x => x.name, x => `${x.bad} erreur(s)`),
      ] });
    }
    const groups = ['champagne', 'cremant', 'autre'].map(t => {
      const rows = B.filter(r => (r.bottle.bulles || '') === t);
      const avg = k => (rows.length ? rows.reduce((a, r) => a + r[k], 0) / rows.length : NaN);
      return [BUL(t), rows.length, f(avg('rawMean')), f(avg('general')), rows.length ? `${f(rows.reduce((a, r) => a + r.bottle.price, 0) / rows.length)} €` : '—'];
    }).filter(r => r[1] > 0);
    if (groups.length > 1) out.push({ type: 'table', title: '🍾 Champagne contre le reste', subtitle: 'À l’aveugle, le champagne vaut-il vraiment son prix ?',
      head: ['Famille', 'Bouteilles', 'Moyenne brute', 'Général', 'Prix moyen'], rows: groups });
    return out;
  }

  /* ---------- Mode « Tout à découvert » (v2.7) : défis, pari du propriétaire, pitch ---------- */
  function openSlides() {
    const means = Sc.rawMeans(s);
    const vals = Object.values(means);
    const median = Sc.medianOf(vals);
    // 🔮 Pari du propriétaire : écart entre la moyenne prévue et la moyenne obtenue
    const paris = B.filter(r => r.bottle.prediction != null && !Number.isNaN(r.rawMean)).map(r => ({
      name: r.owner, num: r.num, gap: Math.abs(r.bottle.prediction - r.rawMean), over: r.bottle.prediction - r.rawMean,
      prediction: r.bottle.prediction, mean: r.rawMean,
    }));
    const pitchCounts = {};
    Object.values(s.pitchVotes || {}).forEach(n => { pitchCounts[n] = (pitchCounts[n] || 0) + 1; });
    const pitchRows = Object.entries(pitchCounts).map(([n, votes]) => ({ num: Number(n), votes, name: s.members[s.bottles[n]?.ownerKey]?.name ?? '?' }));
    const voted = M.filter(x => s.votes.some(v => v.voterKey === x.key));
    const diplomates = voted.filter(x => x.mots === 0);
    const defis = s.votes.filter(v => v.defi).map(v => ({ v, out: Sc.defiOutcome(s, v, means) }));
    const nameOf = k => s.members[k]?.name ?? '?';
    const ownerOfNum = n => nameOf(s.bottles[n]?.ownerKey);

    const out = [
      { type: 'intro', title: 'Les résultats', nBottles: B.length, nVoters: Object.keys(s.members).length, nVotes: s.votes.length },
      {
        type: 'awards', title: 'Les trophées des bouteilles',
        awards: [
          award('⚡', 'Vin le plus clivant', R.topBy(B, 'std'), bottleLabel, x => `écart-type ${f(x.std)}`),
          award('🤝', 'Vin qui met tout le monde corda', R.topBy(B, 'std', false), bottleLabel, x => `écart-type ${f(x.std)}`),
          award('🏷️', 'Plus belle étiquette', res.labels.length ? R.topBy(res.labels, 'votes') : [], bottleLabel, x => `${x.votes} vote(s)`),
          award('💰', 'Meilleur rapport qualité/prix', R.topBy(B, 'qp'), bottleLabel, x => `${f(x.qp, 2)} pt par €`),
        ],
      },
      {
        type: 'awards', title: 'Les trophées du jeu',
        awards: [
          award('🎤', 'Le tribun (meilleur pitch)', pitchRows.length ? R.topBy(pitchRows, 'votes') : [], x => x.name, x => `${x.votes} voix`),
          award('🔮', 'Le lucide', paris.length ? R.topBy(paris, 'gap', false) : [], x => x.name, x => `pari ${f(x.prediction, 1)} · obtenu ${f(x.mean, 1)}`),
          award('🎈', 'Le mytho', R.topBy(paris.filter(x => x.over > 0), 'over'), x => x.name, x => `+${f(x.over, 1)} pt de trop dans son pari`),
          award('⚔️', 'Le duelliste', R.topBy(M, 'defiWon').filter(x => x.defiWon > 0), x => x.name, x => `${x.defiWon} défi(s) gagné(s)`),
          award('💣', 'Le kamikaze', R.topBy(M, 'defiLost').filter(x => x.defiLost > 0), x => x.name, x => `${x.defiLost} défi(s) perdu(s)`),
          award('🕊️', 'Le diplomate', diplomates.length < voted.length ? diplomates : [], x => x.name, () => 'aucune note extrême de la soirée'),
        ],
      },
      {
        type: 'awards', title: 'Les palais',
        awards: [
          award('😇', 'Le brave', R.topBy(voters, 'deviation'), x => x.name, x => `${signed(x.deviation)} pt en moyenne`),
          award('😈', "L'enculé", R.topBy(voters, 'deviation', false), x => x.name, x => `${signed(x.deviation)} pt en moyenne`),
        ],
      },
    ];
    if (defis.length) {
      const RES = { gagne: '⚔️ Gagné', perdu: '💣 Perdu', nul: '— Annulé' };
      out.push({
        type: 'table', title: '⚔️ Les défis', subtitle: `Médiane de la soirée : ${f(median, 2)} / ${C.NOTE_MAX} (moyennes sans bonus)`,
        head: ['Défieur', 'Bouteille défiée', 'Sa moyenne', 'Résultat', 'Effet'],
        rows: defis.sort((a, b) => a.v.bottleNum - b.v.bottleNum || nameOf(a.v.voterKey).localeCompare(nameOf(b.v.voterKey))).map(({ v, out: o }) => [
          nameOf(v.voterKey), `N°${v.bottleNum} · ${ownerOfNum(v.bottleNum)}`, f(means[v.bottleNum], 2), RES[o],
          o === 'gagne' ? `−${C.DEFI_SUCCESS_MALUS} pt pour la n°${v.bottleNum}` : o === 'perdu' ? `−${C.DEFI_FAIL_MALUS} pt pour sa bouteille` : 'rien',
        ]),
      });
    }
    out.push(
      ranking('olympic', '3️⃣ Classement olympique', 'Sans la note la plus haute ni la plus basse : une note de vengeance ne pèse rien'),
      ranking('normalized', '2️⃣ Classement normalisé', 'Les juges trop gentils ou trop sévères pèsent moins'),
      ranking('rawMean', '1️⃣ Classement brut', 'Moyenne des notes, sans aucun bonus ni malus'),
      { ...ranking('general', '🏆 Classement général', 'Notes + préférence couleur + bonus, malus et défis'), podium: true },
      {
        type: 'table', title: '🧮 Le détail des bonus',
        head: ['N°', 'Apportée par', 'Vin', 'Prix', 'Bonus prix', 'Achat', 'Distance', 'Défis reçus', 'Pari 🔮', 'Défis ratés', 'Total bonus'],
        rows: [...B].sort((a, b) => a.num - b.num).map(r => {
          const d = r.breakdown;
          return [r.num, r.owner, `${r.bottle.color}${r.bottle.origin ? ' · ' + r.bottle.origin : ''}`, `${f(r.bottle.price)} €`,
            signed(d.prix), signed(d.achat), signed(d.distance), signed(d.defiRecu), signed(d.pariBouclier), signed(d.defiRate), signed(d.total)];
        }),
      },
    );
    return out;
  }
}

/* Classement général d'une bouteille (pour le téléphone de son propriétaire) */
function resultOf(slides, bottleNum) {
  const g = slides.find(sl => sl.type === 'ranking' && sl.key === 'general');
  const row = g?.rows.find(r => r.num === bottleNum);
  return row ? { rank: row.rank, of: g.rows.length, score: row.score } : null;
}

module.exports = { buildSlides, resultOf };
