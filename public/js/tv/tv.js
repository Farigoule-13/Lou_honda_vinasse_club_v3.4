/* =========================================================
 * TV — Écran du salon. Aucune connexion ni code : cette page
 * ne reçoit que des informations publiques (aucun lien
 * bouteille → propriétaire avant la révélation).
 * Touche F ou bouton ⛶ : plein écran.
 * ========================================================= */
(() => {
  const POLL_MS = 1500;
  const { createApi, poller, esc, fmt, qrSvg, countdown } = LHVC.Client;
  /* ?apercu=1 : télé miniature de la page de test (affiche la démo en cours) */
  const QS = new URLSearchParams(location.search);
  const APERCU = QS.has('apercu');
  /* ?solo=1 : page ouverte depuis un téléphone pour suivre la révélation. Si la soirée est réglée
     « sans télé », chacun feuillette les diapos lui-même ; sinon on suit celles de l'animateur. */
  const SOLO = QS.has('solo');
  let soloIndex = 0;
  if (SOLO) document.body.classList.add('solo');
  const Api = createApi(APERCU ? 'lhvc_admin_token' : 'lhvc_tv_none');
  const ENDPOINT = APERCU ? '/api/admin/tv-preview' : '/api/tv';
  if (APERCU) LHVC.Charclage.setSeenKey('lhvc_apercu_annonces_vues');
  const stage = document.getElementById('stage');
  let last = null, lastKey = '', qrCache = {}, lastDemo = null;

  const qr = text => (qrCache[text] ||= qrSvg(text));

  /* ---------------- Morceaux d'écran ---------------- */
  const top = (d, right = '') => `
    <div class="tv-top"><div class="brand"><img class="tv-logo-mini" src="/public/img/logo.jpg" alt="">Lou Honda Vinasse Club</div><div class="meta">${right}</div></div>`;

  const chips = members => `<div class="chips">${members.map(m =>
    `<span class="chip ${m.voted ? 'done' : ''}">${m.owner ? '🎤 ' : ''}${esc(m.name)}</span>`).join('')}</div>`;

  const howTo = {
    tirage: ['Rentre <strong>seul</strong> dans l’isoloir, scanne le QR <strong>Wi-Fi</strong> puis le QR <strong>isoloir</strong>.',
             'Inscris-toi : ton téléphone te donne un <strong>numéro secret</strong>.',
             'Glisse ta bouteille dans le <strong>sac qui porte ce numéro</strong>.', 'Coupe le Wi-Fi en sortant : ton téléphone se souvient de toi.'],
    tickets: ['Pioche un <strong>ticket</strong> dans l’urne, sans le montrer.', 'Entre <strong>seul</strong> dans l’isoloir et scanne le QR <strong>Wi-Fi</strong>.',
              'Scanne le QR du ticket : ton numéro se remplit tout seul.', 'Glisse le ticket dans le sac avec ta bouteille, coupe le Wi-Fi en sortant.'],
    decouvert: ['Scanne le QR <strong>Wi-Fi</strong> puis le QR <strong>vote</strong>.', 'Inscris ta bouteille : tout le monde saura qu’elle est à toi.',
                'Quand elle est servie, <strong>présente-la</strong> aux copains 🎤 (tu ne la notes pas).', 'Les autres notent, expliquent une note extrême en un mot… et peuvent ⚔️ la défier.'],
    manuel: ['Pioche un numéro dans l’urne et garde-le secret.', 'Entre <strong>seul</strong> dans l’isoloir, scanne le QR <strong>Wi-Fi</strong> puis le QR <strong>isoloir</strong>.',
             'Inscris-toi en tapant ce numéro.', 'Coupe le Wi-Fi en sortant : ton téléphone se souvient de toi.'],
  };

  function welcome(d) {
    const j = d.join;
    return top(d, `${d.total} inscrit${d.total > 1 ? 's' : ''}`) + `
      <div class="welcome">
        ${j.wifi ? `<div class="qr-card"><div class="step">1</div><h3>Wi-Fi</h3><div class="qr">${qr(j.wifi.qr)}</div><p>${esc(j.wifi.ssid)}</p></div>` : ''}
        <div class="qr-card"><div class="step">${j.wifi ? 2 : 1}</div><h3>${d.anonMode === 'decouvert' ? 'Vote' : 'Isoloir'}</h3><div class="qr">${qr(j.url)}</div><p>${esc(j.url.replace('http://', ''))}</p></div>
        <div class="how"><img class="how-logo" src="/public/img/logo.jpg" alt=""><h2>Comment ça marche, collègue ?</h2><ol>${howTo[d.anonMode].map(s => `<li>${s}</li>`).join('')}</ol></div>
      </div>
      <div class="roster"><h3>Ils sont arrivés</h3>${d.members.length ? chips(d.members.map(m => ({ ...m, voted: false }))) : '<p class="muted" style="font-size:2.6vh">Dégun pour l’instant… ils doivent être au cabanon.</p>'}</div>`;
  }

  function ring(d) {
    const R = 46, C = 2 * Math.PI * R, pct = d.total ? d.voted / d.total : 0;
    return `
      <div class="ring ${pct >= 1 ? 'full' : ''}">
        <svg viewBox="0 0 100 100"><circle class="bg" cx="50" cy="50" r="${R}"/>
          <circle class="fg" cx="50" cy="50" r="${R}" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - pct)}"/></svg>
        <div class="center"><div class="lbl">Bouteille</div><div class="num">${d.currentBottle ?? '—'}</div>
          <div class="cnt">${d.voted} / ${d.total}</div></div>
      </div>`;
  }

  const dots = d => `<div class="dots">${Array.from({ length: d.bottleCount }, (_, i) =>
    `<i class="${i < d.tastedCount ? 'on' : ''}"></i>`).join('')}<span>${d.tastedCount} / ${d.bottleCount} bouteilles goûtées</span></div>`;

  const cornerQr = () => '';      // les QR codes sont dans l'isoloir (affiche imprimée)

  function tasting(d) {
    const all = d.voted >= d.total && d.total > 0;
    const waiting = d.members.filter(m => !m.voted && !m.owner).map(m => esc(m.name));
    const side = all
      ? `<h2>Boulégue, tout le monde a voté !</h2>
         <div class="banner"><div class="big">✅ ${d.total} / ${d.total}</div>
           <div id="cd">${d.nextAt ? '' : 'Tranquille Émile, l’animateur lance la suivante.'}</div></div>
         ${LHVC.Charclage.recap(d.annonces)}`
      : `<h2>À vos verres, collègues !</h2>
         <div class="sub">${d.open ? 'Notez sur vos téléphones.' : 'Un par un dans l’isoloir.'} On attend ces escargots : ${waiting.join(', ')}</div>${chips(d.members)}`;
    const b = d.open ? d.bottle : null;
    const hcInfo = d.currentHC ? `<div class="sub" style="margin-bottom:1.2vh">🫧 <strong class="gold">Hors concours</strong> : notée pour le plaisir, elle ne compte dans aucun classement.</div>` : '';
    const openInfo = !b ? '' : `<div class="sub" style="margin-bottom:1.4vh">🍾 Apportée par <strong class="gold">${esc(b.owner)}</strong> · ${esc(b.color)} · ${fmt(b.price)} €${b.origin ? ' · ' + esc(b.origin) : ''}
      ${b.pitch ? `<br><em>🎤 « ${esc(b.pitch)} »</em>` : ''}${b.sealed && b.mean != null ? `<br>Moyenne : <strong class="gold">${fmt(b.mean, 1)} / 20</strong>${b.defis.length ? ` · ⚔️ défiée par ${esc(b.defis.join(', '))}` : ''}` : ''}</div>`;
    return top(d, d.open ? 'Tout à découvert' : 'Dégustation à l’aveugle') + `
      <div class="tasting">${ring(d)}<div class="side">${hcInfo}${openInfo}${side}</div></div>${dots(d)}${cornerQr(d)}`;
  }

  function pauseNoBottle(d) {
    return top(d) + `<div class="final"><img class="final-logo" src="/public/img/logo.jpg" alt=""><h2>Petite pause</h2>
      <p>On s’escagasse pas, la prochaine bouteille arrive.</p></div>${dots(d)}`;
  }

  const finale = d => top(d) + `
    <div class="final"><img class="final-logo" src="/public/img/logo.jpg" alt=""><h2>Oh fan ! Tout est goûté</h2>
      <p>Votez sur vos téléphones pour la <strong class="gold">plus belle étiquette</strong> : ${d.labelVotes} / ${d.total}</p>
      <p class="muted">L’animateur va lancer la révélation des résultats…</p>
      <div style="max-width:70vw;margin:0 auto;text-align:left">${LHVC.Charclage.recap(d.annonces)}</div></div>`;

  /* ---------------- Révélation ---------------- */
  const medal = r => ({ 1: '🥇', 2: '🥈', 3: '🥉' }[r] || r);
  const rowsDelay = (i, n) => `animation-delay:${(n - 1 - i) * 0.35}s`;     // du dernier au premier : suspense

  function rankingSlide(sl) {
    const rows = sl.rows;
    const rowHtml = (r, i, n) => `
      <div class="rank-row" style="${rowsDelay(i, n)}">
        <div class="r">${medal(r.rank)}</div>
        <div class="who">N°${r.num} · <strong>${esc(r.owner)}</strong>
          <small>${esc(r.color)}${r.origin ? ' · ' + esc(r.origin) : ''} · ${fmt(r.price)} €</small></div>
        <div class="s">${fmt(r.score)}<small> pts</small></div>
      </div>`;
    if (!sl.podium || rows.length < 3) {
      const two = rows.length > 6 ? 'two' : '';
      return `<div class="slide"><h2>${esc(sl.title)}</h2><div class="sub">${esc(sl.subtitle)}</div>
        <div class="rank-list ${two}" style="grid-template-rows:repeat(${Math.ceil(rows.length / 2)},auto)">${rows.map((r, i) => rowHtml(r, i, rows.length)).join('')}</div></div>`;
    }
    const [p1, p2, p3] = rows, rest = rows.slice(3), n = rest.length;
    const pod = (r, cls, delay) => `<div class="p ${cls}" style="animation-delay:${delay}s">
      <div class="medal">${medal(r.rank)}</div><div class="name">${esc(r.owner)}</div>
      <div class="info">N°${r.num} · ${esc(r.color)} · ${fmt(r.score)} pts</div><div class="block">${r.rank}</div></div>`;
    return `<div class="slide"><h2>${esc(sl.title)}</h2><div class="sub">${esc(sl.subtitle)}</div>
      <div class="rank-list ${n > 2 ? 'two' : ''}" style="grid-template-rows:repeat(${Math.ceil(n / 2)},auto)">${rest.map((r, i) => rowHtml(r, i, n)).join('')}</div>
      <div class="podium" style="margin-top:2vh">${pod(p2, 'p2', n * 0.35 + 0.6)}${pod(p1, 'p1', n * 0.35 + 2.2)}${pod(p3, 'p3', n * 0.35)}</div></div>`;
  }

  function slideHtml(sl) {
    if (sl.type === 'intro') return `<div class="slide intro"><img class="intro-logo" src="/public/img/logo.jpg" alt=""><h2>${esc(sl.title)}</h2>
      <p>${sl.nBottles} bouteilles · ${sl.nVoters} dégustateurs · ${sl.nVotes} votes</p></div>`;
    if (sl.type === 'awards') return `<div class="slide"><h2>${esc(sl.title)}</h2><div class="sub">&nbsp;</div>
      <div class="awards">${sl.awards.map((a, i) => `<div class="award" style="animation-delay:${i * 0.9}s">
        <div class="t">${a.icon} ${esc(a.title)}</div><div class="w">${a.winners.length ? a.winners.map(esc).join(' & ') : '—'}</div>
        <div class="d">${esc(a.detail)}</div></div>`).join('')}</div></div>`;
    if (sl.type === 'ranking') return rankingSlide(sl);
    if (sl.type === 'table') return `<div class="slide"><h2>${esc(sl.title)}</h2><div class="sub">${sl.subtitle ? esc(sl.subtitle) : '&nbsp;'}</div>
      <table class="big"><thead><tr>${sl.head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead>
      <tbody>${sl.rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    return '';
  }

  const reveal = d => top(d, 'Révélation') + slideHtml(d.slide) +
    `<div class="pager">${d.slideIndex + 1} / ${d.slideCount}</div>`;

  function soloBar(d) {
    if (!SOLO) return '';
    const nav = d.phase === 'revelation' && d.solo
      ? `<button data-solo="-1" ${d.slideIndex <= 0 ? 'disabled' : ''}>◀</button>
         <span>${d.slideIndex + 1} / ${d.slideCount}</span>
         <button data-solo="1" ${d.slideIndex >= d.slideCount - 1 ? 'disabled' : ''}>▶</button>`
      : `<span>${d.phase === 'revelation' ? 'L’animateur fait défiler les diapos' : 'La révélation n’a pas commencé'}</span>`;
    return `<div class="solo-bar"><a href="/">↩ Mon vote</a>${nav}</div>`;
  }

  const ready = d => top(d, `${d.total} participants`) + `
    <div class="final"><img class="final-logo" src="/public/img/logo.jpg" alt=""><h2>Zou ! La partie commence</h2>
      <p>${d.bottleCount} bouteilles à déguster ${d.open ? 'à découvert' : 'à l’aveugle'}</p>
      <div class="chips" style="justify-content:center;margin-top:2vh">${d.members.map(m => `<span class="chip">${esc(m.name)}</span>`).join('')}</div>
      <p class="muted" style="margin-top:3vh">Que le meilleur gagne… et que la Bonne Mère protège vos papilles.</p></div>`;

  /* ---------------- Rendu ---------------- */
  function render(d) {
    if (d.phase === 'accueil') return welcome(d);
    if (d.phase === 'pret') return ready(d);
    if (d.phase === 'revelation') return reveal(d);
    if (d.phase === 'fin') return finale(d);
    if (d.currentBottle == null) return pauseNoBottle(d);
    return tasting(d);
  }

  async function refresh() {
    const r = await Api.get(ENDPOINT, SOLO ? { slide: soloIndex } : undefined);
    document.getElementById('offline').classList.toggle('hidden', r.status !== 0);
    if (!r.data.ok) return;
    const d = r.data;
    last = d;
    // On ne redessine que si l'affichage change (sinon les animations repartiraient)
    const { now, nextAt, ...visible } = d;
    const key = JSON.stringify(visible) + !!nextAt;
    if (key !== lastKey) { lastKey = key; stage.innerHTML = render(d) + soloBar(d) + (d.demo ? '<div class="demo-badge">🧪 DÉMO</div>' : ''); }
    const demoId = d.demo?.id || null;
    if (demoId !== lastDemo) { LHVC.Charclage.cancel(); lastDemo = demoId; }      // nouvelle scène de démo : on coupe l'annonce en cours
    LHVC.Charclage.update(d.annonces);
    const cd = document.getElementById('cd');
    if (cd && nextAt) cd.textContent = `⏱️ Bouteille suivante dans ${countdown(nextAt, now)}`;
  }

  const poll = poller(refresh, POLL_MS);
  poll.start();

  /* Feuilleter la révélation (téléphone, soirée sans télé) : boutons, flèches du clavier, glissement du doigt */
  function soloGo(delta) {
    if (!SOLO || !last?.solo) return;
    soloIndex = Math.max(0, Math.min((last.slideCount || 1) - 1, last.slideIndex + delta));
    poll.now();
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-solo]'); if (b) soloGo(Number(b.dataset.solo)); });
  let touchX = null;
  document.addEventListener('touchstart', e => { touchX = e.touches[0].clientX; }, { passive: true });
  document.addEventListener('touchend', e => {
    if (touchX == null) return;
    const dx = e.changedTouches[0].clientX - touchX; touchX = null;
    if (Math.abs(dx) > 60) soloGo(dx < 0 ? 1 : -1);
  }, { passive: true });

  /* ---------------- Plein écran & souris ---------------- */
  const toggleFs = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.());
  document.getElementById('fs').addEventListener('click', toggleFs);
  const snd = document.getElementById('snd');
  const paintSnd = () => { snd.textContent = LHVC.Sounds.isOn() ? '🔊 Son' : '🔇 Son'; };
  const toggleSnd = () => { LHVC.Sounds.toggle(); paintSnd(); };
  snd.addEventListener('click', toggleSnd); paintSnd();
  document.addEventListener('keydown', e => {
    if (e.key === 'f' || e.key === 'F') toggleFs();
    if (e.key === 's' || e.key === 'S') toggleSnd();
    if (e.key === 'ArrowRight') soloGo(1);
    if (e.key === 'ArrowLeft') soloGo(-1);
  });
  let idle;
  document.addEventListener('mousemove', () => {
    document.body.classList.remove('idle');
    clearTimeout(idle); idle = setTimeout(() => document.body.classList.add('idle'), 3000);
  });
})();
