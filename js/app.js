/* =========================================================
 * APP — Point d'entrée : navigation entre onglets
 * ========================================================= */
(() => {
  const views = {
    registration: LHVC.UI.Registration,
    isoloir: LHVC.UI.Isoloir,
    admin: LHVC.UI.Admin,
    results: LHVC.UI.Results,
  };
  let active = 'registration';

  function show(name) {
    active = name;
    document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('active', b.dataset.view === name));
    document.querySelectorAll('.view').forEach(v => v.classList.toggle('active', v.id === `view-${name}`));
    views[name].render();
  }

  Object.entries(views).forEach(([name, v]) => v.init(document.getElementById(`view-${name}`)));

  document.getElementById('tabs').addEventListener('click', e => {
    const b = e.target.closest('button[data-view]');
    if (b) show(b.dataset.view);
  });

  // Rafraîchit seulement les vues "tableau de bord" (pas les formulaires en cours de saisie)
  LHVC.State.subscribe(() => { if (['admin', 'results'].includes(active)) views[active].render(); });

  // Si l'app est ouverte dans 2 onglets du même navigateur
  window.addEventListener('storage', () => LHVC.State.reload());

  show('registration');
  console.info('[LHVC] Prêt. Debug : LHVC.State.get() | LHVC.Rankings.computeAll(LHVC.State.get())');
})();