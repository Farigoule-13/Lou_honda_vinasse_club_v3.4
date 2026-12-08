/* =========================================================
 * PHONE OPEN — Écrans du mode « Tout à découvert » (v2.7) :
 * on sait qui a apporté quoi, l'étiquette est visible.
 *  - le propriétaire présente sa bouteille (🎤) au lieu de la noter ;
 *  - les autres notent, expliquent une note extrême en un mot,
 *    et peuvent ⚔️ défier la bouteille ;
 *  - une fois que tout le monde est passé : moyenne, 🔮 pari du
 *    propriétaire, défis annoncés, mots du groupe et fiche « pour apprendre ».
 * Gabarits HTML seulement (aucune logique réseau).
 * ========================================================= */
window.Phone = window.Phone || {};

Phone.Open = (() => {
  const { esc, fmt, fmtNote } = LHVC.Client;
  const V = () => Phone.Views;
  const COLOR = { rouge: '🍷 Rouge', blanc: '🥂 Blanc', rose: '🌸 Rosé' };
  const BUL = { champagne: '🍾 Champagne', cremant: '🥂 Crémant', autre: '🫧 Bulles' };
  const SHOP = { caviste: '🍇 Caviste', supermarche: '🛒 Supermarché' };
  const isExtreme = (n, meta) => n <= meta.extremeLow || n >= meta.extremeHigh;

  /* ---------- La bouteille ---------- */
  function head(c, { big = true } = {}) {
    if (!c) return '';
    const bits = [c.bulles ? `${BUL[c.bulles]} ${(COLOR[c.color] || '').replace(/^\S+ /, '').toLowerCase()}` : COLOR[c.color] || esc(c.color), `${fmt(c.price)} €`, SHOP[c.shop] || '', c.degree ? `${fmt(c.degree, 1)} %` : '']
      .filter(Boolean).join(' · ');
    return `
      <div class="open-head ${big ? 'big' : ''}">
        <div class="open-num">n°${c.num}</div>
        <div class="open-who"><span class="label">Apportée par</span><strong>${esc(c.owner)}</strong></div>
      </div>
      <p class="open-bits">${bits}</p>
      ${c.origin || c.zone ? `<p class="open-origin">📍 ${esc([c.origin, c.zone].filter(Boolean).join(' · '))}</p>` : ''}
      ${c.pitch ? `<blockquote class="open-pitch">🎤 « ${esc(c.pitch)} »</blockquote>` : ''}
      ${c.hc ? `<p class="notice">${c.sansAlcool ? '🧃 <strong>Sans alcool, hors concours</strong>' : '🫧 <strong>Hors concours</strong>'} : on la note pour le plaisir, elle ne compte dans aucun classement.</p>` : ''}`;
  }

  /* ---------- 📚 Pour apprendre (fiches du SAVIM) ---------- */
  function fiche(f, open = false) {
    if (!f) return '';
    const parts = [];
    f.cepages.forEach(c => parts.push(`<div class="fiche-item"><h4>🍇 ${esc(c.nom)}</h4>
      <p><strong>Au nez, en bouche :</strong> ${esc(c.gout)}</p>${c.ou ? `<p class="hint">Où : ${esc(c.ou)}</p>` : ''}
      ${c.fun ? `<p class="fiche-fun">💡 ${esc(c.fun)}</p>` : ''}
      ${c.id ? `<p><a href="/club/#/cepage/${encodeURIComponent(c.id)}">📚 La fiche complète →</a></p>` : ''}</div>`));
    if (f.region) parts.push(`<div class="fiche-item"><h4>${esc(f.region.emoji || '🗺️')} ${esc(f.region.nom)}</h4>
      <p>${esc(f.region.resume)}</p>${f.region.faits.map(x => `<p class="fiche-fun">💡 ${esc(x)}</p>`).join('')}
      <p><a href="/club/#/${f.region.nom === 'Monde' ? 'monde' : `region/${encodeURIComponent(f.region.nom)}`}">📚 ${f.region.nom === 'Monde' ? 'Les vins du monde' : 'La fiche complète'} →</a></p></div>`);
    f.appellations.forEach(a => parts.push(`<div class="fiche-item"><h4>🏷️ ${esc(a.nom)}</h4>
      <p class="hint">${esc(a.cepages)}</p><p class="fiche-fun">💡 ${esc(a.fait)}</p></div>`));
    if (f.notion) parts.push(`<div class="fiche-item"><h4>${esc(f.notion.titre)}</h4><p>${esc(f.notion.txt)}</p></div>`);
    if (!parts.length) return '';
    const empty = !f.cepages.length && !f.region && !f.appellations.length;
    return `<details class="fiche" ${open ? 'open' : ''}>
      <summary>📚 <strong>Pour apprendre</strong>${empty ? ' <span class="hint">(le saviez-vous ?)</span>' : ''}</summary>${parts.join('')}</details>`;
  }

  /* ---------- Une fois tout le monde passé ---------- */
  function results(c) {
    if (!c?.sealed) return '';
    const pari = c.prediction == null ? '<p class="hint">🔮 Pas de pari pour cette bouteille.</p>'
      : `<p>🔮 ${esc(c.owner)} avait parié <strong>${fmtNote(c.prediction)}</strong>
          ${c.predictionOk ? '· <span class="pill ok">pari tenu 🛡️</span>' : '· <span class="pill">pari raté</span>'}</p>`;
    return `<div class="open-results">
      <div class="open-mean"><span>${c.mean == null ? '—' : fmt(c.mean, 1)}</span><small>/ 20 · moyenne de ${c.nVotes} note${c.nVotes > 1 ? 's' : ''}</small></div>
      ${c.nVotes > 1 ? `<p class="hint center">de ${fmtNote(c.min)} à ${fmtNote(c.max)}</p>` : ''}
      ${pari}
      ${c.defis.length ? `<p>⚔️ <strong>${esc(c.defis.join(', '))}</strong> ${c.defis.length > 1 ? 'ont' : 'a'} défié cette bouteille. Verdict à la révélation !</p>` : ''}
      ${c.mots.length ? `<p class="mots">🗯️ ${c.mots.map(m => `<span class="chip-mot">${esc(m)}</span>`).join(' ')}</p>` : ''}
    </div>`;
  }

  /* ---------- Écrans ---------- */
  const waiting = d => `
    <div class="card center">
      <div class="big-emoji">⏳</div>
      <h2>${{ accueil: 'Tranquille, la dégustation va commencer', pret: 'Zou, la partie est lancée !' }[d.phase] || 'Té, attends la prochaine bouteille'}</h2>
      <p class="hint">Garde cette page ouverte : la prochaine bouteille s'affichera ici toute seule.</p>
    </div>`;

  function owner(d) {
    const c = d.bottle, mine = d.myBottle || {};
    return `
      <div class="card vote-card">
        <div class="center"><div class="big-emoji">🎤</div><h2>C'est ta bouteille, à toi de la présenter !</h2></div>
        ${head(c)}
        ${c.sealed ? results(c) : `
          <p class="notice">Raconte-la aux copains : pourquoi elle, où tu l'as trouvée, une anecdote… Tu ne la notes pas.</p>
          ${mine.prediction != null ? `<p class="hint">🔮 Ton pari (secret jusqu'à la fin du vote) : <strong>${fmtNote(mine.prediction)} / 20</strong>.
            À 1 pt près, il te protège d'un défi.</p>` : ''}
          <p id="progress" class="hint center">${V().progress(d)}</p>`}
        ${fiche(c.fiche, c.sealed)}
      </div>`;
  }

  function vote(d, meta) {
    const c = d.bottle, n = meta.note, start = (n.min + n.max) / 2;
    const defi = c.hc ? '' : d.noSkill || d.me.defisLeft <= 0 ? `<p class="hint">${d.noSkill ? '⏰ Bouteille déjà annoncée : note sans défi.' : '⚔️ Plus de défi disponible ce soir.'}</p>` : `
      <label class="check"><input type="checkbox" name="defi" value="1">
        <span>⚔️ <strong>Je défie cette bouteille</strong> <small>(il t'en reste ${d.me.defisLeft})</small></span></label>
      <p class="hint skill-hint">Tu paries qu'elle finira <strong>sous la médiane</strong> de la soirée. Gagné : −${meta.defiSuccess} pt pour elle.
        Perdu : −${meta.defiFail} pt pour ta bouteille. Les défis sont annoncés quand tout le monde a voté.</p>`;
    return `
      <div class="card vote-card">
        ${head(c)}
        ${fiche(c.fiche)}
        <form id="f-vote" autocomplete="off" novalidate>
          <div class="note-box">
            <div class="note-value"><output id="note-out">${fmtNote(start)}</output><small> / ${n.max}</small></div>
            <div class="note-mood" id="note-mood">${V().mood(start, n.max)}</div>
            <div class="note-ctrl">
              <button type="button" class="btn-ghost" data-note="-1">−</button>
              <input name="note" type="range" min="${n.min}" max="${n.max}" step="${n.step}" value="${start}">
              <button type="button" class="btn-ghost" data-note="1">+</button>
            </div>
          </div>
          <label class="field">En un mot <span class="sub" id="mot-hint">(facultatif · obligatoire pour une note ≤ ${meta.extremeLow} ou ≥ ${meta.extremeHigh})</span>
            <input name="mot" maxlength="40" placeholder="ex : fruité, bouchonné, fada…" autocapitalize="sentences"></label>
          ${defi}
          <button class="btn-primary btn-block btn-xl" type="submit">🗳️ Voter</button>
        </form>
        <p id="progress" class="hint center">${V().progress(d)}</p>
        <p class="hint center">🤫 Les notes restent cachées jusqu'à ce que tout le monde ait voté.</p>
      </div>`;
  }

  const recap = (v, meta) => `<table class="recap">
      <tr><td>Note</td><td>${fmtNote(v.note)} / ${meta.note.max}</td></tr>
      <tr><td>En un mot</td><td>${v.mot ? esc(v.mot) : '—'}</td></tr>
      <tr><td>Défi</td><td>${v.defi ? '⚔️ Oui' : 'Non'}</td></tr></table>`;

  const confirmSheet = (v, meta, c) => `
    <div class="sheet-bg" data-sheet>
      <div class="sheet">
        <h2 style="margin-top:0">N°${c.num} de ${esc(c.owner)} : on valide ?</h2>
        ${recap(v, meta)}
        <button class="btn-primary btn-block btn-xl" data-action="confirm-vote">✅ Confirmer mon vote</button>
        <button class="btn-ghost btn-block" data-action="close-sheet">Corriger</button>
      </div>
    </div>`;

  function voted(d, meta) {
    const c = d.bottle, done = d.locked || d.phase === 'fin';
    return `
      <div class="card">
        <div class="center"><div class="big-emoji">✅</div><h2>Vote enregistré · n°${c.num} de ${esc(c.owner)}</h2></div>
        ${recap(d.myVote, meta)}
        ${done ? results(c) : `<p id="progress" class="hint center">${V().progress(d)}</p>
          <button class="btn-ghost btn-block" data-action="retract">✏️ Modifier mon vote</button>`}
        <p id="countdown" class="notice ${d.nextAt ? '' : 'hidden'}"></p>
        ${fiche(c.fiche, done)}
      </div>`;
  }

  const finished = () => `
    <div class="card center">
      <div class="big-emoji">🎉</div>
      <h2>Oh fan, tout est goûté !</h2>
      <p>Vote pour la plus belle étiquette et le meilleur pitch ci-dessous, puis attends la révélation : elle s'affichera ici.</p>
    </div>`;

  /* Étiquette et pitch : les bouteilles des autres, avec leur propriétaire (tout est à découvert) */
  function endVotes(d, open) {
    const others = (d.bottleList || []).filter(b => !b.mine);
    if (!others.length) return '';
    const opts = others.map(b => `<option value="${b.num}">N°${b.num} · ${esc(b.owner)}</option>`).join('');
    const form = (id, title, done) => (done ? '' : `
      <details class="card" ${open ? 'open' : ''}>
        <summary><strong>${title}</strong> <span class="hint">(une seule fois)</span></summary>
        <form id="${id}" class="row" style="margin-top:.6rem;align-items:flex-end">
          <select name="bottleNum" required><option value="">Bouteille…</option>${opts}</select>
          <button class="btn-primary" type="submit" style="flex:0 0 auto">Voter</button>
        </form>
      </details>`);
    return form('f-label', '🏷️ La plus belle étiquette', d.hasLabelVoted) + form('f-pitch', '🎤 Le meilleur pitch', d.hasPitchVoted);
  }

  /* Les bouteilles déjà goûtées : de quoi réviser avant la révélation */
  function journal(d) {
    const j = d.journal || [];
    if (!j.length) return '';
    return `<details class="card news">
      <summary><strong>📚 Les bouteilles déjà goûtées</strong> <span class="pill">${j.length}</span></summary>
      ${[...j].reverse().map(c => `<div class="journal-item">${head(c, { big: false })}${results(c)}${fiche(c.fiche)}</div>`).join('')}
    </details>`;
  }

  /* Écran principal à découvert */
  function render(d, meta) {
    let html;
    if (d.revealed) html = V().revealed(d);
    else if (d.currentBottle == null || !d.bottle) html = waiting(d);
    else if (d.isOwner) html = owner(d);
    else if (d.hasVoted) html = (d.phase === 'fin' ? finished() : '') + voted(d, meta);
    else html = vote(d, meta);
    if (!d.revealed && d.phase === 'fin' && (d.bottleList || []).length > 1) html += endVotes(d, true);   // une fois tous les pitchs entendus
    if (!d.revealed) html += journal(d);
    return html;
  }

  return { render, confirmSheet, isExtreme, head, fiche, results };
})();
