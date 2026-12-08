/* =========================================================
 * UI ISOLOIR — Vote secret sur la bouteille en cours
 * + élection de la plus belle étiquette
 * ========================================================= */
LHVC.UI.Isoloir = (() => {
  const C = LHVC.Config;
  const { esc, toast, formData, memberOptions } = LHVC.UI.Common;
  let root;

  /* Partie qui dépend du votant (charclage / bouclier) */
  function skillsHtml(s, voterKey) {
    if (!voterKey) return '';
    const me = s.members[voterKey];
    const isOwner = s.bottles[s.currentBottle].ownerKey === voterKey;
    let html = '';

    if (isOwner) {
      html += `<p class="secret">🤫 C'est ta bouteille ! Remplis normalement pour rester discret
        ${C.EXCLUDE_OWNER_VOTE ? '(ta note ne comptera pas).' : '.'}</p>`;
    } else {
      const canCharcle = C.MAX_CHARCLAGES_PER_MEMBER == null || me.charclagesUsed < C.MAX_CHARCLAGES_PER_MEMBER;
      html += canCharcle
        ? `<label>🎯 Charclage : cette bouteille a été apportée par…
             <select name="charcleTarget">${memberOptions(s.members, { exclude: [voterKey], placeholder: '— Pas de charclage —' })}</select>
           </label>
           <p class="hint">Réussi : −${C.CHARCLAGE_SUCCESS_MALUS} pt pour sa bouteille. Raté : −${C.CHARCLAGE_FAIL_MALUS} pt pour la tienne !</p>`
        : `<p class="hint">Tu n'as plus de charclage disponible.</p>`;
    }

    if (isOwner || C.SHIELD_FOR_OTHERS) {
      const left = C.SHIELD_MAX_PER_MEMBER - me.shieldsUsed;
      html += left > 0
        ? `<label>🛡️ Boucliers à utiliser sur cette bouteille (il t'en reste ${left})
             <select name="shields">${Array.from({ length: left + 1 }, (_, i) => `<option value="${i}">${i}</option>`).join('')}</select>
           </label>
           <p class="hint">Chaque bouclier annule ${C.SHIELD_VALUE} pt de malus de charclage reçu.</p>`
        : `<p class="hint">🛡️ Plus de bouclier disponible.</p>`;
    }
    return html;
  }

  function voteCard(s) {
    if (s.currentBottle == null)
      return `<div class="card"><h2>⏳ En attente</h2><p>Aucune bouteille en dégustation. L'admin doit en lancer une.</p></div>`;
    const done = s.votes.filter(v => v.bottleNum === s.currentBottle).map(v => v.voterKey);
    return `
      <div class="card">
        <h2>🍷 Bouteille n°${s.currentBottle}</h2>
        <form id="vote-form" autocomplete="off">
          <label>Ton nom <select name="voterKey" required>${memberOptions(s.members, { exclude: done })}</select></label>
          <div class="row">
            <label>Note /${C.NOTE_MAX} <input name="note" type="number" min="${C.NOTE_MIN}" max="${C.NOTE_MAX}" step="${C.NOTE_STEP}" required></label>
            <label>Degré estimé <input name="degreeGuess" type="number" min="1" max="25" step="0.1" required></label>
            <label>Prix estimé (€) <input name="priceGuess" type="number" min="0" step="0.01" required></label>
          </div>
          <div id="skills"></div>
          <button type="submit" class="primary">Voter en secret</button>
        </form>
      </div>`;
  }

  function labelCard(s) {
    const done = Object.keys(s.labelVotes);
    const bottles = Object.keys(s.bottles).sort((a, b) => a - b)
      .map(n => `<option value="${n}">Bouteille n°${n}</option>`).join('');
    return `
      <div class="card">
        <h2>🏷️ Élection de la plus belle étiquette</h2>
        <form id="label-form" class="row">
          <label>Ton nom <select name="voterKey" required>${memberOptions(s.members, { exclude: done })}</select></label>
          <label>Ton choix <select name="bottleNum" required><option value="">—</option>${bottles}</select></label>
          <button type="submit" class="secondary">Voter</button>
        </form>
      </div>`;
  }

  function thanks(msg) {
    root.innerHTML = `<div class="card success"><div class="big">✅</div><h2>${esc(msg)}</h2>
      <p>Tu peux sortir de l'isoloir.</p><button class="primary" data-action="next">Votant suivant</button></div>`;
    root.querySelector('[data-action=next]').onclick = render;
  }

  function bind(s) {
    const vf = root.querySelector('#vote-form');
    if (vf) {
      vf.voterKey.addEventListener('change', e => {
        root.querySelector('#skills').innerHTML = skillsHtml(s, e.target.value);
      });
      vf.addEventListener('submit', e => {
        e.preventDefault();
        const res = LHVC.State.castVote(formData(vf));
        res.ok ? thanks('Vote enregistré') : toast(res.error, 'error');
      });
    }
    const lf = root.querySelector('#label-form');
    lf.addEventListener('submit', e => {
      e.preventDefault();
      const f = formData(lf);
      const res = LHVC.State.castLabelVote(f.voterKey, f.bottleNum);
      res.ok ? thanks('Vote étiquette enregistré') : toast(res.error, 'error');
    });
  }

  function render() {
    const s = LHVC.State.get();
    if (!Object.keys(s.members).length) {
      root.innerHTML = `<div class="card"><p>Aucun membre enregistré pour l'instant.</p></div>`;
      return;
    }
    root.innerHTML = voteCard(s) + labelCard(s);
    bind(s);
  }

  return { init: el => { root = el; }, render };
})();