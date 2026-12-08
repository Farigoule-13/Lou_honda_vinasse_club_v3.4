/* =========================================================
 * ADMIN — Page animateur à onglets (téléphone ou PC) :
 *   👥 Participants : lancer la partie, retardataires
 *   🍾 Bouteilles   : lancer le vote sur une bouteille, révélation
 *   ⚙️ Réglages     : anonymat, Wi-Fi, sauvegarde
 * L'animateur ne voit JAMAIS qui a apporté quelle bouteille.
 * ========================================================= */
(() => {
  const POLL_MS = 2000;
  const { createApi, poller, toast, esc, countdown, qrSvg } = LHVC.Client;
  const Api = createApi('lhvc_admin_token');
  const root = document.getElementById('app');
  let ov = null, settingsDrawn = false;
  let tab = ['#participants', '#bouteilles', '#reglages'].includes(location.hash) ? location.hash.slice(1)      // lien direct (écran de l'hôte)
    : (() => { try { return localStorage.getItem('lhvc_admin_tab'); } catch { return null; } })();

  const PHASES = {
    accueil: 'Inscriptions en cours', pret: 'Partie lancée', degustation: 'Vote en cours',
    pause: 'Tout le monde a voté', fin: 'Dégustation terminée', revelation: 'Révélation',
  };

  /* ---------------- Gabarits communs ---------------- */
  const loginView = () => `
    <div class="card"><img class="logo-big" src="/public/img/logo.jpg" alt=""><h2 class="center">🎛️ Espace animateur</h2>
      <form id="f-login"><label class="field">Code animateur
        <input name="pin" type="password" inputmode="numeric" autocomplete="off" required autofocus></label>
        <button class="btn-primary btn-block">Entrer</button></form>
      <p class="hint">Le code est dans <code>js/config.js</code> (ADMIN_PIN).</p></div>`;

  const shell = () => `
    <div id="status" class="status"></div>
    <nav class="tabs" role="tablist">
      <button data-tab="participants">👥 Participants <span id="badge-p" class="badge"></span></button>
      <button data-tab="bouteilles">🍾 Bouteilles <span id="badge-b" class="badge"></span></button>
      <button data-tab="reglages">⚙️ Réglages</button>
    </nav>
    <section data-panel="participants"></section>
    <section data-panel="bouteilles"></section>
    <section data-panel="reglages">${backupCard()}${resetCard()}<div class="card" id="settings"></div>${linksCard()}</section>`;

  /* Bandeau d'état, visible sur tous les onglets */
  function statusView(o) {
    const cd = countdown(o.nextAt, o.now);
    const cur = o.currentBottle != null && !['revelation', 'pret', 'accueil'].includes(o.phase)
      ? `<span class="st-num">n°${o.currentBottle}</span><span class="pill ${o.voted >= o.total ? 'ok' : ''}">${o.voted} / ${o.total} votes</span>` : '';
    const demo = o.demo?.onTv ? '<a class="pill warn" href="/test">🧪 démo sur la télé</a>' : '';
    return `<span class="st-phase">${PHASES[o.phase]}</span>${cur}${cd ? `<span class="pill">⏱️ ${cd}</span>` : ''}${demo}`;
  }

  /* ---------------- Onglet 👥 Participants ---------------- */
  function participantsView(o) {
    const n = o.members.length;
    const start = o.started
      ? `<p class="notice">✅ <strong>Partie lancée.</strong> Les retardataires peuvent encore s'inscrire (voir ci-dessous).</p>
         <button class="btn-ghost btn-block" data-goto="bouteilles">🍾 Aller aux bouteilles</button>`
      : `<p class="hint">Attendez que tout le monde soit inscrit, puis lancez la partie : la télé passe en mode dégustation.</p>
         <button class="btn-primary btn-block btn-xl" data-action="start" ${n < 2 ? 'disabled' : ''}>▶️ Lancer la partie (${n} inscrit${n > 1 ? 's' : ''})</button>
         ${n < 2 ? '<p class="hint center">Il faut au moins 2 inscrits.</p>' : ''}`;
    const late = `
      <div class="card">
        <h2>➕ Ajouter un participant</h2>
        <p class="hint">Un retardataire ? Il va dans l'isoloir et scanne l'affiche, ou il scanne directement ce QR code.
          ${o.started ? 'Il pourra voter dès la bouteille en cours ; sa bouteille s’ajoute à la liste à déguster.' : ''}</p>
        <div class="qr-row">
          ${o.join.wifi ? `<figure>${qrSvg(o.join.wifi.qr)}<figcaption>1 · Wi-Fi<br><strong>${esc(o.join.wifi.ssid)}</strong></figcaption></figure>` : ''}
          <figure>${qrSvg(o.join.url)}<figcaption>${o.join.wifi ? '2 · ' : ''}Inscription<br><strong>${esc(o.join.url.replace('http://', ''))}</strong></figcaption></figure>
        </div>
        <p class="hint">${o.open ? '🍾 Soirée à découvert : chacun sait qui a apporté quoi, les numéros suivent l’ordre d’arrivée.'
          : '🔒 Personne, toi compris, ne voit le numéro de sa bouteille : il s\'affiche seulement sur son téléphone.'}</p>
      </div>`;
    const list = o.members.map(m => `
      <li><span>${esc(m.name)}
          ${m.late ? '<span class="pill warn">retardataire</span>' : ''}
          ${o.phase === 'degustation' && m.owner ? '<span class="pill">🎤 présente</span>' : ''}
          ${o.phase === 'degustation' && m.voted ? '<span class="pill ok">a voté</span>' : ''}
          ${m.labelVoted ? '🏷️' : ''} ${m.pinSet ? '' : '<span class="pill">code à choisir</span>'}</span>
        <span class="acts"><button class="btn-ghost btn-small" data-action="unlock" data-key="${esc(m.key)}" title="Débloquer le code">🔓</button>
          <button class="btn-ghost btn-small" data-action="remove" data-key="${esc(m.key)}" title="Supprimer">✖</button></span></li>`).join('');
    return `
      <div class="card"><h2>👥 Inscrits <span class="pill">${n}</span></h2>${start}</div>
      ${late}
      <div class="card"><h2>📋 Liste</h2>
        <ul class="list">${list || '<li class="hint">Personne pour l’instant : chacun s’inscrit dans l’isoloir.</li>'}</ul>
        <p class="hint">🔓 débloquer un code oublié (le membre en choisira un nouveau) · ✖ supprimer une inscription ratée.</p></div>`;
  }

  /* ---------------- Onglet 🍾 Bouteilles ---------------- */
  function bottlesView(o) {
    if (o.phase === 'revelation') {
      const i = o.revealStep, n = o.slideTitles.length;
      return `<div class="card"><h2>🏆 Révélation sur la télé</h2>
        <p class="center slide-title">${i + 1} / ${n} · <strong>${esc(o.slideTitles[i] || '')}</strong></p>
        <div class="row"><button class="btn-ghost btn-xl" data-action="slide" data-delta="-1" ${i === 0 ? 'disabled' : ''}>◀</button>
          <button class="btn-gold btn-xl" style="flex:3" data-action="slide" data-delta="1" ${i >= n - 1 ? 'disabled' : ''}>Diapo suivante ▶</button></div>
        <button class="btn-ghost btn-block btn-small" data-action="unreveal">🙈 Masquer les résultats</button></div>`;
    }
    const waiting = o.members.filter(m => !m.voted && !m.owner).map(m => esc(m.name));
    const cur = o.bottles.find(b => b.num === o.currentBottle);
    let head = '';
    if (!o.started) {
      head = `<div class="card"><p class="notice">La partie n'est pas encore lancée. Vous pouvez la lancer depuis l'onglet 👥, ou directement en lançant une bouteille ci-dessous.</p></div>`;
    } else if (o.phase === 'degustation') {
      head = `<div class="card now-card"><div class="now"><span>Vote en cours</span><strong>n°${o.currentBottle}${cur?.owner ? ` · ${esc(cur.owner)}` : ''}</strong>
          <span class="pill">${o.voted} / ${o.total}</span></div>
        <div class="bar"><div style="width:${o.total ? Math.round(100 * o.voted / o.total) : 0}%"></div></div>
        <p class="hint">On attend : ${waiting.join(', ') || '—'}</p></div>`;
    } else if (o.phase === 'fin') {
      head = `<div class="card"><h2>🎉 Toutes les bouteilles sont goûtées</h2>
        <p class="notice">🏷️ Votes étiquette : <strong>${o.labelVotes} / ${o.members.length}</strong>${o.open ? ` · 🎤 pitch : <strong>${o.pitchVotes} / ${o.members.length}</strong>` : ''}</p>
        <button class="btn-gold btn-block btn-xl" data-action="reveal">🏆 Lancer la révélation</button></div>`;
    } else {
      const cd = countdown(o.nextAt, o.now);
      head = `<div class="card">${o.phase === 'pause' ? `<p class="notice ok-bg">✅ Tout le monde a voté pour la n°${o.currentBottle}.</p>` : ''}
        ${cd ? `<p class="notice center">⏱️ Lancement automatique dans ${cd}</p>` : ''}
        <button class="btn-primary btn-block btn-xl" data-action="next" ${o.untastedCount ? '' : 'disabled'}>🎲 Lancer une bouteille au hasard</button>
        <p class="hint center">ou choisissez-la dans la liste ci-dessous</p></div>`;
    }
    const label = { todo: 'À déguster', current: 'Vote en cours', done: 'Dégustée' };
    const tiles = o.bottles.map(b => `
      <div class="tile ${b.state}">
        <div class="t-num">n°${b.num}</div>
        ${b.owner ? `<div class="t-state"><strong>${esc(b.owner)}</strong></div>` : ''}
        ${b.hc ? '<div class="t-state">🫧 hors concours</div>' : ''}
        <div class="t-state">${label[b.state]}${b.state !== 'todo' ? ` · ${b.votes}/${b.expected ?? o.total}` : ''}</div>
        ${b.state === 'current' ? '<div class="t-live">●</div>'
          : `<button class="${b.state === 'todo' ? 'btn-primary' : 'btn-ghost'} btn-small" data-action="launch" data-num="${b.num}" data-state="${b.state}">
              ${b.state === 'todo' ? '▶ Lancer le vote' : '↻ Rouvrir'}</button>`}
      </div>`).join('');
    const todo = o.bottles.filter(b => b.state === 'todo').length;
    return `${head}
      <div class="card"><h2>🍾 Bouteilles <span class="pill">${todo} à déguster</span></h2>
        ${o.bottles.length ? `<div class="tiles">${tiles}</div>` : '<p class="hint">Aucune bouteille : personne n’est encore inscrit.</p>'}
        <p class="hint">« Rouvrir » relance le vote d'une bouteille déjà passée (utile pour un retardataire).</p>
        ${o.phase !== 'fin' && o.tasted.length ? '<button class="btn-ghost btn-block btn-small" data-action="reveal">🏆 Révéler maintenant</button>' : ''}
      </div>`;
  }

  /* ---------------- Onglet ⚙️ Réglages ---------------- */
  const backupCard = () => `
    <div class="card"><h2>🛟 Sauvegardes</h2>
      <p class="hint">La partie est enregistrée <strong>en continu sur le PC</strong> : actualiser une page, perdre le Wi-Fi
        ou redémarrer le serveur ne fait rien perdre. En plus, une copie complète est rangée automatiquement
        (au plus toutes les 2 minutes et à chaque étape clé) dans <code>server/data/sauvegardes</code>.</p>
      <button class="btn-primary btn-block" data-action="backup">💾 Télécharger une sauvegarde sur cet appareil</button>
      <label class="btn btn-ghost btn-block file-btn">📂 Charger un fichier de sauvegarde…
        <input type="file" id="restore-file" class="sr-only" accept=".json,application/json"></label>
      <h3 style="margin-top:1rem">Sauvegardes automatiques</h3>
      <ul class="list" id="backups"><li class="hint">Chargement…</li></ul>
    </div>`;

  const REASONS = { auto: 'auto', lancement: 'lancement de la partie', revelation: 'révélation', reglages: 'réglages',
    'avant-reset': 'avant « Nouvelle soirée »', 'avant-recommencer': 'avant « Recommencer »', 'avant-restauration': 'avant restauration', demarrage: 'démarrage du serveur' };
  function backupRow(f) {
    const m = f.name.match(/_(\d{4})-(\d{2})-(\d{2})_(\d{2})-(\d{2})/);
    const when = m ? `${m[3]}/${m[2]} ${m[4]}h${m[5]}` : f.name;
    const info = f.broken ? '<span class="pill warn">fichier abîmé</span>'
      : `${f.members} membres · ${f.tasted}/${f.bottles} bouteilles${f.revealed ? ' · révélée' : ''}`;
    return `<li><span><strong>${when}</strong> <span class="pill">${esc(REASONS[f.reason] || f.reason)}</span><br><small class="hint">${info}</small></span>
      ${f.broken ? '' : `<button class="btn-ghost btn-small" data-action="restore" data-name="${esc(f.name)}">Restaurer</button>`}</li>`;
  }
  async function loadBackups() {
    const ul = document.getElementById('backups');
    if (!ul) return;
    const r = await Api.get('/api/admin/backups');
    if (!r.data.ok) return;
    const list = r.data.list;
    ul.innerHTML = list.length ? list.slice(0, 12).map(backupRow).join('') +
      (list.length > 12 ? `<li class="hint">… et ${list.length - 12} plus anciennes dans server/data/sauvegardes</li>` : '')
      : '<li class="hint">Aucune pour l’instant : la première arrive dès les premières inscriptions.</li>';
  }
  async function restore(body, label) {
    if (!confirm(`Restaurer ${label} ? La partie actuelle sera remplacée (une copie en est gardée, « avant restauration »).`)) return;
    const r = await Api.post('/api/admin/restore', body);
    if (!r.data.ok) return toast(r.data.error, 'error');
    const x = r.data.restored;
    toast(`Partie restaurée ✅ ${x.members} membres, ${x.tasted}/${x.bottles} bouteilles${r.data.full ? '' : ' · chacun choisira un nouveau code'}`, 'ok', 6000);
    settingsDrawn = false; await poll.now(); loadBackups();
  }

  /* Réinitialisation protégée par le code animateur (aucune boîte « Êtes-vous sûr ? ») */
  const resetCard = () => `
    <div class="card"><h2>♻️ Réinitialisation</h2>
      <form id="f-reset" autocomplete="off">
        <div class="seg">
          <label><input type="radio" name="mode" value="partie" checked><span>🔁 Recommencer la partie</span></label>
          <label><input type="radio" name="mode" value="soiree"><span>🗑️ Nouvelle soirée</span></label>
        </div>
        <p class="hint" id="reset-help">On garde les inscrits, leurs bouteilles et leurs codes (les téléphones restent connectés). Les votes, étiquettes, boucliers et charclages sont effacés.</p>
        <label class="field">Code animateur pour confirmer
          <input name="pin" type="password" inputmode="numeric" autocomplete="off" required></label>
        <button class="btn-danger btn-block" type="submit">♻️ Réinitialiser</button>
        <p class="hint">Une sauvegarde est faite juste avant : on peut toujours revenir en arrière (🛟 Sauvegardes).</p>
      </form></div>`;
  const RESET_HELP = {
    partie: 'On garde les inscrits, leurs bouteilles et leurs codes (les téléphones restent connectés). Les votes, étiquettes, boucliers et charclages sont effacés.',
    soiree: 'Tout est effacé : inscrits, bouteilles, votes, codes. Chacun devra se réinscrire. À faire entre deux soirées.',
  };

  function linksCard() {
    return `<div class="card"><h2>🔗 Liens & sauvegarde</h2>
      <p class="hint">Télé : <strong>http://localhost:3000/tv</strong> sur le PC, puis touche <strong>F</strong> (plein écran).</p>
      <div class="row"><a class="btn btn-ghost" href="/tv" target="_blank">📺 Télé</a>
        <a class="btn btn-ghost" href="/affiche" target="_blank">🖨️ Affiche isoloir</a>
        <a class="btn btn-ghost" href="/test">🧪 Test & démo</a></div>
      <button class="btn-ghost btn-block" data-action="lock">🔒 Verrouiller cette page</button>
      <p class="hint center" id="version"></p></div>`;
  }

  const network = o => (o.settings.publicHost ? o.hosts[0]?.ip || 'localhost' : o.join.host);
  function settingsView(o) {
    const s = o.settings;
    const modes = [['tirage', '🎲 Tirage'], ['tickets', '🎟️ Tickets'], ['manuel', '✍️ Manuel'], ['decouvert', '🍾 À découvert']];
    return `<h2>⚙️ Réglages</h2>
      <form id="f-settings" autocomplete="off">
        <label class="field">Qu'est-ce qu'on goûte ? <span class="sub">(le thème de la soirée)</span>
          <div class="seg">${[['vins', '🍷 Vins (rouge, blanc, rosé)'], ['bulles', '🫧 Bulles (champagne, crémant…)']].map(([v, t]) =>
            `<label><input type="radio" name="theme" value="${v}" ${(s.theme || 'vins') === v ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div></label>
        <p class="hint">🍷 Vins : une bouteille à bulles est goûtée mais <strong>hors concours</strong>. 🫧 Bulles : barème de prix propre (20 € au lieu de 10 €),
          devinette « champagne ou pas ? », et un vin tranquille est hors concours. Se verrouille dès la première inscription.</p>
        <label class="field">Comment on joue ? <span class="sub">(à l'aveugle : tirage, tickets ou manuel · ou tout à découvert)</span>
          <div class="seg">${modes.map(([v, t]) => `<label><input type="radio" name="anonMode" value="${v}" ${s.anonMode === v ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div></label>
        <p class="hint" id="mode-help"></p>
        <div id="tirage-box" class="row"><label class="field">Nombre de sacs numérotés <input name="tirageMax" type="number" min="2" max="99" value="${s.tirageMax}"></label></div>
        <div id="tickets-box">
          <p class="hint">Tickets : <strong>${o.tickets.count}</strong> générés, ${o.tickets.used} utilisés.</p>
          <div class="row"><input id="t-count" type="number" min="1" max="99" value="${o.tickets.count || 12}">
            <button type="button" class="btn-ghost" data-action="tickets">Générer</button>
            <a class="btn btn-primary" href="/tickets" target="_blank">🖨️ Imprimer</a></div>
        </div>
        <label class="field">Bouteille suivante automatique <span class="sub">(secondes après le dernier vote, 0 = non)</span>
          <input name="autoNextSec" type="number" min="0" max="600" value="${s.autoNextSec}"></label>
        <label class="field">Écran du salon
          <div class="seg">${[['false', '📺 Avec télé'], ['true', '📱 Sans télé']].map(([v, t]) =>
            `<label><input type="radio" name="sansTele" value="${v}" ${String(!!s.sansTele) === v ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div></label>
        <p class="hint">Dans les deux cas, chaque téléphone reçoit les <strong>nouvelles du charclage</strong> à son passage dans l'isoloir.
          « Sans télé » : à la révélation, chacun feuillette les diapos sur son téléphone, à son rythme.</p>
        <h3 style="margin-top:1.2rem">📶 QR code Wi-Fi (affiche de l'isoloir et télé)</h3>
        <p class="hint">Recopiez le nom et le mot de passe du point d'accès (Paramètres Windows → Réseau → Point d'accès sans fil mobile).</p>
        <div class="row"><label class="field">Nom du réseau <input name="wifiSsid" value="${esc(s.wifiSsid)}" placeholder="ex : LHVC-Isoloir"></label>
          <label class="field">Mot de passe <input name="wifiPassword" value="${esc(s.wifiPassword)}"></label></div>
        <label class="field">Sécurité
          <select name="wifiSecurity"><option value="WPA" ${s.wifiSecurity === 'WPA' ? 'selected' : ''}>WPA / WPA2 / WPA3 (le plus courant)</option>
            <option value="nopass" ${s.wifiSecurity === 'nopass' ? 'selected' : ''}>Sans mot de passe</option></select></label>
        <label class="field">Adresse du serveur dans les QR codes <span class="sub">(vide = automatique)</span>
          <input name="publicHost" list="hosts" value="${esc(s.publicHost)}" placeholder="Automatique (${esc(network(o))})" autocapitalize="off" autocorrect="off" spellcheck="false">
          <datalist id="hosts">${o.hosts.map(h => `<option value="${esc(h.ip)}">${esc(h.name)}${h.hint ? ' · ' + esc(h.hint) : ''}</option>`).join('')}</datalist></label>
        ${o.hosts.length ? '' : '<p class="notice">📡 Adresse non détectée (fréquent sur un téléphone Android) : tape ici l’adresse du point d’accès, affichée dans ses réglages Wi-Fi.</p>'}
        <p class="hint">Les téléphones ouvrent : <strong>${esc(o.join.url)}</strong></p>
        <button class="btn-primary btn-block" type="submit">Enregistrer les réglages</button>
      </form>`;
  }

  const MODE_HELP = {
    tirage: 'Le serveur tire un numéro libre et l’affiche uniquement sur le téléphone du membre. Préparez des sacs numérotés de 1 à N.',
    tickets: 'Imprimez les tickets, découpez-les, mettez-les dans l’urne. Chaque ticket a son QR code : on le scanne, le numéro se remplit tout seul.',
    manuel: 'Comme la première soirée : on pioche un numéro et on le tape à l’inscription.',
    decouvert: 'Pas d’anonymat : chacun sait qui a apporté quoi, l’étiquette est visible. Pas de sacs ni d’isoloir. Le propriétaire présente sa bouteille (🎤) et ne la note pas ; les autres notent, expliquent une note extrême en un mot et peuvent ⚔️ défier. ⚠️ Ce choix se verrouille dès la première inscription (« Nouvelle soirée » pour en changer).',
  };
  function syncModeBoxes() {
    const f = document.getElementById('f-settings');
    if (!f) return;
    const mode = f.anonMode.value;
    document.getElementById('mode-help').textContent = MODE_HELP[mode];
    document.getElementById('tirage-box').classList.toggle('hidden', mode !== 'tirage');
    document.getElementById('tickets-box').classList.toggle('hidden', mode !== 'tickets');
  }

  /* ---------------- Onglets ---------------- */
  function showTab(name) {
    tab = name;
    try { localStorage.setItem('lhvc_admin_tab', name); } catch { /* rien */ }
    document.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('active', b.dataset.tab === name));
    document.querySelectorAll('[data-panel]').forEach(p => p.classList.toggle('hidden', p.dataset.panel !== name));
    window.scrollTo(0, 0);
    if (name === 'reglages') loadBackups();
  }

  /* Ne redessine un panneau que si son contenu change (sinon on perdrait le défilement) */
  function paint(el, html) { if (el._html !== html) { el.innerHTML = html; el._html = html; } }

  /* ---------------- Rafraîchissement ---------------- */
  async function refresh() {
    const r = await Api.get('/api/admin/overview');
    document.body.classList.toggle('offline', r.status === 0);
    if (r.status === 401) { poll.stop(); Api.clearToken(); root.innerHTML = loginView(); return; }
    if (!r.data.ok) return;
    ov = r.data;
    if (!document.getElementById('status')) {
      root.innerHTML = shell(); settingsDrawn = false;
      showTab(tab || (ov.started ? 'bouteilles' : 'participants'));
    }
    paint(document.getElementById('status'), statusView(ov));
    const ver = document.getElementById('version'); if (ver) ver.textContent = `Lou Honda Vinasse Club · version v${ov.version}`;
    document.getElementById('badge-p').textContent = ov.members.length;
    document.getElementById('badge-b').textContent = ov.bottles.filter(b => b.state === 'todo').length || '';
    paint(document.querySelector('[data-panel=participants]'), participantsView(ov));
    paint(document.querySelector('[data-panel=bouteilles]'), bottlesView(ov));
    if (!settingsDrawn) { document.getElementById('settings').innerHTML = settingsView(ov); settingsDrawn = true; syncModeBoxes(); }
  }
  const poll = poller(refresh, POLL_MS);

  /* ---------------- Actions ---------------- */
  async function act(url, body, okMsg) {
    const r = await Api.post(url, body);
    if (!r.data.ok) toast(r.data.error, 'error'); else if (okMsg) toast(typeof okMsg === 'function' ? okMsg(r.data) : okMsg, 'ok');
    await poll.now();
    return r.data;
  }
  const voteRunning = () => ov?.phase === 'degustation';
  const actions = {
    start: async () => {
      if (!confirm(`Lancer la partie avec ${ov.members.length} participants ? Les retardataires pourront encore s'inscrire.`)) return;
      const d = await act('/api/admin/start', {}, 'Partie lancée 🍷');
      if (d.ok) showTab('bouteilles');
    },
    next: () => {
      if (voteRunning() && !confirm('Tout le monde n’a pas voté. Passer quand même à une autre bouteille ?')) return;
      return act('/api/admin/next', {}, d => `Vote lancé sur la bouteille n°${d.num} 🍷`);
    },
    launch: el => {
      const n = Number(el.dataset.num);
      const msg = el.dataset.state === 'done'
        ? `Rouvrir le vote de la bouteille n°${n} ? Ceux qui ont déjà voté pour elle ne revoteront pas.`
        : voteRunning() ? `Tout le monde n’a pas voté pour la n°${ov.currentBottle}. Lancer quand même la n°${n} ?` : null;
      if (msg && !confirm(msg)) return;
      return act('/api/admin/bottle', { num: n }, `Vote lancé sur la bouteille n°${n} 🍷`);
    },
    reveal: () => confirm('Révéler les résultats sur la télé ?') && act('/api/admin/reveal', { value: true }, 'Révélation lancée 🏆'),
    unreveal: () => confirm('Masquer les résultats ?') && act('/api/admin/reveal', { value: false }, 'Résultats masqués'),
    slide: el => act('/api/admin/slide', { delta: Number(el.dataset.delta) }),
    unlock: el => confirm('Débloquer ce membre ? Son prochain code deviendra son nouveau code.') &&
      act('/api/admin/unlock', { key: el.dataset.key }, 'Membre débloqué : il peut se reconnecter avec un nouveau code'),
    remove: el => confirm('Supprimer ce membre, sa bouteille et tous ses votes ?') && act('/api/admin/remove', { key: el.dataset.key }, 'Membre supprimé'),
    tickets: async () => {
      const n = Number(document.getElementById('t-count').value);
      if (!confirm(`Générer ${n} nouveaux tickets ? Les anciens ne marcheront plus.`)) return;
      await act('/api/admin/tickets', { count: n }, 'Tickets prêts : cliquez sur Imprimer');
      settingsDrawn = false; poll.now();
    },
    backup: async () => {
      const r = await Api.get('/api/admin/backup');
      if (!r.data.ok) return toast(r.data.error, 'error');
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(r.data.data)], { type: 'application/json' }));
      a.download = r.data.name;
      document.body.appendChild(a); a.click(); a.remove();
      toast('Sauvegarde téléchargée 💾', 'ok');
    },
    restore: el => restore({ name: el.dataset.name }, 'cette sauvegarde automatique'),

    lock: () => { poll.stop(); Api.clearToken(); root.innerHTML = loginView(); },
  };

  document.addEventListener('click', e => {
    const t = e.target.closest('[data-tab]');
    if (t) return showTab(t.dataset.tab);
    const g = e.target.closest('[data-goto]');
    if (g) return showTab(g.dataset.goto);
    const a = e.target.closest('[data-action]');
    if (a && actions[a.dataset.action]) { e.preventDefault(); actions[a.dataset.action](a); }
  });
  document.addEventListener('change', async e => {
    if (e.target.name === 'anonMode') syncModeBoxes();
    if (e.target.name === 'mode' && e.target.closest('#f-reset')) document.getElementById('reset-help').textContent = RESET_HELP[e.target.value];
    if (e.target.id === 'restore-file') {
      const file = e.target.files[0];
      e.target.value = '';
      if (!file) return;
      let data;
      try { data = JSON.parse(await file.text()); } catch { return toast('Fichier illisible : ce n’est pas une sauvegarde.', 'error'); }
      restore({ data }, `le fichier « ${file.name} »`);
    }
  });
  document.addEventListener('submit', async e => {
    e.preventDefault();
    if (e.target.id === 'f-login') {
      const r = await Api.post('/api/admin/login', { pin: e.target.pin.value });
      if (!r.data.ok) return toast(r.data.error, 'error');
      Api.setToken(r.data.token);
      root.innerHTML = '';
      poll.start();
    }
    if (e.target.id === 'f-reset') {
      const f = e.target, body = { mode: f.mode.value, pin: f.pin.value };
      const r = await Api.post('/api/admin/reset', body);
      f.pin.value = '';
      if (!r.data.ok) return toast(r.data.error, 'error');
      toast(body.mode === 'partie' ? 'Partie recommencée 🔁 (inscrits gardés)' : 'Nouvelle soirée prête 🍾', 'ok', 4500);
      settingsDrawn = false; await poll.now(); loadBackups();
      showTab('participants');
      return;
    }
    if (e.target.id === 'f-settings') {
      const body = Object.fromEntries(new FormData(e.target).entries());
      const r = await Api.post('/api/admin/settings', body);
      if (!r.data.ok) { toast(r.data.error, 'error', 6000); settingsDrawn = false; return poll.now(); }   // on réaffiche les vrais réglages
      toast('Réglages enregistrés ✅', 'ok');
      settingsDrawn = false; poll.now();
    }
  });

  if (Api.hasToken()) poll.start(); else root.innerHTML = loginView();
})();
