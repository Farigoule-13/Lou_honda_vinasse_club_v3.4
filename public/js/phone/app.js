/* =========================================================
 * PHONE APP — Logique du téléphone : inscription, reconnexion,
 * attente → vote → attente, correction de vote, étiquette.
 * ========================================================= */
(() => {
  const POLL_MS = 2000;
  const { createApi, poller, toast, num, fmtNote, countdown } = LHVC.Client;
  const V = Phone.Views;
  const Api = createApi('lhvc_phone_token');
  const Lost = createApi('lhvc_phone_token_perdu');   // session mise de côté si le serveur ne la reconnaît plus
  const root = document.getElementById('app');
  const who = document.getElementById('who');

  let meta = null, data = null, lastKey = null, ticket = null, pendingVote = null;
  const show = (html, keepScroll = false) => { root.innerHTML = html; if (!keepScroll) window.scrollTo(0, 0); };
  const formData = f => Object.fromEntries(new FormData(f).entries());
  const sheet = html => { closeSheet(); document.body.insertAdjacentHTML('beforeend', html); };
  const closeSheet = () => document.querySelectorAll('[data-sheet]').forEach(el => el.remove());

  /* ---------------- Rafraîchissement ---------------- */
  const poll = poller(() => refresh(false), POLL_MS);

  function goHome(notice, keepLost = false) {
    poll.stop();
    if (keepLost && Api.getToken()) { Lost.setToken(Api.getToken()); lostWatch.start(); }
    Api.clearToken(); data = null; lastKey = null;
    who.classList.add('hidden');
    show(V.home(meta, notice));
  }

  /* Si la partie est restaurée par l'animateur (après une fausse manip ou un plantage),
     l'ancienne session redevient valide : le téléphone se reconnecte tout seul. */
  const lostWatch = poller(async () => {
    if (!Lost.hasToken() || Api.hasToken()) return lostWatch.stop();
    const r = await Lost.get('/api/me');
    if (r.status === 200) {
      Api.setToken(Lost.getToken()); Lost.clearToken(); lostWatch.stop();
      toast('Partie restaurée : te revoilà 👋', 'ok');
      await refresh(true); poll.start();
    }
  }, 4000);

  async function refresh(force) {
    const r = await Api.get('/api/me');
    document.body.classList.toggle('offline', r.status === 0);
    if (r.status === 401) return goHome('Tu as été déconnecté. Reconnecte-toi avec ton prénom et ton code.', true);
    if (!r.data.ok) return;
    data = r.data;
    who.classList.remove('hidden');
    who.querySelector('span').innerHTML = V.topWho(data);
    // On ne redessine QUE si la situation change : sinon on effacerait la saisie en cours
    const key = [data.phase, data.currentBottle, data.hasVoted, data.hasLabelVoted, data.revealed, data.me.shieldsLeft, data.locked,
                 data.noSkill, data.sansTele, data.news.length,
                 data.open, data.bottle?.sealed, data.journal?.length, data.hasPitchVoted, data.me.defisLeft, data.bottleList?.length].join('|');
    if (force || key !== lastKey) { lastKey = key; renderMain(); }
    updateLive();
  }

  function renderMain() {
    const d = data;
    if (d.open) {                                               // v2.7 : tout à découvert
      const keepScroll = sameScreen === lastScreen(d);
      show(Phone.Open.render(d, meta), keepScroll);
      sameScreen = lastScreen(d);
      return;
    }
    let html;
    if (d.revealed) html = V.revealed(d);
    else if (d.phase === 'fin' && d.hasVoted) html = V.finished(d) + V.voted(d, meta);
    else if (d.currentBottle == null) html = V.waiting(d);
    else if (d.hasVoted) html = V.voted(d, meta);
    else html = V.vote(d, meta);
    if (!d.hasLabelVoted && !d.revealed && d.bottleNums.length > 1) html += V.label(d, d.phase === 'fin');
    // Journal des charclages : les annonces pas encore lues sur ce téléphone sont mises en avant
    const seen = Math.min(newsSeen(), d.news.length);
    html += V.news(d, seen);
    const keepScroll = sameScreen === lastScreen(d);
    show(html, keepScroll);
    sameScreen = lastScreen(d);
    if (d.news.length > seen) {
      toast('📣 Du nouveau au charclage !', 'ok');
      try { localStorage.setItem(NEWS_KEY, String(d.news.length)); } catch { /* navigation privée */ }
    } else if (d.news.length < newsSeen()) {                     // nouvelle partie : le compteur repart
      try { localStorage.setItem(NEWS_KEY, String(d.news.length)); } catch { /* idem */ }
    }
  }
  const NEWS_KEY = 'lhvc_phone_nouvelles_lues';
  const newsSeen = () => { try { return Number(localStorage.getItem(NEWS_KEY)) || 0; } catch { return 0; } };
  let sameScreen = null;
  const lastScreen = d => [d.phase, d.currentBottle, d.hasVoted, d.revealed].join('|');

  /* Mises à jour légères sans redessiner (compteurs, compte à rebours) */
  function updateLive() {
    const p = document.getElementById('progress');
    if (p) p.textContent = V.progress(data);
    const c = document.getElementById('countdown');
    if (c) {
      const t = countdown(data.nextAt, data.now);
      c.classList.toggle('hidden', !t);
      if (t) c.textContent = `⏱️ Bouteille suivante dans ${t}`;
    }
  }

  /* ---------------- Formulaires ---------------- */
  const handlers = {
    async 'f-register'(f) {
      const d = formData(f);
      if (!d.name?.trim()) return toast('Indique ton prénom.', 'error');
      if (!d.color || !d.favColor) return toast('Choisis la couleur de ta bouteille et ta couleur préférée.', 'error');
      if (meta.anonMode === 'manuel' && !/^\d+$/.test(d.bottleNum || '')) return toast('Tape le numéro pioché.', 'error');
      if (Number.isNaN(num(d.price)) || Number.isNaN(num(d.degree))) return toast('Prix et degré : des nombres (ex : 7,50 et 13).', 'error');
      if (!/^\d{4}$/.test(d.pin || '')) return toast('Le code secret fait 4 chiffres.', 'error');
      if (d.pin !== d.pin2) return toast('Les deux codes ne correspondent pas.', 'error');
      const body = { ...d, ticket: ticket?.token };
      delete body.pin2;
      const btn = f.querySelector('[type=submit]'); btn.disabled = true;
      const r = await Api.post('/api/register', body);
      btn.disabled = false;
      if (!r.data.ok) return toast(r.data.error, 'error');
      Api.setToken(r.data.token); Lost.clearToken();
      history.replaceState(null, '', '/');              // un rechargement ne réutilise pas le ticket
      ticket = null;
      show(V.secret({ ...r.data, name: d.name.trim() }));
    },

    async 'f-login'(f) {
      const d = formData(f);
      const r = await Api.post('/api/login', d);
      if (!r.data.ok) return toast(r.data.error, 'error');
      Api.setToken(r.data.token); Lost.clearToken();
      if (r.data.claimed) toast('Nouveau code enregistré 👍', 'ok');
      await refresh(true); poll.start();
    },

    'f-vote'(f) {
      const d = formData(f);
      if (data.open) {
        const v = { bottleNum: data.currentBottle, note: num(d.note), mot: (d.mot || '').trim(), defi: !!d.defi };
        if (Phone.Open.isExtreme(v.note, meta) && !v.mot) {
          f.mot.focus();
          return toast(`Une note de ${meta.extremeLow} ou moins (ou ${meta.extremeHigh} ou plus), ça s'explique : écris un mot.`, 'error', 4500);
        }
        pendingVote = v;
        return sheet(Phone.Open.confirmSheet(v, meta, data.bottle));
      }
      if (data.currentHC) {                                       // 🫧 hors concours : juste une note
        pendingVote = { bottleNum: data.currentBottle, note: num(d.note), degreeGuess: NaN, priceGuess: NaN };
        return sheet(V.confirmSheet(pendingVote, meta, data.currentBottle));
      }
      const v = {
        bottleNum: data.currentBottle, note: num(d.note),
        degreeGuess: num(d.degreeGuess), priceGuess: num(d.priceGuess), skill: d.skill || '',
        ...(d.champGuess ? { champGuess: d.champGuess } : {}),
      };
      if (Number.isNaN(v.degreeGuess)) return toast('Estime le degré (ex : 13).', 'error');
      if (Number.isNaN(v.priceGuess)) return toast('Estime le prix (ex : 7,50).', 'error');
      const opt = f.skill?.selectedOptions[0];
      v.skillLabel = v.skill && opt ? opt.textContent.trim() : 'Aucune';
      pendingVote = v;
      sheet(V.confirmSheet(v, meta, data.currentBottle));
    },

    async 'f-bottle'(f) {
      const d = formData(f);
      if (Number.isNaN(num(d.price)) || Number.isNaN(num(d.degree))) return toast('Prix et degré : des nombres (ex : 7,50 et 13).', 'error');
      const r = await Api.post('/api/bottle', d);
      if (!r.data.ok) return toast(r.data.error, 'error');
      closeSheet();
      toast('Bouteille corrigée 👍', 'ok');
      refresh(true);
    },

    async 'f-pitch'(f) {
      const n = Number(formData(f).bottleNum);
      if (!n) return toast('Choisis une bouteille.', 'error');
      const r = await Api.post('/api/pitch', { bottleNum: n });
      if (!r.data.ok) return toast(r.data.error, 'error');
      toast('Vote pitch enregistré 🎤', 'ok');
      refresh(true);
    },

    async 'f-label'(f) {
      const n = Number(formData(f).bottleNum);
      if (!n) return toast('Choisis une bouteille.', 'error');
      const r = await Api.post('/api/label', { bottleNum: n });
      if (!r.data.ok) return toast(r.data.error, 'error');
      toast('Vote étiquette enregistré 🏷️', 'ok');
      refresh(true);
    },
  };

  const actions = {
    reload: () => location.reload(),
    async joined() { await refresh(true); poll.start(); },
    close: closeSheet,
    'close-sheet': closeSheet,
    async 'confirm-vote'(btn) {
      btn.disabled = true;                                        // évite le double envoi
      const { skillLabel, ...body } = pendingVote;
      const r = await Api.post('/api/vote', body);
      closeSheet();
      if (!r.data.ok) { toast(r.data.error, 'error'); return refresh(true); }
      toast(body.defi ? 'Vote et défi enregistrés ⚔️' : 'Vote enregistré 🤫', 'ok');
      refresh(true);
    },
    async retract() {
      if (!confirm('Annuler ton vote pour le refaire ?')) return;
      const r = await Api.post('/api/vote/retract', { bottleNum: data.currentBottle });
      if (!r.data.ok) toast(r.data.error, 'error');
      refresh(true);
    },
    menu() {
      sheet(V.menuSheet(data));
      const n = document.querySelector('[data-my-num]');
      if (n && data) n.textContent = data.me.bottleNum;
    },
    'fix-bottle'() {
      if (!data?.myBottle) return;
      sheet(V.fixBottle(meta, data.myBottle));
      const sel = document.querySelector('#f-bottle [name=location]');
      if (sel) sel.value = data.myBottle.locationKey || '';
    },
    async logout() {
      if (!confirm('Te déconnecter ? Tu pourras revenir avec ton prénom et ton code.')) return;
      closeSheet();
      await Api.post('/api/logout');
      Lost.clearToken();
      goHome();
    },
  };

  /* ---------------- Événements (posés une seule fois) ---------------- */
  document.addEventListener('submit', async e => {
    e.preventDefault();
    const h = handlers[e.target.id];
    if (h) await h(e.target);
  });

  document.addEventListener('click', async e => {
    const go = e.target.closest('[data-go]');
    if (go) {
      const v = go.dataset.go;
      return show(v === 'register' ? V.register(meta, ticket) : v === 'login' ? V.login(meta) : V.home(meta));
    }
    const a = e.target.closest('[data-action]');
    if (a && actions[a.dataset.action]) return actions[a.dataset.action](a);
    if (e.target.matches('[data-sheet]')) return closeSheet();        // clic à côté de la feuille

    // − / + sur la note
    const nb = e.target.closest('[data-note]');
    if (nb) {
      const r = document.querySelector('input[name=note]');
      r.value = Math.min(+r.max, Math.max(+r.min, +r.value + Number(nb.dataset.note) * +r.step));
      r.dispatchEvent(new Event('input', { bubbles: true }));
    }
    // − / + sur le degré et le prix
    const sb = e.target.closest('[data-step-dir]');
    if (sb) {
      const box = sb.closest('.stepper'), input = box.querySelector('input');
      const step = +box.dataset.step, cur = num(input.value);
      const next = Number.isNaN(cur) ? +box.dataset.start : Math.max(0, cur + Number(sb.dataset.stepDir) * step);
      input.value = String(Math.round(next * 100) / 100).replace('.', ',');
    }
  });

  document.addEventListener('input', e => {
    if (e.target.name === 'note') {
      document.getElementById('note-out').textContent = fmtNote(+e.target.value);
      document.getElementById('note-mood').textContent = V.mood(+e.target.value, meta.note.max);
      const h = document.getElementById('mot-hint');            // à découvert : note extrême → un mot est demandé
      if (h) {
        const x = Phone.Open.isExtreme(+e.target.value, meta);
        h.classList.toggle('need', x);
        h.textContent = x ? '(obligatoire : note extrême, explique-la)' : `(facultatif · obligatoire pour une note ≤ ${meta.extremeLow} ou ≥ ${meta.extremeHigh})`;
      }
    }
  });

  document.addEventListener('change', e => {
    if (e.target.name === 'location')
      document.getElementById('custom-coords')?.classList.toggle('hidden', e.target.value !== 'custom');
  });

  /* Maintenir le doigt pour voir son numéro */
  const holdOn = e => { const h = e.target.closest('[data-hold]'); if (h) { h.classList.add('on'); e.preventDefault(); } };
  const holdOff = () => document.querySelectorAll('[data-hold].on').forEach(h => h.classList.remove('on'));
  document.addEventListener('pointerdown', holdOn);
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => document.addEventListener(ev, holdOff));
  document.addEventListener('contextmenu', e => { if (e.target.closest('[data-hold]')) e.preventDefault(); });

  // Téléphone qui sort de veille : mise à jour immédiate
  document.addEventListener('visibilitychange', () => { if (!document.hidden && Api.hasToken() && data) refresh(false); });

  /* ---------------- Démarrage ---------------- */
  async function start() {
    show(V.loading());
    const r = await Api.get('/api/meta');
    if (!r.data.ok) return show(V.serverDown());
    meta = r.data;

    const m = location.pathname.match(/^\/t\/([A-Za-z0-9]+)$/);   // ticket scanné ?
    if (Api.hasToken()) {
      const me = await Api.get('/api/me');
      if (me.status === 200) { await refresh(true); return poll.start(); }
      Api.clearToken();
    }
    if (m) {
      const t = await Api.get('/api/ticket', { t: m[1] });
      if (!t.data.ok) return show(V.home(meta, t.data.error));
      if (t.data.used) return show(V.home(meta, `Le ticket n°${t.data.num} a déjà servi. Si c'est le tien, reconnecte-toi.`));
      ticket = { token: m[1], num: t.data.num };
      return show(V.register(meta, ticket));
    }
    if (Lost.hasToken()) lostWatch.start();
    show(V.home(meta));
  }
  start();
})();
