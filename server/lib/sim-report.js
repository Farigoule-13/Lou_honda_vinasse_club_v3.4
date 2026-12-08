/* =========================================================
 * SIM-REPORT — Transforme les statistiques de sim-stats.js en
 * une page HTML autonome (un seul fichier, aucune connexion
 * internet), aux couleurs du club, avec deux onglets :
 *   🏆 Résultats                 — façon remise des prix
 *   📊 Statistiques & paramètres — tous les chiffres, règles,
 *                                  hypothèses et définitions
 * ========================================================= */
const fs = require('fs');
const path = require('path');

const BLUE = '#2c5f9e', RED = '#c8102e';           // paire validée (daltonisme + contraste)
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fr = (x, d = 1) => (x == null || Number.isNaN(x) ? '—' : Number(x).toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d }));
const pc = (x, d = 0) => `${fr(x, d)} %`;
const sign = (x, d = 2) => (x > 0 ? '+' : '') + fr(x, d);

function logoData() {
  try {
    const f = path.resolve(__dirname, '..', '..', 'public', 'img', 'icon-192.png');
    return `data:image/png;base64,${fs.readFileSync(f).toString('base64')}`;
  } catch { return ''; }
}

/* ---------- Graphiques : barres horizontales en HTML (texte net à toute taille) ----------
 * items: [{label, values:[v1, v2?]}] — 1 ou 2 séries sur une seule échelle.
 * Survol : infobulle (attribut title) ; les tableaux de l'onglet Statistiques
 * donnent les mêmes chiffres en version texte. */
function hbars(items, { max, fmt = v => pc(v), series = null, highlight = -1 } = {}) {
  const top = max ?? Math.max(1e-9, ...items.flatMap(i => i.values));
  const colors = [BLUE, RED];
  const legend = series ? `<div class="legend">${series.map((x, k) =>
    `<span><i style="background:${colors[k]}"></i>${esc(x)}</span>`).join('')}</div>` : '';
  const rows = items.map((it, i) => {
    const dim = highlight >= 0 && i !== highlight;
    const bars = it.values.map((v, k) => {
      const w = Math.max(0, Math.min(100, (v / top) * 100));
      return `<div class="bar" title="${esc(`${it.label} — ${series ? series[k] + ' : ' : ''}${fmt(v)}`)}">
        <span class="fill" style="width:calc(${w.toFixed(2)}% - 4.5em * ${(w / 100).toFixed(3)});background:${colors[k]}${dim ? ';opacity:.5' : ''}"></span><b>${esc(fmt(v))}</b></div>`;
    }).join('');
    return `<div class="row${i === highlight ? ' hl' : ''}"><div class="lab">${esc(it.label)}</div><div class="bars${it.values.length > 1 ? ' two' : ''}">${bars}</div></div>`;
  }).join('');
  return `${legend}<div class="hb" role="img">${rows}</div>`;
}

function table(head, rows, { cls = '' } = {}) {
  return `<div class="tw"><table class="${cls}"><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead>
    <tbody>${rows.map(r => `<tr>${r.map((c, i) => `<td${i ? ' class="n"' : ''}>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

/* ---------- Verdicts « à la marseillaise » ---------- */
function verdicts(st, C) {
  const v = [];
  const best = st.rankingStats[0], gen = st.rankingStats.find(r => r.key === 'general');
  const notesShare = st.components.find(c => c.label.startsWith('Notes')).share;
  const cheap = st.price[0], dear = st.price[st.price.length - 1];
  v.push(`Le classement <b>${esc(best.label)}</b> est celui qui trouve le plus souvent le vrai meilleur vin (${pc(best.hit)} des soirées). Le <b>Général</b>, lui, ne le trouve que ${pc(gen.hit)} du temps : les bonus et les charclages mettent le bazar — c’est le jeu, peuchère.`);
  v.push(`Dans le classement général, les notes ne pèsent que <b>${pc(notesShare)}</b> des écarts entre bouteilles. Le reste vient surtout de : ${esc(st.components.filter(c => !c.label.startsWith('Notes')).slice(0, 2).map(c => c.label.toLowerCase()).join(' et '))}.`);
  if (cheap.ratio > 1.3 && dear.ratio < 0.7)
    v.push(`Les petits prix sont avantagés : une bouteille <b>${esc(cheap.label)}</b> gagne <b>${fr(cheap.ratio / dear.ratio, 0)} fois</b> plus souvent qu’une bouteille <b>${esc(dear.label)}</b>, à qualité égale. Le bonus prix fait son travail… peut-être un peu trop.`);
  const ch = st.components.find(c => c.label.startsWith('Charcl'));
  v.push(`Le charclage réussit ${pc(st.charcl.successRate)} du temps et coûte en moyenne <b>${fr(-st.charcl.malusPerBottle, 1)} pt</b> par bouteille (réussis et ratés confondus). Il explique ${pc(ch.share)} des écarts, ${(() => { const pr = st.components.find(c => c.label.startsWith('Bonus / malus prix')).share; return Math.abs(ch.share - pr) < 0.25 * Math.max(ch.share, pr) ? 'autant que le prix de la bouteille' : ch.share > pr ? 'plus que le prix de la bouteille' : 'moins que le prix de la bouteille'; })()} : ${ch.share > 12 ? 'avoir du flair compte vraiment' : 'ça pimente sans tout décider'}.`);
  const sansPrix = st.variants.find(x => x.key === 'sansPrix'), x2 = st.variants.find(x => x.key === 'bonusX2');
  if (sansPrix && x2) v.push(`Et si… sans bonus prix, le meilleur vin gagnerait ${pc(sansPrix.hit)} du temps ; avec des bonus doublés, seulement ${pc(x2.hit)}.`);
  if (C.NOTE_MAX === 20)
    v.push(`À noter : depuis le passage des notes sur 20, les bonus/malus n’ont pas été doublés (choix voulu). Ils pèsent donc deux fois moins qu’en v1. L’onglet « Statistiques » montre l’effet s’ils l’étaient.`);
  return v;
}

/* ---------- Page ---------- */
function renderReport(st, C, { version = '?' } = {}) {
  const M = st.meta, P = M.profile;
  const date = new Date(M.date).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' });
  const best = st.rankingStats[0];
  const topComp = st.components[0], secondComp = st.components[1];
  const cheap = st.price[0];
  const rankOrder = st.rankingStats.map(r => r.key);

  /* --- Onglet 1 : Résultats --- */
  const podium = st.rankingStats.slice(0, 3).map((r, i) => `<div class="step s${i + 1}">
      <div class="medal">${['🥇', '🥈', '🥉'][i]}</div><div class="pn">${esc(r.label)}</div>
      <div class="ps">${pc(r.hit)}</div><div class="block">${i + 1}</div></div>`);
  const results = `
  <section class="hero card">
    <div class="kpis">
      <div class="kpi"><b>${fr(M.runs, 0)}</b><span>soirées simulées</span></div>
      <div class="kpi"><b>${fr(M.bottles, 0)}</b><span>bouteilles goûtées</span></div>
      <div class="kpi"><b>${fr(M.votes, 0)}</b><span>votes</span></div>
      <div class="kpi"><b>${fr(M.seconds, 1)} s</b><span>de calcul</span></div>
    </div>
    <p class="hint center">Des soirées imaginaires de ${M.minMembers} à ${M.maxMembers} charcleurs, jouées avec les vraies règles du club.
    Chaque vin a une « vraie qualité » cachée : on regarde si les classements la retrouvent.</p>
  </section>

  <section class="card award">
    <h2>🏆 Le classement le plus juste</h2>
    <p class="hint">Part des soirées où le classement met le vrai meilleur vin à la 1<sup>re</sup> place.</p>
    <div class="podium">${podium[1]}${podium[0]}${podium[2]}</div>
    ${hbars(st.rankingStats.map(r => ({ label: r.label, values: [r.hit] })), { max: 100, highlight: 0 })}
  </section>

  <div class="grid">
    <section class="card award">
      <h2>💸 Le roi du petit prix</h2>
      <p class="big">${esc(cheap.label)}</p>
      <p>Ces bouteilles sont ${pc(cheap.share)} du lot mais remportent <b>${pc(cheap.winShare)}</b> des victoires.</p>
      ${hbars(st.price.map(g => ({ label: g.label, values: [g.share, g.winShare] })), { max: Math.max(...st.price.flatMap(g => [g.share, g.winShare])), series: ['Part des bouteilles', 'Part des victoires'] })}
    </section>
    <section class="card award">
      <h2>⚖️ Ce qui fait gagner</h2>
      <p class="big">${esc(topComp.label)}</p>
      <p>Part des écarts du classement général expliquée par chaque ingrédient. Juste derrière : <b>${esc(secondComp.label.toLowerCase())}</b>.</p>
      ${hbars(st.components.map(c => ({ label: c.label, values: [c.share] })), { max: 100, highlight: 0 })}
    </section>
    <section class="card award">
      <h2>🎯 Le charclage</h2>
      <div class="kpis small">
        <div class="kpi"><b>${pc(st.charcl.successRate)}</b><span>de réussite</span></div>
        <div class="kpi"><b>${fr(st.charcl.triesPerSoiree, 0)}</b><span>tentatives / soirée</span></div>
        <div class="kpi"><b>${sign(st.charcl.malusPerBottle, 1)}</b><span>pt / bouteille</span></div>
      </div>
      <p>🛡️ ${fr(st.charcl.shieldsPerSoiree, 1)} boucliers par soirée, dont <b>${pc(st.charcl.shieldUseful)}</b> ont vraiment servi (${fr(st.charcl.pointsSavedPerSoiree, 1)} pt sauvés par soirée).</p>
    </section>
    <section class="card award">
      <h2>🔀 Les bonus changent-ils le vainqueur ?</h2>
      <p class="big">${pc(st.bonusChangesWinner)} des soirées</p>
      <p>Le vainqueur du classement général n’est pas celui du classement brut. En moyenne une bouteille bouge de <b>${fr(st.meanShift, 1)} place(s)</b> (jusqu’à ${fr(st.maxShift, 0)}).</p>
    </section>
    <section class="card award">
      <h2>🛒 Caviste ou supermarché ?</h2>
      ${hbars(st.shop.map(g => ({ label: g.label, values: [g.share, g.winShare] })), { max: 100, series: ['Part des bouteilles', 'Part des victoires'] })}
      <p class="hint">Le malus caviste (−${fr(C.CAVISTE_MALUS, 2)} pt) se sent à peine face au reste.</p>
    </section>
    <section class="card award">
      <h2>🌍 Ça vient de loin ?</h2>
      ${hbars(st.dist.map(g => ({ label: g.label, values: [g.share, g.winShare] })), { max: Math.max(...st.dist.flatMap(g => [g.share, g.winShare])), series: ['Part des bouteilles', 'Part des victoires'] })}
          <p class="hint">Bonus distance : Provence/inconnu < 0,2 pt · France & voisins 0,2–0,6 · Europe lointaine 0,6–1 · bout du monde > 1 pt.</p>
    </section>
  </div>

  <section class="card verdict">
    <h2>📜 Le verdict du Club</h2>
    <ul>${verdicts(st, C).map(x => `<li>${x}</li>`).join('')}</ul>
  </section>`;

  /* --- Onglet 2 : Statistiques & paramètres --- */
  const g = (list, title) => `<h3>${title}</h3>` + table(
    ['Groupe', 'Bouteilles', 'Part du lot', 'Part des victoires', 'Ratio victoires/part', 'Rang moyen (0 = 1er, 1 = dernier)', 'Qualité cachée moy.'],
    list.map(x => [esc(x.label), fr(x.count, 0), pc(x.share, 1), pc(x.winShare, 1), fr(x.ratio, 2), fr(x.pctGen, 2), fr(x.quality, 2)]));

  const rulesRows = [
    ['Notes', `de ${C.NOTE_MIN} à ${C.NOTE_MAX}, pas de ${C.NOTE_STEP}`],
    ['Prix pivot', `${C.PRICE_PIVOT} €`],
    ['Bonus prix (< pivot)', C.PRICE_BONUS_TIERS.map(t => `${t.from}→${t.to} € : +${t.ptsFrom}→+${t.ptsTo}`).join(' · ')],
    ['Malus prix (> pivot)', C.PRICE_MALUS_TIERS.map(t => `${t.from}→${t.to} € : −${t.ptsFrom}→−${t.ptsTo}`).join(' · ')],
    ['Plafond prix', `± ${C.PRICE_CAP} pt`],
    ['Malus caviste', `−${C.CAVISTE_MALUS} pt`],
    ['Bonus distance', `${C.DISTANCE_BONUS_AT_REF} pt à Moscou, plafonné à ${C.DISTANCE_BONUS_CAP} pt`],
    ['Préférence couleur', `+${C.COLOR_PREF_BONUS} sur chaque note donnée à l’autre couleur`],
    ['Bonus degré', `+${C.DEGREE_MAJORITY_BONUS} pt si la majorité trouve à ±${C.DEGREE_TOLERANCE}°`],
    ['Charclage réussi', `−${C.CHARCLAGE_SUCCESS_MALUS} pt pour la bouteille du charclé`],
    ['Charclage raté', `−${C.CHARCLAGE_FAIL_MALUS} pt pour la bouteille du charcleur`],
    ['Bouclier', `${C.SHIELD_MAX_PER_MEMBER} max par joueur, annule ${C.SHIELD_VALUE} pt de malus chacun`],
    ['Vote du propriétaire', C.EXCLUDE_OWNER_VOTE ? 'ne compte pas' : 'compte'],
    ['Bonus appliqués à', Object.entries(C.APPLY_BONUS).filter(([, x]) => x).map(([k]) => k).join(', ')],
  ];
  const profRows = [
    ['favRedProb', 'Probabilité qu’un joueur préfère le rouge', P.favRedProb],
    ['biasSd', 'Écart-type du « caractère » d’un juge (gentil/sévère), en points sur 10', P.biasSd],
    ['priceErrMin – Max', 'Erreur sur le prix deviné (€)', `${P.priceErrMin} – ${P.priceErrMax}`],
    ['degErrMin – Max', 'Erreur sur le degré deviné (°)', `${P.degErrMin} – ${P.degErrMax}`],
    ['charclRateMax', 'Envie de charcler (probabilité max par bouteille)', P.charclRateMax],
    ['flairMin – Max', 'Flair : chance de charcler la bonne personne', `${P.flairMin} – ${P.flairMax}`],
    ['redWineProb', 'Probabilité qu’une bouteille soit du rouge', P.redWineProb],
    ['priceMin – Max', 'Prix des bouteilles (€, tirage uniforme)', `${P.priceMin} – ${P.priceMax}`],
    ['degreeMin – Max', 'Degré des bouteilles', `${P.degreeMin} – ${P.degreeMax}`],
    ['cavisteProb', 'Probabilité d’un achat chez le caviste', P.cavisteProb],
    ['qualityMin – Max', 'Vraie qualité cachée (sur 10, ×2 pour les notes sur 20)', `${P.qualityMin} – ${P.qualityMax}`],
    ['noteNoiseSd', 'Hasard de chaque note (écart-type, sur 10)', P.noteNoiseSd],
    ['otherColorBoost', 'Coup de pouce donné à la couleur non préférée', P.otherColorBoost],
    ['shieldProb', 'Probabilité de poser un bouclier sur sa bouteille', P.shieldProb],
  ];
  const defs = [
    ['Vraie qualité', 'Note cachée tirée au hasard pour chaque vin. Les dégustateurs la perçoivent avec leur caractère (bias) et du hasard (bruit). C’est la « vérité » à laquelle on compare les classements.'],
    ['% trouve le meilleur', 'Part des soirées où le n°1 du classement (seul, sans ex-æquo) est bien le vin de meilleure qualité cachée.'],
    ['Dans le top 3', 'Part des soirées où le meilleur vin finit dans les 3 premiers.'],
    ['ρ de Spearman', 'Corrélation entre l’ordre du classement et l’ordre de la vraie qualité. 1 = ordre parfait, 0 = au hasard.'],
    ['Écart 1er–2e', 'Différence moyenne de score entre le premier et le deuxième (plus c’est grand, plus la victoire est nette).'],
    ['Part de variance', 'Variance de chaque ingrédient du score général, rapportée à la somme des variances. Indique ce qui crée les écarts entre bouteilles (les covariances sont ignorées).'],
    ['Ratio victoires/part', 'Part des victoires ÷ part du lot. 1 = neutre, > 1 = avantagé, < 1 = désavantagé.'],
    ['Rang moyen', 'Position dans le classement général ramenée entre 0 (1er) et 1 (dernier).'],
    ['Bouclier utile', 'Bouclier qui a réellement annulé du malus (la bouteille a été charclée avec succès).'],
    ['Variantes « et si »', 'Recalculées à partir du détail des points, sans toucher aux vraies règles du jeu.'],
  ];

  const stats = `
  <section class="card"><h2>🏁 Les classements face à la vraie qualité</h2>
    ${table(['Classement', 'Définition', '% trouve le meilleur', 'Dans le top 3', 'ρ Spearman', 'Ex-æquo en tête', 'Écart 1er–2e', 'Score moyen du 1er'],
      st.rankingStats.map(r => [`<b>${esc(r.label)}</b>`, esc(r.desc), pc(r.hit, 1), pc(r.top3, 1), fr(r.rho, 3), pc(r.tie, 1), fr(r.gap, 2), fr(r.topScore, 2)]), { cls: 'first-text2' })}
  </section>
  <section class="card"><h2>🤔 Et si on changeait les règles ?</h2>
    ${table(['Variante', '% trouve le meilleur', 'ρ Spearman', 'Vainqueur différent des règles actuelles'],
      st.variants.map(x => [esc(x.label), pc(x.hit, 1), fr(x.rho, 3), x.key === 'general' ? '—' : pc(x.changed, 1)]))}
  </section>
  <section class="card"><h2>⚖️ Ingrédients du score général</h2>
    ${table(['Ingrédient', 'Moyenne par bouteille (pt)', 'Variance', 'Part de variance'],
      st.components.map(c => [esc(c.label), sign(c.mean), fr(c.variance, 3), pc(c.share, 1)]))}
    <p class="hint">Bonus prix moyen : ${sign(st.priceBonusMean)} pt · bouteilles avec bonus prix positif : ${pc(st.priceBonusPositive, 1)} · bonus degré obtenu : ${pc(st.degreeBonusRate, 1)} des bouteilles.<br>
    Corrélation prix ↔ note brute : ${fr(st.priceCorrRaw, 3)} · prix ↔ score général : ${fr(st.priceCorrGeneral, 3)}.</p>
  </section>
  <section class="card"><h2>🍷 Groupes de bouteilles</h2>
    ${g(st.price, 'Par prix')}${g(st.shop, 'Par lieu d’achat')}${g(st.dist, 'Par bonus distance (< 0,2 · 0,2–0,6 · 0,6–1 · > 1 pt)')}${g(st.color, 'Par couleur')}
  </section>
  <section class="card"><h2>🎯 Charclage & boucliers</h2>
    ${table(['Mesure', 'Valeur'], [
      ['Tentatives par soirée', fr(st.charcl.triesPerSoiree, 1)],
      ['Taux de réussite', pc(st.charcl.successRate, 1)],
      ['Effet moyen sur une bouteille (reçu + raté + boucliers)', `${sign(st.charcl.malusPerBottle)} pt`],
      ['Boucliers posés par soirée', fr(st.charcl.shieldsPerSoiree, 2)],
      ['Boucliers réellement utiles', pc(st.charcl.shieldUseful, 1)],
      ['Points sauvés par les boucliers, par soirée', fr(st.charcl.pointsSavedPerSoiree, 2)],
      ['Seuil de rentabilité d’un charclage', `${st.charcl.breakEven} % (malus réussi = malus raté)`],
    ])}
  </section>
  <section class="card"><h2>👥 Nombre de joueurs & notes</h2>
    ${table(['Taille', 'Soirées', '% trouve le meilleur (général)', 'ρ Spearman (général)'],
      st.bySize.map(x => [esc(x.label), fr(x.count, 0), pc(x.hit, 1), fr(x.rho, 3)]))}
    <p class="hint">Note moyenne donnée : ${fr(st.notes.mean, 2)} / ${C.NOTE_MAX} · écart-type moyen dans une soirée : ${fr(st.notes.sd, 2)} ·
    écart moyen entre le juge le plus gentil et le plus sévère : ${fr(st.notes.devRange, 2)} pt.<br>
    Le classement normalisé change le vainqueur du brut dans ${pc(st.normalizedChangesWinner, 1)} des soirées.</p>
  </section>
  <div class="grid">
    <section class="card"><h2>📏 Règles du jeu utilisées</h2>${table(['Règle', 'Valeur'], rulesRows.map(([a, b]) => [esc(a), esc(b)]), { cls: 'text' })}
      <p class="hint">Fichier : <code>js/config.js</code></p></section>
    <section class="card"><h2>🎲 Hypothèses de la simulation</h2>${table(['Paramètre', 'Signification', 'Valeur'], profRows.map(r => [`<code>${esc(r[0])}</code>`, esc(r[1]), esc(r[2])]), { cls: 'text' })}
      <p class="hint">Fichier : <code>js/dev/simulator.js</code> (objet <code>PROFILE</code>)</p></section>
  </div>
  <section class="card"><h2>ℹ️ Calcul & définitions</h2>
    ${table(['Élément', 'Valeur'], [
      ['Soirées', fr(M.runs, 0)], ['Joueurs par soirée', `${M.minMembers} à ${M.maxMembers} (répartis régulièrement)`],
      ['Bouteilles', fr(M.bottles, 0)], ['Votes', fr(M.votes, 0)], ['Graine aléatoire', M.seed],
      ['Durée du calcul', `${fr(M.seconds, 2)} s`], ['Date', esc(date)], ['Version du jeu', `v${esc(version)}`],
    ])}
    <dl>${defs.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl>
    <details><summary>Données brutes (JSON) — pour aller plus loin dans un tableur</summary><pre>${esc(JSON.stringify(st, (k, x) => (typeof x === 'number' ? Math.round(x * 1000) / 1000 : x), 1))}</pre></details>
    <p class="hint">Rejouer la même série : <code>node tools/simulations.js --n ${M.runs} --seed ${M.seed} --min ${M.minMembers} --max ${M.maxMembers}</code></p>
  </section>`;

  return `<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Lou Honda Vinasse Club — ${fr(M.runs, 0)} soirées simulées</title>
<style>
:root{--navy:#13294b;--navy2:#0b1f3a;--red:#c8102e;--sun:#f4c430;--gold:#e3b341;--bg:#fbf6ec;--card:#fffdf8;--text:#1d2433;--muted:#5d6680;--line:#e6dccb;
--serif:Georgia,'Times New Roman',serif;--sans:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif}
*{box-sizing:border-box}body{margin:0;font-family:var(--sans);color:var(--text);line-height:1.45;
background:repeating-linear-gradient(90deg,rgba(63,169,220,.06) 0 46px,transparent 46px 92px),var(--bg)}
header{background:linear-gradient(135deg,var(--navy),var(--navy2));color:#fff;padding:1rem 1.2rem 0;border-bottom:6px solid transparent;
border-image:repeating-linear-gradient(90deg,var(--red) 0 18px,var(--sun) 18px 36px) 6}
.brand{display:flex;align-items:center;gap:.9rem;max-width:1100px;margin:0 auto}
.brand img{width:64px;height:64px;border-radius:50%;border:3px solid var(--gold);background:#fbf4ea}
.brand h1{font-family:var(--serif);font-style:italic;font-weight:normal;margin:0;font-size:1.6rem;color:var(--gold)}
.brand p{margin:.1rem 0 0;opacity:.85}
nav{display:flex;gap:.4rem;max-width:1100px;margin:1rem auto 0}
nav button{font:inherit;font-weight:600;border:0;border-radius:12px 12px 0 0;padding:.65rem 1.1rem;cursor:pointer;background:rgba(255,255,255,.12);color:#fff}
nav button[aria-selected=true]{background:var(--bg);color:var(--navy)}
main{max-width:1100px;margin:0 auto;padding:1.2rem}
.tab[hidden]{display:none}
.card{background:var(--card);border-radius:14px;padding:1.1rem 1.3rem;margin-bottom:1rem;box-shadow:0 1px 2px rgba(60,20,30,.06),0 4px 16px rgba(60,20,30,.06)}
.card h2{font-family:var(--serif);font-weight:normal;color:var(--navy);margin:0 0 .5rem;font-size:1.35rem}
.card h3{margin:1rem 0 .4rem;font-size:1rem;color:var(--navy2)}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,480px),1fr));gap:1rem}.grid .card{margin:0}.grid{margin-bottom:1rem}
.hint{color:var(--muted);font-size:.9rem}.center{text-align:center}
.big{font-family:var(--serif);font-size:1.7rem;color:var(--navy);margin:.2rem 0}
.award{border-top:5px solid var(--gold)}
.kpis{display:flex;flex-wrap:wrap;gap:.8rem;justify-content:center}
.kpi{flex:1 1 140px;text-align:center;background:#f6efe1;border-radius:12px;padding:.7rem}
.kpi b{display:block;font-family:var(--serif);font-size:2rem;color:var(--navy);font-weight:normal}
.kpi span{color:var(--muted);font-size:.85rem}.kpis.small .kpi b{font-size:1.5rem}
.podium{display:flex;justify-content:center;align-items:flex-end;gap:.6rem;margin:1rem 0 1.2rem}
.step{text-align:center;width:150px}.medal{font-size:2rem}.pn{font-weight:700;color:var(--navy)}.ps{color:var(--muted);margin-bottom:.3rem}
.block{background:linear-gradient(var(--navy),var(--navy2));color:var(--gold);font-family:var(--serif);font-size:1.8rem;border-radius:10px 10px 0 0}
.s1 .block{height:110px;padding-top:.6rem}.s2 .block{height:80px;padding-top:.5rem}.s3 .block{height:55px;padding-top:.3rem}
.hb{margin:.4rem 0}.hb .row{display:grid;grid-template-columns:minmax(7rem,34%) 1fr;gap:.7rem;align-items:center;padding:.3rem 0}
.hb .lab{text-align:right;font-size:.9rem}.hb .row.hl .lab{font-weight:700}
.hb .bars{border-left:1px solid #d9cfbd;display:grid;gap:2px;padding:1px 0}
.hb .bar{display:flex;align-items:center;gap:.4rem;height:20px}.hb .bars.two .bar{height:14px}
.hb .fill{display:block;height:100%;border-radius:0 4px 4px 0;min-width:0}
.hb .bar b{font-weight:400;font-size:.8rem;color:var(--muted);font-variant-numeric:tabular-nums;white-space:nowrap}
.legend{display:flex;gap:1rem;font-size:.85rem;color:var(--muted);margin:.3rem 0}.legend i{display:inline-block;width:12px;height:12px;border-radius:3px;margin-right:.35rem;vertical-align:-1px}
.verdict{border-left:6px solid var(--red)}.verdict li{margin:.4rem 0}
.tw{overflow-x:auto}table{border-collapse:collapse;width:100%;font-size:.92rem;margin:.3rem 0}
th,td{padding:.45rem .6rem;border-bottom:1px solid var(--line);text-align:left;vertical-align:top}
th{background:#f3ead8;color:var(--navy2);font-weight:600;font-size:.85rem}
td.n{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
table.first-text2 td:nth-child(2),table.text td{text-align:left;white-space:normal}
dl{display:grid;grid-template-columns:max-content 1fr;gap:.35rem 1rem;font-size:.92rem}dt{font-weight:700;color:var(--navy)}dd{margin:0}
code{background:#f3ead8;padding:.05rem .3rem;border-radius:4px;font-size:.88em}
details{margin:.8rem 0}summary{cursor:pointer;color:var(--navy);font-weight:600}pre{max-height:420px;overflow:auto;background:#f6efe1;padding:.8rem;border-radius:8px;font-size:.78rem}
footer{text-align:center;color:var(--muted);font-size:.85rem;padding:1rem 0 2rem}
@media print{nav{display:none}.tab[hidden]{display:block}}
</style></head><body>
<header><div class="brand">${logoData() ? `<img src="${logoData()}" alt="">` : ''}
  <div><h1>Lou Honda Vinasse Club — Les Olympiades simulées</h1>
  <p>${fr(M.runs, 0)} soirées imaginaires · ${esc(date)} · v${esc(version)}</p></div></div>
  <nav role="tablist">
    <button role="tab" aria-selected="true" data-tab="res">🏆 Résultats</button>
    <button role="tab" aria-selected="false" data-tab="stats">📊 Statistiques &amp; paramètres</button>
  </nav></header>
<main>
  <div class="tab" id="tab-res">${results}</div>
  <div class="tab" id="tab-stats" hidden>${stats}</div>
</main>
<footer>Généré par <code>tools/simulations.js</code> — classements testés dans l’ordre : ${rankOrder.join(' · ')}. Le meilleur ici : ${esc(best.label)}.</footer>
<script>
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>{
  document.querySelectorAll('nav button').forEach(x=>x.setAttribute('aria-selected',x===b));
  document.querySelectorAll('.tab').forEach(t=>t.hidden=t.id!=='tab-'+b.dataset.tab);
  scrollTo(0,0);
});
</script>
</body></html>`;
}

module.exports = { renderReport };
