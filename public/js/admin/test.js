/* =========================================================
 * TEST — Page de démonstration pour l'animateur : rejoue tous
 * les écrans de la télé et toutes les annonces de charclage
 * avec une fausse soirée, SANS toucher à la vraie partie.
 * Par défaut la démo n'apparaît que dans l'aperçu ; cochez
 * « Afficher aussi sur la vraie télé » pour la projeter.
 * ========================================================= */
(() => {
  const { createApi, toast, esc } = LHVC.Client;
  const Api = createApi('lhvc_admin_token');
  const root = document.getElementById('app');
  let info = null, current = null, slide = 0;

  const GROUPS = [
    ['📺 Écrans de la soirée', ['accueil', 'pret', 'vote', 'tous', 'fin']],
    ['🎯 Annonces de charclage', ['reussi', 'perce', 'bloque', 'rate', 'combo', 'trio']],
  ];
  const HINTS = {
    accueil: 'QR codes + inscrits', pret: 'après « Lancer la partie »', vote: 'anneau de progression', tous: 'avant la bouteille suivante',
    fin: 'vote étiquette', reussi: 'carreau, le charclé tombe', perce: 'la boule traverse le bouclier', bloque: 'la boule rebondit, sac sur la tête',
    rate: 'la boule retombe sur le lanceur', combo: 'deux annonces d’affilée', trio: 'trois lanceurs',
  };

  const loginView = () => `<div class="card"><h2>🔒 Connexion animateur</h2>
    <form id="f-login"><label class="field">Code animateur <input name="pin" type="password" inputmode="numeric" required autofocus></label>
    <button class="btn-primary btn-block">Entrer</button></form></div>`;

  function view() {
    const btn = sc => `<button data-scene="${sc}" class="${current === sc ? 'on' : ''}">${esc(info.scenes[sc])}<small>${HINTS[sc] || ''}</small></button>`;
    return `
      <div class="two-col">
        <div class="sticky">
          <div class="preview" id="preview"><iframe src="/tv?apercu=1" title="Aperçu de la télé"></iframe></div>
          <p class="hint center">Aperçu en direct · cliquez une fois dedans pour le son 🔊 ·
            <a href="/tv?apercu=1" target="_blank" rel="noopener">⤢ ouvrir l'aperçu en grand</a> (onglet à part, la vraie télé n'est pas touchée)</p>
          <div class="card">
            <p class="state" id="state"></p>
            <div class="opts">
              <label title="La page Télé (http://localhost:3000/tv sur le PC) montre la démo, avec la pastille « DÉMO », puis revient seule à la vraie partie">
                <input type="checkbox" id="on-tv"> 📺 Afficher sur la page Télé <small class="muted">(localhost:3000/tv)</small></label>
              <label>Durée <select id="secs"><option value="60">1 min</option><option value="300" selected>5 min</option><option value="0">jusqu'à l'arrêt</option></select></label>
            </div>
            <button class="btn-danger btn-block" data-action="stop">⏹ Arrêter la démo (retour à la vraie partie)</button>
            <button class="btn-ghost btn-block test-reset" data-action="test-reset">♻️ Réinitialiser le mode test <small>sans code · la vraie partie n'est pas touchée</small></button>
          </div>
        </div>
        <div>
          <div class="card sim-card"><h2>⚡ Simulation éclair</h2>
            <p class="hint">Une partie complète jouée toute seule : arrivées, votes, annonces de charclage et révélation. Aucune confirmation, on regarde.</p>
            <div class="seg" id="speed">
              <label><input type="radio" name="speed" value="1"><span>×1 · 3 min</span></label>
              <label><input type="radio" name="speed" value="2" checked><span>×2 · 2 min</span></label>
              <label><input type="radio" name="speed" value="4"><span>×4 · 1 min 40</span></label>
            </div>
            <div class="sim-ctrl">
              <button class="btn-primary btn-xl" data-action="sim-play" id="sim-play">▶ Lancer</button>
              <button class="btn-ghost btn-xl" data-action="sim-restart" title="Recommencer">⏮</button>
              <button class="btn-ghost btn-xl" data-action="stop" title="Arrêter">⏹</button>
            </div>
            <div class="sim-bar"><div id="sim-fill"></div></div>
            <p class="hint" id="sim-label">Prête à partir.</p>
          </div>
          ${GROUPS.map(([t, list]) => `<div class="card"><h2>${t}</h2><div class="grid">${list.map(btn).join('')}</div></div>`).join('')}
          <div class="card"><h2>🏆 Révélation</h2>
            <div class="slides">
              <button class="btn-ghost" data-action="slide" data-delta="-1">◀</button>
              <button class="btn-gold" data-action="reveal">Diapo <span id="slide-n">${slide + 1}</span> / ${info.slideCount}</button>
              <button class="btn-ghost" data-action="slide" data-delta="1">▶</button>
            </div>
            <p class="hint">Trophées, classements et podium, avec la fausse soirée de 8 Marseillais.</p></div>
          <div class="card stats-card"><h2>📊 Statistiques des règles</h2>
            <p class="hint">Joue des centaines de soirées imaginaires avec les vraies règles (prix, caviste, distance, charclage, boucliers…)
              et ouvre un rapport : quel classement est le plus juste, qu'est-ce qui fait gagner, etc. Calcul à part : la vraie partie n'est pas touchée.</p>
            <div class="seg" id="runs">
              <label><input type="radio" name="runs" value="300"><span>300 · éclair</span></label>
              <label><input type="radio" name="runs" value="1000" checked><span>1 000</span></label>
              <label><input type="radio" name="runs" value="5000"><span>5 000 · précis</span></label>
            </div>
            <div class="sim-ctrl"><button class="btn-gold btn-xl" data-action="stats" id="stats-go">📊 Lancer les simulations</button></div>
            <p class="hint" id="stats-label">Le rapport s'ouvre dans un nouvel onglet (5 000 soirées ≈ 20 à 40 s).</p></div>
          <div class="card"><h2>ℹ️ Bon à savoir</h2>
            <p class="hint">La démo utilise une <strong>fausse soirée</strong> : la vraie partie (inscrits, votes, sauvegardes) n'est jamais modifiée.
              Si « Afficher aussi sur la vraie télé » est coché, la télé du salon montre la démo avec une pastille « 🧪 DÉMO »,
              puis revient toute seule à la partie à la fin de la durée choisie.</p></div>
        </div>
      </div>`;
  }

  function fitPreview() {
    const box = document.getElementById('preview');
    if (box) box.querySelector('iframe').style.transform = `scale(${box.clientWidth / 1920})`;
  }

  function paintState(demo) {
    const el = document.getElementById('state');
    if (!el) return;
    el.innerHTML = demo
      ? `🧪 Démo : <strong>${esc(demo.scene === 'revelation' ? `Révélation, diapo ${demo.slide + 1}` : demo.scene === 'simulation' ? 'Simulation éclair' : info.scenes[demo.scene])}</strong>
         ${demo.onTv ? '· <span class="pill warn">aussi sur la vraie télé</span>' : '· aperçu seulement'}`
      : '✅ Pas de démo : l’aperçu montre la vraie partie.';
  }

  async function play(scene, extra = {}) {
    const r = await Api.post('/api/admin/demo', {
      scene, onTv: document.getElementById('on-tv').checked,
      seconds: Number(document.getElementById('secs').value), ...extra,
    });
    if (!r.data.ok) return toast(r.data.error, 'error');
    current = scene;
    document.querySelectorAll('[data-scene]').forEach(b => b.classList.toggle('on', b.dataset.scene === scene));
    paintState(r.data.demo);
  }

  /* ---------- Simulation éclair ---------- */
  let sim = null, simTimer = null;
  const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  function paintSim() {
    const btn = document.getElementById('sim-play');
    if (!btn) return;
    if (sim?.speed) { const radio = document.querySelector(`input[name=speed][value="${sim.speed}"]`); if (radio) radio.checked = true; }
    btn.textContent = !sim ? '▶ Lancer' : sim.done ? '▶ Rejouer' : sim.paused ? '▶ Reprendre' : '⏸ Pause';
    document.getElementById('sim-fill').style.width = sim ? `${Math.round(100 * sim.t / sim.total)}%` : '0';
    document.getElementById('sim-label').textContent = sim
      ? `${sim.done ? '✅ Terminée' : sim.paused ? '⏸ En pause' : '▶'} · ${sim.label} · ${mmss(sim.t)} / ${mmss(sim.total)}`
      : 'Prête à partir.';
  }
  async function refreshSim() {
    const r = await Api.get('/api/admin/demo');
    if (!r.data.ok) return;
    sim = r.data.sim; paintSim(); paintState(r.data.demo);
    if (!sim) { clearInterval(simTimer); simTimer = null; }
  }
  const watchSim = () => { if (!simTimer) simTimer = setInterval(refreshSim, 1000); refreshSim(); };
  async function startSim() {
    const speed = Number(document.querySelector('input[name=speed]:checked').value);
    const r = await Api.post('/api/admin/demo', { scene: 'simulation', speed, onTv: document.getElementById('on-tv').checked });
    if (!r.data.ok) return toast(r.data.error, 'error');
    current = 'simulation';
    document.querySelectorAll('[data-scene]').forEach(b => b.classList.remove('on'));
    watchSim();
  }

  const actions = {
    'sim-play': async () => {
      if (!sim || sim.done) return startSim();
      await Api.post('/api/admin/demo/pause', { play: sim.paused });
      refreshSim();
    },
    'sim-restart': () => startSim(),
    stats: async () => {
      const btn = document.getElementById('stats-go'), label = document.getElementById('stats-label');
      if (btn.disabled) return;
      const n = Number(document.querySelector('input[name="runs"]:checked')?.value || 1000);
      const win = window.open('', '_blank');                 // ouvert tout de suite, sinon le navigateur bloque la fenêtre
      if (win) win.document.write('<p style="font:20px system-ui;padding:2rem">🍷 Simulations en cours… patiente un peu, ça goûte.</p>');
      btn.disabled = true; btn.textContent = `⏳ ${n.toLocaleString('fr-FR')} soirées en cours…`;
      const t0 = Date.now();
      try {
        const res = await fetch('/api/admin/simulations', { method: 'POST', cache: 'no-store',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${Api.getToken()}` }, body: JSON.stringify({ n }) });
        if (!res.ok) { const d = await res.json().catch(() => ({})); throw new Error(d.error || `Erreur ${res.status}`); }
        const url = URL.createObjectURL(new Blob([await res.text()], { type: 'text/html' }));
        if (win && !win.closed) win.location.href = url;
        const d = new Date(), p2 = x => String(x).padStart(2, '0');
        label.innerHTML = `✅ Rapport prêt en ${((Date.now() - t0) / 1000).toFixed(1)} s · <a href="${url}" target="_blank">ouvrir</a> ·
          <a href="${url}" download="simulations_${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}_${p2(d.getHours())}h${p2(d.getMinutes())}.html">⬇ enregistrer</a>`;
      } catch (err) {
        if (win && !win.closed) win.close();
        label.textContent = `❌ ${err.message}`; toast(err.message, 'error');
      } finally { btn.disabled = false; btn.textContent = '📊 Lancer les simulations'; }
    },
    stop: async () => { await Api.post('/api/admin/demo/stop'); current = null; sim = null; paintSim(); paintState(null);
      document.querySelectorAll('[data-scene]').forEach(b => b.classList.remove('on')); },
    /* Réinitialisation SANS code : réservée au mode test, elle ne remet à zéro que la démo
       (fausse soirée, simulation éclair, diapo, affichage sur la télé). La vraie partie se
       réinitialise uniquement depuis la page animateur, avec le code. */
    'test-reset': async () => {
      await Api.post('/api/admin/demo/stop');
      clearInterval(simTimer); simTimer = null; current = null; sim = null; slide = 0;
      root.innerHTML = view(); fitPreview(); paintState(null); paintSim();
      toast('Mode test remis à zéro ♻️');
    },
    reveal: () => play('revelation', { slide }),
    slide: el => {
      slide = Math.max(0, Math.min(info.slideCount - 1, slide + Number(el.dataset.delta)));
      document.getElementById('slide-n').textContent = slide + 1;
      return play('revelation', { slide });
    },
  };

  document.addEventListener('click', e => {
    const s = e.target.closest('[data-scene]');
    if (s) return play(s.dataset.scene);
    const a = e.target.closest('[data-action]');
    if (a && actions[a.dataset.action]) actions[a.dataset.action](a);
  });
  document.addEventListener('submit', async e => {
    e.preventDefault();
    const r = await Api.post('/api/admin/login', { pin: e.target.pin.value });
    if (!r.data.ok) return toast(r.data.error, 'error');
    Api.setToken(r.data.token); start();
  });
  window.addEventListener('resize', fitPreview);
  document.addEventListener('change', async e => {
    if (e.target.id === 'on-tv') {
      try { localStorage.setItem('lhvc_test_on_tv', e.target.checked ? '1' : '0'); } catch { /* stockage indisponible */ }
      const r = await Api.post('/api/admin/demo/ontv', { onTv: e.target.checked }); if (r.data.demo) paintState(r.data.demo);
    }
    if (e.target.name === 'speed' && sim && !sim.done) {      // vitesse changée en cours de route : on garde le même moment
      const r = await Api.post('/api/admin/demo/speed', { speed: Number(e.target.value) });
      if (r.data.ok) refreshSim();
    }
  });

  async function start() {
    const r = await Api.get('/api/admin/demo');
    if (r.status === 401) { root.innerHTML = loginView(); return; }
    if (!r.data.ok) return toast(r.data.error, 'error');
    info = r.data;
    current = info.demo?.scene || null;
    root.innerHTML = view();
    fitPreview();
    paintState(info.demo);
    let remembered = false;
    try { remembered = localStorage.getItem('lhvc_test_on_tv') === '1'; } catch { /* stockage indisponible */ }
    if (info.demo?.onTv || (!info.demo && remembered)) document.getElementById('on-tv').checked = true;   // choix retenu d'une fois sur l'autre
    if (info.sim) watchSim();
    setInterval(async () => {                 // la démo peut s'arrêter toute seule (durée écoulée)
      const x = await Api.get('/api/admin/demo');
      if (x.data.ok) paintState(x.data.demo);
    }, 5000);
  }
  start();
})();
