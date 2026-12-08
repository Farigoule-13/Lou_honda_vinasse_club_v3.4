/* =========================================================
 * UI ADMIN — Pilotage de la soirée (protégé par PIN)
 * Un seul gestionnaire de clics, aiguillé par data-action
 * ========================================================= */
LHVC.UI.Admin = (() => {
  const C = LHVC.Config, St = LHVC.State;
  const { esc, fmt, toast, table } = LHVC.UI.Common;
  let root, unlocked = false;

  const pinTemplate = () => `
    <div class="card"><h2>🔒 Accès organisateur</h2>
      <form id="pin-form" class="row">
        <label>Code PIN <input name="pin" type="password" inputmode="numeric" required></label>
        <button class="primary">Entrer</button>
      </form></div>`;

  function progressTable(s) {
    const total = Object.keys(s.members).length;
    const rows = Object.keys(s.bottles).map(Number).sort((a, b) => a - b).map(n => {
      const voters = s.votes.filter(v => v.bottleNum === n).map(v => esc(s.members[v.voterKey]?.name));
      return [`${n === s.currentBottle ? '▶️ ' : ''}N°${n}`, `${voters.length}/${total}`, voters.join(', ') || '—'];
    });
    return table(['Bouteille', 'Votes', 'Ont voté'], rows);
  }

  function membersTable(s) {
    const reg = St.getRegistry();
    const rows = Object.entries(s.members).map(([k, m]) => {
      const b = s.bottles[m.bottleNum];
      return [esc(m.name), m.bottleNum, b.color, fmt(b.price) + ' €', fmt(b.degree, 1) + '°', b.shop,
        esc(b.origin), esc(LHVC.Geo.labelOf(b.locationKey)), reg[k]?.participations ?? '?',
        `🛡️${m.shieldsUsed} 🎯${m.charclagesUsed}`,
        `<button class="danger small" data-action="remove" data-key="${esc(k)}">✖</button>`];
    });
    return table(['Nom', 'N°', 'Couleur', 'Prix', 'Degré', 'Achat', 'Provenance', 'Zone', 'Particip.', 'Compét.', ''], rows);
  }

  function template(s) {
    const opts = Object.keys(s.bottles).sort((a, b) => a - b)
      .map(n => `<option value="${n}" ${Number(n) === s.currentBottle ? 'selected' : ''}>N°${n}</option>`).join('');
    return `
      <div class="card"><h2>🍾 Dégustation</h2>
        <p>Bouteille en cours : <strong>${s.currentBottle ?? 'aucune'}</strong></p>
        <div class="row"><select id="adm-bottle">${opts}</select>
          <button class="primary" data-action="setBottle">Lancer cette bouteille</button></div>
        ${progressTable(s)}
      </div>
      <div class="card"><h2>👥 Participants (${Object.keys(s.members).length})</h2>
        <details><summary>⚠️ Afficher (données secrètes !)</summary>${membersTable(s)}</details>
      </div>
      <div class="card"><h2>🏆 Résultats</h2>
        <p>Statut : <strong>${s.revealed ? 'révélés' : 'masqués'}</strong></p>
        <button class="primary" data-action="toggleReveal">${s.revealed ? 'Masquer' : 'Révéler'} les résultats</button>
      </div>
      <div class="card"><h2>💾 Sauvegarde</h2>
        <button class="secondary" data-action="export">Exporter (JSON)</button>
        <label>Importer un fichier <input type="file" id="adm-import" accept=".json"></label>
        <button class="danger" data-action="reset">Nouvelle soirée (efface tout)</button>
      </div>
      <div class="card"><h2>🐞 Débogage</h2>
        <details><summary>État de la soirée</summary><pre>${esc(JSON.stringify(s, null, 2))}</pre></details>
        <details><summary>Registre des membres</summary><pre>${esc(JSON.stringify(St.getRegistry(), null, 2))}</pre></details>
        <button class="secondary" data-action="lock">🔒 Verrouiller</button>
      </div>`;
  }

  /* ---- Actions ---- */
  const actions = {
    setBottle: () => report(St.setCurrentBottle(root.querySelector('#adm-bottle').value), 'Bouteille lancée'),
    toggleReveal: () => report(St.setRevealed(!St.get().revealed), 'OK'),
    remove: btn => confirm('Supprimer ce membre, sa bouteille et ses votes ?') && report(St.removeMember(btn.dataset.key), 'Supprimé'),
    reset: () => confirm('Effacer toute la soirée ? (pensez à exporter avant)') && report(St.resetSoiree(), 'Nouvelle soirée'),
    lock: () => { unlocked = false; render(); },
    export: () => {
      const blob = new Blob([LHVC.Storage.exportAll()], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `lhvc_${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
    },
  };

  function report(res, okMsg) { res.ok ? toast(okMsg, 'ok') : toast(res.error, 'error'); }

  function onImport(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try { LHVC.Storage.importAll(reader.result); St.reload(); toast('Import réussi', 'ok'); }
      catch (err) { console.error(err); toast('Fichier invalide', 'error'); }
    };
    reader.readAsText(file);
  }

  function render() {
    if (!unlocked) {
      root.innerHTML = pinTemplate();
      root.querySelector('#pin-form').addEventListener('submit', e => {
        e.preventDefault();
        if (e.target.pin.value === C.ADMIN_PIN) { unlocked = true; render(); }
        else toast('Code incorrect', 'error');
      });
      return;
    }
    root.innerHTML = template(St.get());
    root.querySelector('#adm-import').addEventListener('change', onImport);
  }

  function init(el) {
    root = el;
    root.addEventListener('click', e => {           // délégation : un seul handler
      const btn = e.target.closest('[data-action]');
      if (btn && actions[btn.dataset.action]) actions[btn.dataset.action](btn);
    });
  }

  return { init, render };
})();