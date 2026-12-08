/* =========================================================
 * SITE DU CLUB — Lou Honda Vinasse Club (GitHub Pages)
 * Libre accès, sans compte : cépages, régions, appellations,
 * notions de base, domaines du SAVIM, quiz, calculateur de
 * bonus, règles… et l'onglet 🎮 Jouer pour rejoindre la
 * soirée (le jeu tourne sur le téléphone de l'hôte).
 * Un seul fichier, aucune dépendance. Navigation par #/…
 * ========================================================= */
(() => {
  const F = window.LHVC_SALON.Fiches;
  const DB = window.LHVC_SALON.DB;
  const M = window.LHVC_SITE;                                  // vins du monde + cépages étrangers (data/monde.js)
  const C = LHVC.Config, Sc = LHVC.Scoring, Geo = LHVC.Geo;
  const app = document.getElementById('app');
  /* Le même site est publié sur GitHub Pages ET servi par le jeu (adresse /club/ du téléphone ou du PC de l'hôte).
     Servi par le jeu, il le sait (réponse de /api/meta) : l'onglet Jouer mène alors directement au vote. */
  let LOCAL = null;                                            // null : pas encore su · false : en ligne · objet : infos du jeu
  /* Publié sur GitHub Pages (pseudo.github.io/depot/) : on en déduit l'adresse du dépôt, pour télécharger ou adapter le jeu */
  const REPO = (() => {
    const m = location.hostname.match(/^([\w-]+)\.github\.io$/i), dep = location.pathname.split('/')[1];
    if (!m) return null;
    const url = `https://github.com/${m[1]}/${dep || `${m[1]}.github.io`}`;
    return { url, zip: `${url}/archive/refs/heads/main.zip` };
  })();
  const MODES = { decouvert: '🍾 tout à découvert', tirage: '🎲 à l’aveugle', tickets: '🎲 à l’aveugle (tickets)', manuel: '🎲 à l’aveugle' };

  /* ---------- Outils ---------- */
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, "'");
  const fmt = (x, d = 2) => (x == null || Number.isNaN(x) ? '—' : Number(x).toFixed(d).replace('.', ','));
  const signed = x => (x > 0 ? '+' : x < 0 ? '−' : '') + fmt(Math.abs(x));
  const shuffle = a => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const store = {
    get(k, d = null) { try { const v = localStorage.getItem('lhvc_site_' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem('lhvc_site_' + k, JSON.stringify(v)); } catch { /* navigation privée */ } },
  };
  let toastT;
  function toast(msg, kind = '') {
    const t = document.getElementById('toast');
    t.textContent = msg; t.className = `toast show ${kind}`;
    clearTimeout(toastT); toastT = setTimeout(() => { t.className = 'toast'; }, 3200);
  }
  const COUL = { rouge: '🍷 rouge', blanc: '🥂 blanc', rose: '🌸 rosé', orange: '🟠 orange' };
  const tagC = c => `<span class="tag ${esc(c)}">${COUL[c] || esc(c)}</span>`;
  const link = (href, txt) => `<a class="tag" href="#/${href}">${txt}</a>`;

  /* ---------- Index des données (liens croisés) ---------- */
  const CEP = Object.entries({ ...F.CEPAGES, ...M.CEPAGES_PLUS }).map(([id, c]) => ({ id, ...c })).sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));
  const PLUS_RE = Object.entries(M.CEPAGES_PLUS).map(([id, c]) => [new RegExp(`\\b(${c.alias.join('|')})\\b`, 'i'), id]);
  /* Cépages cités dans un texte : ceux des fiches du SAVIM + les cépages étrangers du site */
  const cepIdsOf = text => [...F.cepageIds(text), ...PLUS_RE.filter(([re]) => re.test(String(text || ''))).map(([, id]) => id)]
    .filter((id, i, a) => a.indexOf(id) === i);
  const PAYS = M.PAYS;
  const GD = M.DOMAINES, GLO = M.GLOSSAIRE, PLATS = M.PLATS, FROM = M.FROMAGES;   // data/savoirs.js
  const gdOf = ({ region, pays, cep }) => GD.filter(d => (region && d.region === region) || (pays && d.pays === pays) || (cep && (d.cepages || []).includes(cep)));
  const gdWhere = d => (d.region ? REG.find(r => r.nom === d.region) : null) || (d.pays ? PAYS.find(p => p.id === d.pays) : null);
  const gdTags = list => list.map(d => link(`grand-domaine/${d.id}`, `🏰 ${esc(d.nom)}`)).join(' ');
  const paysOfCep = id => PAYS.filter(p => p.cepages.includes(id));
  const REG = Object.entries(F.REGIONS).map(([nom, r]) => ({ nom, ...r }));
  const APP = F.APPELLATIONS.map(([nom, cepages, fait], i) => ({ i, nom, cepages, fait, cepIds: cepIdsOf(cepages) }))
    .sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));
  const EXP = DB.exposants;
  const VINS = EXP.flatMap(e => e.vins.map(v => ({ ...v, dom: e, cepIds: cepIdsOf(v.cepages) })));
  const appByName = n => APP.find(a => a.nom === n);
  const regionsOfCep = id => REG.filter(r => (r.cepages || []).includes(id));
  const appsOfCep = id => APP.filter(a => a.cepIds.includes(id));
  const vinsOfCep = id => VINS.filter(v => v.cepIds.includes(id));
  const domsOfRegion = nom => EXP.filter(e => e.region === nom);
  const appsOfRegion = nom => {                       // appellations citées par les domaines de la région
    const txt = domsOfRegion(nom).map(e => [e.appellations, ...e.vins.map(v => v.appellation)].join(' ')).join(' | ');
    return F.appellationsFor(txt).map(a => appByName(a.nom)).filter(Boolean);
  };
  const domsOfApp = a => EXP.filter(e => norm([e.appellations, ...e.vins.map(v => v.appellation)].join(' ')).includes(norm(a.nom)));
  const slug = s => encodeURIComponent(s);

  /* ---------- Vues ---------- */
  const crumbs = (...parts) => `<p class="crumbs">${parts.map(([h, t]) => (h ? `<a href="#/${h}">${esc(t)}</a>` : esc(t))).join(' › ')}</p>`;

  /* 🏠 Accueil */
  function home() {
    const c = CEP[Math.floor(Date.now() / 864e5) % CEP.length];          // le cépage du jour (change chaque jour)
    const n = F.NOTIONS[Math.floor(Date.now() / 864e5) % F.NOTIONS.length];
    const best = store.get('quiz_best');
    return `
      <div class="hero">
        <img src="img/logo.jpg" alt="Logo du club">
        <h2>Lou Honda Vinasse Club</h2>
        <p class="lead">Le club de dégustation des charcleurs distingués. Chacun apporte une bouteille, on goûte, on note, on rigole… et on apprend.</p>
      </div>
      ${LOCAL ? `<a class="big-play" href="/">🍷 Aller voter</a>` : `<a class="big-play" href="#/jouer">🎮 Rejoindre la soirée</a>`}
      <div class="search"><input id="q" type="search" placeholder="🔎 Chercher un cépage, une région, une appellation, un domaine…" autocomplete="off"></div>
      <div id="results"></div>
      <div id="home-rest">
        <div class="card daily">
          <h2>🍇 Le cépage du jour : ${esc(c.nom)}</h2>
          ${tagC(c.c)}
          <p>${esc(c.gout)}</p>
          <p class="hint">${esc(c.ou)}</p>
          <a class="btn btn-ghost btn-small" href="#/cepage/${c.id}">Voir la fiche →</a>
        </div>
        <div class="card"><h2>${esc(n.titre)}</h2><p>${esc(n.txt)}</p></div>
        <div class="grid">
          <a class="tile big" href="#/cepages"><span class="em">🍇</span><strong>${CEP.length} cépages</strong><small>Goût, terroirs, anecdotes</small></a>
          <a class="tile big" href="#/regions"><span class="em">🗺️</span><strong>${REG.length} régions</strong><small>De l'Alsace au reste du monde</small></a>
          <a class="tile big" href="#/monde"><span class="em">🌍</span><strong>Vins du monde</strong><small>${PAYS.length} fiches : Géorgie, Argentine, Chili…</small></a>
          <a class="tile big" href="#/appellations"><span class="em">🏷️</span><strong>${APP.length} appellations</strong><small>Ce qu'il y a dans la bouteille</small></a>
          <a class="tile big" href="#/bases"><span class="em">📖</span><strong>Les bases</strong><small>Déguster, lire une étiquette…</small></a>
          <a class="tile big" href="#/grands-domaines"><span class="em">🏆</span><strong>Grands domaines</strong><small>Pétrus, Yquem, la Romanée-Conti…</small></a>
          <a class="tile big" href="#/table"><span class="em">🍽️</span><strong>À table</strong><small>Quel vin avec quel plat ?</small></a>
          <a class="tile big" href="#/bulles"><span class="em">🫧</span><strong>Les bulles</strong><small>Champagne, crémant, prosecco…</small></a>
          <a class="tile big" href="#/rose"><span class="em">🌸</span><strong>Le rosé</strong><small>De la Provence à Tavel</small></a>
          <a class="tile big" href="#/sans-alcool"><span class="em">🧃</span><strong>Sans alcool</strong><small>Pour Sam et les autres</small></a>
          <a class="tile big" href="#/domaines"><span class="em">🎪</span><strong>${EXP.length} domaines du SAVIM</strong><small>Les exposants 2026</small></a>
          <a class="tile big" href="#/quiz"><span class="em">🎓</span><strong>Le quiz</strong><small>${best != null ? `Ton record : ${best} / 10` : 'Teste-toi avant la soirée'}</small></a>
          <a class="tile big" href="#/bouteille"><span class="em">🧮</span><strong>Ma bouteille</strong><small>Calcule tes bonus avant d'acheter</small></a>
          <a class="tile big" href="#/regles"><span class="em">📜</span><strong>Les règles</strong><small>Bonus, malus, défis, trophées</small></a>
        </div>
      </div>`;
  }
  function homeSearch(q) {
    const out = document.getElementById('results'), rest = document.getElementById('home-rest');
    const s = norm(q.trim());
    rest.classList.toggle('hidden', s.length >= 2);
    if (s.length < 2) { out.innerHTML = ''; return; }
    const hit = (...xs) => xs.some(x => norm(x).includes(s));
    const R = [
      ...CEP.filter(c => hit(c.nom, c.ou, c.gout)).map(c => [`cepage/${c.id}`, `🍇 ${c.nom}`, c.ou]),
      ...REG.filter(r => hit(r.nom, r.resume)).map(r => [`region/${slug(r.nom)}`, `${r.emoji} ${r.nom}`, r.resume]),
      ...PAYS.filter(p => hit(p.nom, p.resume, ...p.faits, ...p.regions.flat())).map(p => [`pays/${p.id}`, `${p.flag} ${p.nom}`, p.resume]),
      ...APP.filter(a => hit(a.nom, a.cepages)).map(a => [`appellation/${a.i}`, `🏷️ ${a.nom}`, a.cepages]),
      ...GD.filter(d => hit(d.nom, d.lieu, d.style, ...d.faits)).map(d => [`grand-domaine/${d.id}`, `🏆 ${d.nom}`, `${d.lieu} · ${d.style}`]),
      ...PLATS.filter(x => hit(x.plat, x.vin)).map(x => ['table', `${x.em} ${x.plat}`, `🍷 ${x.vin}`]),
      ...FROM.filter(x => hit(x.nom, x.vin)).map(x => ['table', `🧀 ${x.nom}`, `🍷 ${x.vin}`]),
      ...GLO.filter(([m, d]) => hit(m, d)).map(([m, d]) => ['vocabulaire', `🗣️ ${m}`, d]),
      ...[...M.BULLES.methodes.map(x => [x.titre, x.txt]), ...M.BULLES.cremants.map(([n, t]) => [`🥂 ${n}`, t]), ...M.BULLES.champagne.map(([n, t]) => [`🍾 ${n}`, t]),
        ...M.BULLES.ailleurs.map(x => [`${x.flag} ${x.nom}`, x.txt])].filter(([t, d]) => hit(t, d)).map(([t, d]) => ['bulles', t, d]),
      ...[...M.ROSE.faire, ...M.ROSE.styles.map(x => [`🌸 ${x.nom}`, x.txt]), ...M.ROSE.monde.map(x => [`${x.flag} ${x.nom}`, x.txt]),
        ...M.ROSE.couleurs.map(([n, d]) => [`🎨 ${n}`, d]), ...M.ROSE.idees].filter(([t, d]) => hit(t, d)).map(([t, d]) => ['rose', t, d]),
      ...[...M.SANS_ALCOOL.regles, ...M.SANS_ALCOOL.methodes, ...M.SANS_ALCOOL.gout, ...M.SANS_ALCOOL.ailleurs, ...M.SANS_ALCOOL.petitsDegres]
        .filter(([t, d]) => hit(t, d)).map(([t, d]) => ['sans-alcool', `🧃 ${t.replace(/^\S+ /, '')}`, d]),
      ...M.CLASSEMENTS.filter(c => hit(c.titre, c.txt)).map(c => ['classements', c.titre, c.txt]),
      ...M.DEFAUTS.filter(c => hit(c.nom, c.signe, c.cause)).map(c => ['defauts', c.nom, c.signe]),
      ...EXP.filter(e => hit(e.nom, e.village, e.appellations)).map(e => [`domaine/${e.id}`, `🎪 ${e.nom}`, `SAVIM · ${e.village} · ${e.region}`]),
      ...VINS.filter(v => hit(v.nom, v.appellation, v.cepages)).map(v => [`domaine/${v.dom.id}`, `🍾 ${v.nom}`, `${v.dom.nom}${v.appellation ? ' · ' + v.appellation : ''}`]),
    ];
    out.innerHTML = `<p class="count">${R.length} résultat${R.length > 1 ? 's' : ''}</p>
      <ul class="rows card">${R.slice(0, 60).map(([h, t, sub]) => `<li><a href="#/${h}"><strong>${esc(t)}</strong><small>${esc(sub || '')}</small></a></li>`).join('')
      || '<li class="hint">Rien trouvé. Essaie un autre mot (sans accent, ça marche aussi).</li>'}</ul>`;
  }

  /* 📚 Apprendre (le sommaire) */
  const tile = (h, em, t, sub) => `<a class="tile big" href="#/${h}"><span class="em">${em}</span><strong>${t}</strong><small>${sub}</small></a>`;
  const learn = () => `
    <h2 class="page">📚 Apprendre</h2>
    <p class="lead">Tout ce qu'il faut pour briller en soirée sans être œnologue.</p>
    <h3>🍇 Les fondamentaux</h3>
    <div class="grid">
      ${tile('bases', '📖', 'Les bases', `${F.NOTIONS.length + EXTRA.length} notions`)}
      ${tile('cepages', '🍇', 'Cépages', `${CEP.length} fiches`)}
      ${tile('regions', '🗺️', 'Régions de France', `${REG.length} fiches`)}
      ${tile('monde', '🌍', 'Vins du monde', `${PAYS.length} pays et vignobles`)}
      ${tile('appellations', '🏷️', 'Appellations', `${APP.length} fiches`)}
      ${tile('bulles', '🫧', 'Les bulles', 'Champagne, crémants, prosecco…')}
      ${tile('rose', '🌸', 'Le rosé', 'Comment on le fait, ses styles')}
      ${tile('sans-alcool', '🧃', 'Sans alcool', 'Vins désalcoolisés, petits degrés')}
      ${tile('vocabulaire', '🗣️', 'Le vocabulaire', `${GLO.length} mots pour en parler`)}
    </div>
    <h3>🏆 Pour aller plus loin</h3>
    <div class="grid">
      ${tile('grands-domaines', '🏰', 'Grands domaines', `${GD.length} noms mythiques`)}
      ${tile('classements', '🏅', 'Les classements', '1855, Bourgogne, Champagne…')}
      ${tile('histoire', '📜', 'Une histoire du vin', 'De la Géorgie à Marseille')}
      ${tile('defauts', '🤢', 'Les défauts du vin', 'Bouchonné, oxydé… que faire ?')}
      ${tile('service', '🍾', 'Service & cave', 'Ordre, carafe, garde')}
    </div>
    <h3>🍽️ À table</h3>
    <div class="grid">
      ${tile('table', '🍽️', 'Les accords', `${PLATS.length} plats, ${FROM.length} fromages`)}
    </div>
    <h3>🎪 Le SAVIM et le quiz</h3>
    <div class="grid">
      ${tile('domaines', '🏰', 'Domaines du SAVIM', `${EXP.length} domaines · ${VINS.length} cuvées`)}
      ${tile('quiz', '🎓', 'Quiz', '10 questions au hasard')}
    </div>`;

  /* 🍇 Cépages */
  let cepFilter = 'tous';
  function cepages() {
    return `${crumbs(['apprendre', 'Apprendre'], [null, 'Cépages'])}
      <h2 class="page">🍇 Les cépages</h2>
      <div class="search"><input id="q" type="search" placeholder="🔎 Nom, arôme (« poivre », « agrumes »), région…" autocomplete="off">
        <div class="filters">${['tous', 'rouge', 'blanc'].map(f => `<button data-cf="${f}" class="${cepFilter === f ? 'on' : ''}">${f === 'tous' ? 'Tous' : COUL[f]}</button>`).join('')}</div></div>
      <p class="count" id="count"></p><div class="grid" id="list"></div>`;
  }
  function cepList(q = '') {
    const s = norm(q);
    const L = CEP.filter(c => (cepFilter === 'tous' || c.c === cepFilter) && (!s || norm(`${c.nom} ${c.gout} ${c.ou}`).includes(s)));
    document.getElementById('count').textContent = `${L.length} cépage${L.length > 1 ? 's' : ''}`;
    document.getElementById('list').innerHTML = L.map(c =>
      `<a class="tile ${c.c}" href="#/cepage/${c.id}"><strong>${esc(c.nom)}</strong><small>${esc(c.gout)}</small></a>`).join('');
  }
  function cepage(id) {
    const c = CEP.find(x => x.id === id);
    if (!c) return notFound();
    const regs = regionsOfCep(id), apps = appsOfCep(id), vins = vinsOfCep(id);
    return `${crumbs(['apprendre', 'Apprendre'], ['cepages', 'Cépages'], [null, c.nom])}
      <div class="card">
        <div class="fiche-head"><span class="em">🍇</span><div><h2>${esc(c.nom)}</h2>${tagC(c.c)}</div></div>
        <dl class="facts">
          <dt>👃 Au nez, en bouche</dt><dd>${esc(c.gout)}</dd>
          <dt>📍 Où on le trouve</dt><dd>${esc(c.ou)}</dd>
        </dl>
        ${c.fun ? `<div class="fun">💡 ${esc(c.fun)}</div>` : ''}
        ${regs.length ? `<h3>🗺️ Régions</h3><p>${regs.map(r => link(`region/${slug(r.nom)}`, `${r.emoji} ${esc(r.nom)}`)).join(' ')}</p>` : ''}
        ${paysOfCep(id).length ? `<h3>🌍 Dans le monde</h3><p>${paysOfCep(id).map(p => link(`pays/${p.id}`, `${p.flag} ${esc(p.nom)}`)).join(' ')}</p>` : ''}
        ${apps.length ? `<h3>🏷️ Appellations où il compte</h3><p>${apps.map(a => link(`appellation/${a.i}`, esc(a.nom))).join(' ')}</p>` : ''}
        ${gdOf({ cep: id }).length ? `<h3>🏆 Grands domaines</h3><p>${gdTags(gdOf({ cep: id }))}</p>` : ''}
      </div>
      ${vins.length ? `<div class="card"><h2>🍾 À goûter : ${vins.length} cuvée${vins.length > 1 ? 's' : ''} du SAVIM</h2>
        <ul class="rows">${vins.slice(0, 25).map(v => `<li><a href="#/domaine/${v.dom.id}"><strong>${esc(v.nom)}</strong>
          <small>${esc(v.dom.nom)}${v.appellation ? ' · ' + esc(v.appellation) : ''}${v.millesime ? ' · ' + v.millesime : ''}</small></a></li>`).join('')}</ul></div>` : ''}
      ${quizLink()}`;
  }

  /* 🗺️ Régions */
  const regions = () => `${crumbs(['apprendre', 'Apprendre'], [null, 'Régions'])}
    <h2 class="page">🗺️ Les régions</h2>
    <div class="grid">${REG.map(r => `<a class="tile" href="#/region/${slug(r.nom)}"><span class="em">${r.emoji}</span>
      <strong>${esc(r.nom)}</strong><small>${esc(r.resume)}</small></a>`).join('')}</div>`;
  function region(nom) {
    const r = REG.find(x => x.nom === nom);
    if (!r) return notFound();
    const ceps = (r.cepages || []).map(id => CEP.find(c => c.id === id)).filter(Boolean);
    const apps = appsOfRegion(r.nom), doms = domsOfRegion(r.nom);
    return `${crumbs(['apprendre', 'Apprendre'], ['regions', 'Régions'], [null, r.nom])}
      <div class="card">
        <div class="fiche-head"><span class="em">${r.emoji}</span><h2>${esc(r.nom)}</h2></div>
        <p class="lead">${esc(r.resume)}</p>
        ${(r.faits || []).map(f => `<div class="fun">💡 ${esc(f)}</div>`).join('')}
        ${ceps.length ? `<h3>🍇 Ses cépages</h3><p>${ceps.map(c => link(`cepage/${c.id}`, esc(c.nom))).join(' ')}</p>` : ''}
        ${r.nom === 'Monde' ? `<a class="btn btn-gold btn-block" href="#/monde">🌍 Les fiches pays : Géorgie, Argentine, Chili…</a>` : ''}
        ${gdOf({ region: r.nom }).length ? `<h3>🏆 Grands domaines</h3><p>${gdTags(gdOf({ region: r.nom }))}</p>` : ''}
        ${PLATS.filter(x => x.region === r.nom).length ? `<h3>🍽️ À table</h3><ul class="list">${PLATS.filter(x => x.region === r.nom)
          .map(x => `<li><span>${x.em} <strong>${esc(x.plat)}</strong> · <span class="hint">${esc(x.vin)}</span></span></li>`).join('')}</ul>` : ''}
        ${apps.length ? `<h3>🏷️ Appellations</h3><p>${apps.map(a => link(`appellation/${a.i}`, esc(a.nom))).join(' ')}</p>` : ''}
      </div>
      ${doms.length ? `<div class="card"><h2>🏰 ${doms.length} domaine${doms.length > 1 ? 's' : ''} venu${doms.length > 1 ? 's' : ''} au SAVIM</h2>
        <ul class="rows">${doms.map(e => `<li><a href="#/domaine/${e.id}"><strong>${esc(e.nom)}</strong>
          <small>${esc(e.village)}${e.vins.length ? ` · ${e.vins.length} cuvée(s)` : ''}</small></a></li>`).join('')}</ul></div>` : ''}`;
  }

  /* 🏷️ Appellations */
  const appellations = () => `${crumbs(['apprendre', 'Apprendre'], [null, 'Appellations'])}
    <h2 class="page">🏷️ Les appellations</h2>
    <div class="search"><input id="q" type="search" placeholder="🔎 Appellation ou cépage…" autocomplete="off"></div>
    <p class="count" id="count"></p><ul class="rows card" id="list"></ul>`;
  function appList(q = '') {
    const s = norm(q);
    const L = APP.filter(a => !s || norm(`${a.nom} ${a.cepages} ${a.fait}`).includes(s));
    document.getElementById('count').textContent = `${L.length} appellation${L.length > 1 ? 's' : ''}`;
    document.getElementById('list').innerHTML = L.map(a => `<li><a href="#/appellation/${a.i}"><strong>${esc(a.nom)}</strong><small>${esc(a.cepages)}</small></a></li>`).join('');
  }
  function appellation(i) {
    const a = APP.find(x => x.i === Number(i));
    if (!a) return notFound();
    const ceps = a.cepIds.map(id => CEP.find(c => c.id === id)).filter(Boolean), doms = domsOfApp(a);
    return `${crumbs(['apprendre', 'Apprendre'], ['appellations', 'Appellations'], [null, a.nom])}
      <div class="card">
        <div class="fiche-head"><span class="em">🏷️</span><h2>${esc(a.nom)}</h2></div>
        <dl class="facts"><dt>🍇 Cépages</dt><dd>${esc(a.cepages)}</dd></dl>
        <div class="fun">💡 ${esc(a.fait)}</div>
        ${ceps.length ? `<p>${ceps.map(c => link(`cepage/${c.id}`, esc(c.nom))).join(' ')}</p>` : ''}
      </div>
      ${doms.length ? `<div class="card"><h2>🏰 Domaines du SAVIM</h2><ul class="rows">${doms.map(e =>
        `<li><a href="#/domaine/${e.id}"><strong>${esc(e.nom)}</strong><small>${esc(e.village)} · ${esc(e.region)}</small></a></li>`).join('')}</ul></div>` : ''}`;
  }

  /* 🌍 Vins du monde */
  function monde() {
    const groups = [['France', '🇫🇷 Et en France'], ['Europe', '🇪🇺 Europe'], ['Monde', '🌎 Le Nouveau Monde et au-delà']];
    return `${crumbs(['apprendre', 'Apprendre'], [null, 'Vins du monde'])}
      <h2 class="page">🌍 Les vins du monde</h2>
      <p class="lead">Les particularités des vignobles étrangers : de la Géorgie, berceau du vin, à l'Argentine du malbec.
        Bonne nouvelle pour le club : plus la bouteille vient de loin, plus elle rapporte de points.</p>
      ${groups.map(([g, t]) => `<h3>${t}</h3><div class="grid" style="margin-bottom:1rem">${PAYS.filter(p => p.groupe === g).map(p =>
        `<a class="tile" href="#/pays/${p.id}"><span class="em">${p.flag}</span><strong>${esc(p.nom)}</strong><small>${esc(p.resume)}</small></a>`).join('')}</div>`).join('')}
      <p class="hint">Et l'Italie ? Elle a sa fiche dans les ${link(`region/${slug('Italie')}`, '🍝 régions')}.</p>`;
  }
  function pays(id) {
    const p = PAYS.find(x => x.id === id);
    if (!p) return notFound();
    const ceps = p.cepages.map(cid => CEP.find(c => c.id === cid)).filter(Boolean);
    const loc = p.geo ? Geo.resolve(p.geo) : null;
    const bonus = loc?.lat != null ? Sc.distanceBonus(loc.lat, loc.lon) : null;
    const km = loc?.lat != null ? Math.round(Geo.distanceFromMarseille(loc.lat, loc.lon)) : null;
    return `${crumbs(['apprendre', 'Apprendre'], ['monde', 'Vins du monde'], [null, p.nom])}
      <div class="card">
        <div class="fiche-head"><span class="em">${p.flag}</span><h2>${esc(p.nom)}</h2></div>
        <p class="lead">${esc(p.resume)}</p>
        ${ceps.length ? `<h3>🍇 Cépages phares</h3><p>${ceps.map(c => link(`cepage/${c.id}`, esc(c.nom))).join(' ')}</p>` : ''}
        <h3>🗺️ Où ?</h3>
        <ul class="list">${p.regions.map(([n, d]) => `<li><span><strong>${esc(n)}</strong> · <span class="hint">${esc(d)}</span></span></li>`).join('')}</ul>
        ${gdOf({ pays: p.id }).length ? `<h3>🏆 Grands domaines</h3><p>${gdTags(gdOf({ pays: p.id }))}</p>` : ''}
      </div>
      <div class="card"><h2>💡 Les particularités</h2>${p.faits.map(f => `<div class="fun">${esc(f)}</div>`).join('')}</div>
      <div class="card"><h2>🍷 À goûter</h2><p>${esc(p.gouter)}</p>
        ${bonus != null ? `<p class="notice">🧭 Au club, une bouteille d'ici rapporte <strong>${signed(bonus)} pt</strong> de distance
          (${km.toLocaleString('fr')} km de Marseille). ${link('bouteille', '🧮 Calculer avec le prix')}</p>` : ''}</div>
      ${quizLink()}`;
  }

  /* 🫧 Les bulles */
  function bulles() {
    const B = M.BULLES, regLink = n => { const r = REG.find(x => x.nom === n); return r ? link(`region/${slug(r.nom)}`, `${r.emoji} ${esc(r.nom)}`) : ''; };
    const cep = id => { const c = CEP.find(x => x.id === id); return c ? link(`cepage/${c.id}`, esc(c.nom)) : ''; };
    return `${crumbs(['apprendre', 'Apprendre'], [null, 'Les bulles'])}
      <h2 class="page">🫧 Les bulles</h2>
      <p class="lead">${esc(B.intro)}</p>
      <div class="card"><h2>🔬 Comment on fait les bulles</h2>${B.methodes.map(m => `<h3>${esc(m.titre)}</h3><p>${esc(m.txt)}</p><p class="hint">Exemples : ${esc(m.ex)}</p>`).join('')}</div>
      <div class="card"><h2>🍾 Le champagne</h2>
        <p>${link('pays/champagne', '🍾 La fiche Champagne')} ${cep('chardonnay')} ${cep('pinot-noir')} ${cep('meunier')}</p>
        <dl class="facts">${B.champagne.map(([t, d]) => `<dt>${esc(t)}</dt><dd>${esc(d)}</dd>`).join('')}</dl></div>
      <div class="card"><h2>🍬 Brut, sec, demi-sec : le sucre</h2><p>${esc(B.dosageNote)}</p>
        <table class="tiers">${B.dosages.map(([n, g]) => `<tr><td><strong>${esc(n)}</strong></td><td>${esc(g)}</td></tr>`).join('')}</table></div>
      <div class="card"><h2>🥂 Les huit crémants de France</h2><p>${esc(B.cremantNote)}</p>
        <ul class="list">${B.cremants.map(([n, t, r]) => `<li><span><strong>${esc(n)}</strong> · <span class="hint">${esc(t)}</span></span>${regLink(r)}</li>`).join('')}</ul></div>
      <div class="card"><h2>🌍 Les bulles d'ailleurs</h2>
        ${B.ailleurs.map(x => `<h3>${x.flag} ${esc(x.nom)}</h3><p>${esc(x.txt)}</p>`).join('')}
        <p>${cep('glera')} ${cep('macabeu')} ${cep('xarello')} ${cep('lambrusco')} ${cep('muscat')}</p></div>
      <div class="card"><h2>🍾 Servir les bulles</h2><dl class="facts">${B.service.map(([t, d]) => `<dt>${esc(t)}</dt><dd>${esc(d)}</dd>`).join('')}</dl></div>
      <div class="card"><h2>🎉 Une soirée bulles au club ?</h2>
        <p>L'hôte peut choisir le thème <strong>🫧 Bulles</strong> : barème de prix à ${C.BULLES_PRICE_PIVOT} € au lieu de ${C.PRICE_PIVOT} €,
          et une devinette à chaque bouteille : « champagne ou pas ? ». À l'aveugle, le champagne gagne-t-il vraiment ? ${link('regles', '📜 Les règles')}</p></div>
      ${quizLink()}`;
  }
  /* 🌸 Le rosé */
  function rose() {
    const R0 = M.ROSE, regOf = n => n && REG.find(x => x.nom === n);
    const regLink = n => { const r = regOf(n); return r ? link(`region/${slug(r.nom)}`, `${r.emoji} ${esc(r.nom)}`) : ''; };
    const groups = [];                                         // les styles, regroupés par région (dans l'ordre du fichier)
    R0.styles.forEach(x => { const k = x.region || 'Ailleurs en France'; let g = groups.find(y => y[0] === k); if (!g) groups.push(g = [k, []]); g[1].push(x); });
    const ceps = R0.cepages.map(id => CEP.find(c => c.id === id)).filter(Boolean);
    const plats = PLATS.filter(x => /rosé/i.test(x.vin));
    return `${crumbs(['apprendre', 'Apprendre'], [null, 'Le rosé'])}
      <h2 class="page">🌸 Le rosé</h2>
      <p class="lead">${esc(R0.intro)}</p>
      <div class="card"><h2>📊 En chiffres</h2><dl class="facts">${R0.chiffres.map(([t, d]) => `<dt>${esc(t)}</dt><dd>${esc(d)}</dd>`).join('')}</dl></div>
      <div class="card"><h2>🔬 Comment on le fait</h2><dl class="facts">${R0.faire.map(([t, d]) => `<dt>${esc(t)}</dt><dd>${esc(d)}</dd>`).join('')}</dl></div>
      <div class="card"><h2>🎨 Les couleurs du rosé</h2>
        <div class="nuancier">${R0.couleurs.map(([n, d], i) => `<div class="nuance"><span class="pastille n${i}"></span><div><strong>${esc(n)}</strong><br><span class="hint">${esc(d)}</span></div></div>`).join('')}</div>
        <p class="hint">${esc(R0.couleurNote)}</p></div>
      <div class="card"><h2>🍇 Ses cépages</h2><p>${ceps.map(c => link(`cepage/${c.id}`, esc(c.nom))).join(' ')}</p></div>
      <div class="card"><h2>🗺️ Les rosés de France</h2>
        ${groups.map(([g, L]) => `<h3>${regOf(g) ? `${regOf(g).emoji} ${esc(g)}` : `📍 ${esc(g)}`}</h3>
          <ul class="list">${L.map(x => `<li><span><strong>${esc(x.nom)}</strong><br><span class="hint">${esc(x.txt)}</span></span></li>`).join('')}</ul>
          ${regOf(g) ? `<p>${regLink(g)}</p>` : ''}`).join('')}
        <p>${link('classements', '🏅 Les crus classés de Provence')}</p></div>
      <div class="card"><h2>🌍 Les rosés d'ailleurs</h2>${R0.monde.map(x => `<h3>${x.flag} ${esc(x.nom)}</h3><p>${esc(x.txt)}</p>`).join('')}</div>
      <div class="card"><h2>💡 Idées reçues et bons réflexes</h2><dl class="facts">${R0.idees.map(([t, d]) => `<dt>${esc(t)}</dt><dd>${esc(d)}</dd>`).join('')}</dl></div>
      <div class="card"><h2>🏆 Grands noms du rosé</h2><p>${gdTags(GD.filter(d => /rosé/.test(d.style)))}</p></div>
      ${plats.length ? `<div class="card"><h2>🍽️ Avec un rosé, à table</h2><ul class="list">${plats.map(x =>
        `<li><span>${x.em} <strong>${esc(x.plat)}</strong> · <span class="hint">${esc(x.vin)}</span></span></li>`).join('')}</ul>
        <p>${link('table', '🍽️ Tous les accords')}</p></div>` : ''}
      ${quizLink()}`;
  }

  /* 🧃 Sans alcool */
  function sansAlcool() {
    const A = M.SANS_ALCOOL, dl = L => `<dl class="facts">${L.map(([t, d]) => `<dt>${esc(t)}</dt><dd>${esc(d)}</dd>`).join('')}</dl>`;
    return `${crumbs(['apprendre', 'Apprendre'], [null, 'Sans alcool'])}
      <h2 class="page">🧃 Les vins sans alcool</h2>
      <p class="lead">${esc(A.intro)}</p>
      <div class="card"><h2>🏷️ Ce que dit l'étiquette</h2>${dl(A.regles)}</div>
      <div class="card"><h2>🔬 Comment on retire l'alcool</h2>${dl(A.methodes)}</div>
      <div class="card"><h2>👅 Et le goût ?</h2>${dl(A.gout)}</div>
      <div class="card"><h2>🪶 Les petits degrés</h2><p>Entre le sans alcool et le vin classique (12 à 15 %), des vins naturellement légers :</p>
        <table class="tiers">${A.petitsDegres.map(([n, d]) => `<tr><td><strong>${esc(n)}</strong></td><td>${esc(d)}</td></tr>`).join('')}</table></div>
      <div class="card"><h2>🍇 Sans vin du tout</h2>${dl(A.ailleurs)}</div>
      <div class="card"><h2>💡 Bons réflexes</h2>${dl(A.conseils)}</div>
      <div class="card"><h2>🎮 Au club</h2>
        <p>À l'inscription, on peut cocher <strong>🧃 Sans alcool</strong> (degré 0). La bouteille est goûtée et notée par tous, mais elle est
          <strong>hors concours</strong> : elle ne compte dans aucun classement, en soirée vins comme en soirée bulles. À la révélation, elle a sa diapo.</p>
        <p>${gdTags(GD.filter(d => /sans alcool/.test(d.style)))}</p></div>
      ${quizLink()}`;
  }

  /* 🏆 Les grands domaines */
  function grandsDomaines() {
    const groups = [['France', d => !!d.region && d.region !== 'Italie' || ['champagne'].includes(d.pays)], ['Europe', d => d.region === 'Italie' || ['espagne', 'portugal', 'allemagne'].includes(d.pays)],
      ['Le reste du monde', d => !!d.pays && !['champagne', 'espagne', 'portugal', 'allemagne'].includes(d.pays)]];
    return `${crumbs(['apprendre', 'Apprendre'], [null, 'Grands domaines'])}
      <h2 class="page">🏆 Les grands domaines</h2>
      <p class="lead">Les noms qu'on entend partout, et ce qui les rend célèbres. Pas pour notre budget de 10 €… mais pour la culture !</p>
      ${groups.map(([t, f]) => `<h3>${t}</h3><div class="grid" style="margin-bottom:1rem">${GD.filter(f).map(d =>
        `<a class="tile" href="#/grand-domaine/${d.id}"><strong>${esc(d.nom)}</strong><small>${esc(d.lieu)} · ${esc(d.style)}</small></a>`).join('')}</div>`).join('')}`;
  }
  function grandDomaine(id) {
    const d = GD.find(x => x.id === id);
    if (!d) return notFound();
    const w = gdWhere(d);
    const ceps = (d.cepages || []).map(c => CEP.find(x => x.id === c)).filter(Boolean);
    return `${crumbs(['apprendre', 'Apprendre'], ['grands-domaines', 'Grands domaines'], [null, d.nom])}
      <div class="card">
        <div class="fiche-head"><span class="em">🏆</span><h2>${esc(d.nom)}</h2></div>
        <p>📍 ${esc(d.lieu)}${w ? ` · ${w.emoji ? link(`region/${slug(w.nom)}`, `${w.emoji} ${esc(w.nom)}`) : link(`pays/${w.id}`, `${w.flag} ${esc(w.nom)}`)}` : ''}</p>
        <p>🍷 ${esc(d.style)}</p>
        ${d.faits.map(f => `<div class="fun">💡 ${esc(f)}</div>`).join('')}
        ${ceps.length ? `<h3>🍇 Cépages</h3><p>${ceps.map(c => link(`cepage/${c.id}`, esc(c.nom))).join(' ')}</p>` : ''}
      </div>`;
  }

  /* 🏅 Classements, 🗣️ vocabulaire, 🤢 défauts, 🍾 service, 📜 histoire */
  const textCards = (h, title, list) => `${crumbs(['apprendre', 'Apprendre'], [null, title])}<h2 class="page">${h}</h2>
    ${list.map(c => `<div class="card"><h2>${esc(c.titre)}</h2><p>${esc(c.txt)}</p></div>`).join('')}`;
  const classements = () => textCards('🏅 Les classements', 'Classements', M.CLASSEMENTS);
  const service = () => textCards('🍾 Service & cave', 'Service & cave', M.SERVICE);
  const vocabulaire = () => `${crumbs(['apprendre', 'Apprendre'], [null, 'Vocabulaire'])}
    <h2 class="page">🗣️ Le vocabulaire du vin</h2>
    <div class="search"><input id="q" type="search" placeholder="🔎 Un mot (tanins, gouleyant, magnum…)" autocomplete="off"></div>
    <p class="count" id="count"></p><div class="card"><dl class="facts" id="list"></dl></div>`;
  function gloList(q = '') {
    const s = norm(q);
    const L = GLO.filter(([m, d]) => !s || norm(`${m} ${d}`).includes(s)).sort((a, b) => a[0].localeCompare(b[0], 'fr'));
    document.getElementById('count').textContent = `${L.length} mot${L.length > 1 ? 's' : ''}`;
    document.getElementById('list').innerHTML = L.map(([m, d]) => `<dt>${esc(m)}</dt><dd>${esc(d)}</dd>`).join('');
  }
  const defauts = () => `${crumbs(['apprendre', 'Apprendre'], [null, 'Les défauts'])}
    <h2 class="page">🤢 Les défauts du vin</h2>
    <p class="lead">Un vin qui sent bizarre n'est pas forcément mauvais… mais parfois si. Comment les reconnaître, et que faire.</p>
    ${M.DEFAUTS.map(x => `<div class="card"><h2>${esc(x.nom)}</h2><dl class="facts">
      <dt>👃 On le reconnaît</dt><dd>${esc(x.signe)}</dd><dt>🔬 Pourquoi</dt><dd>${esc(x.cause)}</dd><dt>👉 Que faire</dt><dd>${esc(x.quoi)}</dd></dl></div>`).join('')}`;
  const histoire = () => `${crumbs(['apprendre', 'Apprendre'], [null, 'Histoire'])}
    <h2 class="page">📜 Une histoire du vin</h2>
    <div class="card"><ul class="timeline">${M.HISTOIRE.map(([d, t]) => `<li><b>${esc(d)}</b><span>${esc(t)}</span></li>`).join('')}</ul></div>`;

  /* 🍽️ À table */
  let tableFilter = 'plats';
  function table() {
    return `${crumbs(['apprendre', 'Apprendre'], [null, 'À table'])}
      <h2 class="page">🍽️ À table : quel vin avec quoi ?</h2>
      <p class="lead">Des pistes, pas des lois : le meilleur accord, c'est celui qui vous plaît.</p>
      <div class="search"><input id="q" type="search" placeholder="🔎 Un plat, un fromage, un vin…" autocomplete="off">
        <div class="filters">${[['plats', '🍲 Plats'], ['fromages', '🧀 Fromages'], ['regles', '🤝 Les règles d’or']].map(([k, t]) =>
          `<button data-tf="${k}" class="${tableFilter === k ? 'on' : ''}">${t}</button>`).join('')}</div></div>
      <div id="list"></div>`;
  }
  function tableList(q = '') {
    const s = norm(q), el = document.getElementById('list');
    const hit = (...xs) => !s || xs.some(x => norm(x).includes(s));
    if (tableFilter === 'regles') {
      el.innerHTML = M.ACCORDS_REGLES.filter(([t, d]) => hit(t, d)).map(([t, d]) => `<div class="card"><h2>${esc(t)}</h2><p>${esc(d)}</p></div>`).join('');
      return;
    }
    const L = tableFilter === 'plats' ? PLATS.filter(x => hit(x.plat, x.vin, x.region)) : FROM.filter(x => hit(x.nom, x.vin));
    el.innerHTML = `<p class="count">${L.length} accord${L.length > 1 ? 's' : ''}</p><div class="grid">${L.map(x => {
      const r = x.region && REG.find(y => y.nom === x.region);
      return `<div class="tile accord"><strong>${x.em || '🧀'} ${esc(x.plat || x.nom)}</strong>
        <p class="vin">🍷 ${esc(x.vin)}</p><small>${esc(x.pourquoi)}</small>
        ${r ? `<p style="margin:.4rem 0 0">${link(`region/${slug(r.nom)}`, `${r.emoji} ${esc(r.nom)}`)}</p>` : ''}</div>`;
    }).join('') || '<p class="hint">Rien trouvé.</p>'}</div>`;
  }

  /* 📖 Les bases : les notions du SAVIM + quelques fiches pratiques */
  const EXTRA = [
    { titre: '🔎 Lire une étiquette', txt: "Obligatoires : la dénomination (AOP, IGP ou Vin de France), le volume, le degré d'alcool, le nom de l'embouteilleur, le pays d'origine et la mention « contient des sulfites ». Le millésime et le cépage sont facultatifs. « Mis en bouteille au domaine (ou au château) » : le vigneron a fait le vin de A à Z." },
    { titre: '🌈 Les grandes familles d\'arômes', txt: "Fruits rouges (fraise, cerise), fruits noirs (cassis, mûre), agrumes, fruits blancs (pomme, poire), fruits exotiques, fleurs, épices (poivre, réglisse), végétal (poivron, herbe), boisé (vanille, toasté), beurré, minéral (pierre à fusil). Pas besoin de tout trouver : une famille, c'est déjà très bien." },
    { titre: '🍽️ Accords simples', txt: "Ce qui pousse ensemble va ensemble (un vin de Provence avec une cuisine provençale). Plat riche → vin qui a du corps ; poisson ou fromage de chèvre → blanc vif ; dessert sucré → vin au moins aussi sucré que lui." },
    { titre: '🥂 Le bon verre, la bonne dose', txt: "Un verre à pied, assez grand, rempli au tiers : on peut faire tourner le vin pour libérer les arômes. On le tient par le pied pour ne pas le réchauffer. Une dégustation, c'est un petit fond : on goûte, on ne boit pas tout (et on crache si on veut tenir la soirée)." },
  ];
  const bases = () => `${crumbs(['apprendre', 'Apprendre'], [null, 'Les bases'])}
    <h2 class="page">📖 Les bases</h2>
    ${[...F.NOTIONS, ...EXTRA].map(n => `<div class="card"><h2>${esc(n.titre)}</h2><p>${esc(n.txt)}</p></div>`).join('')}`;

  /* 🏰 Domaines du SAVIM */
  let domReg = 'toutes';
  function domaines() {
    const regs = [...new Set(EXP.map(e => e.region))].sort((a, b) => a.localeCompare(b, 'fr'));
    return `${crumbs(['apprendre', 'Apprendre'], [null, 'Domaines'])}
      <h2 class="page">🏰 Les domaines du SAVIM</h2>
      <p class="hint">${esc(DB.salon)}. Liste relevée le ${esc(DB.releve.split('-').reverse().join('/'))} sur le site du salon (« liste non exhaustive »).
        Cuvées relevées sur les sites des domaines : un champ vide = information introuvable, rien n'est inventé.</p>
      <div class="search"><input id="q" type="search" placeholder="🔎 Domaine, village, appellation, cuvée…" autocomplete="off">
        <div class="filters">${['toutes', ...regs].map(r => `<button data-dr="${esc(r)}" class="${domReg === r ? 'on' : ''}">${r === 'toutes' ? 'Toutes' : esc(r)}</button>`).join('')}</div></div>
      <p class="count" id="count"></p><ul class="rows card" id="list"></ul>`;
  }
  function domList(q = '') {
    const s = norm(q);
    const L = EXP.filter(e => (domReg === 'toutes' || e.region === domReg) &&
      (!s || norm([e.nom, e.village, e.appellations, ...e.vins.map(v => `${v.nom} ${v.appellation} ${v.cepages}`)].join(' ')).includes(s)));
    document.getElementById('count').textContent = `${L.length} domaine${L.length > 1 ? 's' : ''}`;
    document.getElementById('list').innerHTML = L.map(e => `<li><a href="#/domaine/${e.id}"><strong>${esc(e.nom)}</strong>
      <small>${esc(e.village)} · ${esc(e.region)}${e.vins.length ? ` · ${e.vins.length} cuvée(s)` : ''}${e.labels.length ? ' · ' + esc(e.labels.join(', ')) : ''}</small></a></li>`).join('');
  }
  function domaine(id) {
    const e = EXP.find(x => x.id === id);
    if (!e) return notFound();
    const r = REG.find(x => x.nom === e.region);
    const safe = /^https?:\/\//.test(e.site || '') ? e.site : '';
    return `${crumbs(['apprendre', 'Apprendre'], ['domaines', 'Domaines'], [null, e.nom])}
      <div class="card">
        <div class="fiche-head"><span class="em">🏰</span><h2>${esc(e.nom)}</h2></div>
        <p>📍 ${esc(e.village)} · ${r ? link(`region/${slug(r.nom)}`, `${r.emoji} ${esc(r.nom)}`) : esc(e.region)}</p>
        ${e.appellations ? `<p>🏷️ ${esc(e.appellations)}</p>` : ''}
        ${e.labels.length ? `<p>${e.labels.map(l => `<span class="tag bio">🌱 ${esc(l)}</span>`).join(' ')}</p>` : ''}
        ${safe ? `<p><a href="${esc(safe)}" target="_blank" rel="noopener">🌐 Site du domaine</a></p>` : ''}
      </div>
      <div class="card"><h2>🍾 Cuvées${e.vins.length ? ` (${e.vins.length})` : ''}</h2>
        ${e.vins.length ? e.vins.map(v => {
          const a = v.appellation && F.appellationsFor(v.appellation)[0];
          const ceps = cepIdsOf(v.cepages);
          return `<div class="cuvee"><strong>${esc(v.nom)}</strong>${v.millesime ? ` · ${v.millesime}` : ''}<br>
            ${v.couleur ? tagC(v.couleur) : ''}${v.type && v.type !== 'tranquille' ? `<span class="tag">${esc(v.type)}</span>` : ''}
            ${a ? link(`appellation/${appByName(a.nom)?.i}`, esc(v.appellation)) : v.appellation ? `<span class="tag">${esc(v.appellation)}</span>` : ''}
            ${ceps.map(id => CEP.find(c => c.id === id)).filter(Boolean).map(c => link(`cepage/${c.id}`, esc(c.nom))).join('')}
            ${v.aromes ? `<p class="hint">👃 ${esc(v.aromes)}</p>` : ''}</div>`;
        }).join('') : '<p class="hint">Aucune cuvée relevée sur le site du domaine.</p>'}</div>`;
  }

  /* 🎓 Quiz : 10 questions tirées des fiches */
  const quizLink = () => `<a class="btn btn-ghost btn-block" href="#/quiz">🎓 Tester ce que je sais</a>`;
  const QTYPES = [
    () => {                                                   // goût → cépage (même couleur)
      const c = pick(CEP), opts = shuffle([c, ...shuffle(CEP.filter(x => x.id !== c.id && x.c === c.c)).slice(0, 3)]);
      return { q: `Quel cépage ${c.c === 'rouge' ? 'rouge' : 'blanc'} : « ${c.gout} »`, opts: opts.map(x => x.nom), ok: c.nom,
               expl: `${c.nom} : ${c.ou}.`, href: `cepage/${c.id}` };
    },
    () => {                                                   // anecdote → cépage
      const c = pick(CEP.filter(x => x.fun)), opts = shuffle([c, ...shuffle(CEP.filter(x => x.id !== c.id)).slice(0, 3)]);
      return { q: `De quel cépage parle-t-on ? « ${c.fun.replace(new RegExp(c.nom, 'gi'), '…')} »`, opts: opts.map(x => x.nom), ok: c.nom,
               expl: `${c.nom} : ${c.gout}`, href: `cepage/${c.id}` };
    },
    () => {                                                   // fait → région
      const r = pick(REG.filter(x => x.nom !== 'Monde' && (x.faits || []).length)), f = pick(r.faits);
      const opts = shuffle([r, ...shuffle(REG.filter(x => x.nom !== r.nom && x.nom !== 'Monde')).slice(0, 3)]);
      return { q: `Quelle région ? « ${f} »`, opts: opts.map(x => x.nom), ok: r.nom, expl: `${r.emoji} ${r.nom} : ${r.resume}`, href: `region/${slug(r.nom)}` };
    },
    () => {                                                   // cépage → région
      const r = pick(REG.filter(x => x.nom !== 'Monde' && (x.cepages || []).length));
      const id = pick(r.cepages), c = CEP.find(x => x.id === id);
      const bad = REG.filter(x => x.nom !== 'Monde' && !(x.cepages || []).includes(id));
      if (!c || bad.length < 3) return null;
      const opts = shuffle([r, ...shuffle(bad).slice(0, 3)]);
      return { q: `Dans quelle région trouve-t-on le ${c.nom} ?`, opts: opts.map(x => x.nom), ok: r.nom, expl: `${c.nom} : ${c.ou}.`, href: `cepage/${c.id}` };
    },
    () => {                                                   // appellation → cépages
      const a = pick(APP), opts = shuffle([a, ...shuffle(APP.filter(x => x.cepages !== a.cepages)).slice(0, 3)]);
      return { q: `Quels cépages dans un ${a.nom} ?`, opts: opts.map(x => x.cepages), ok: a.cepages, expl: `${a.nom} : ${a.fait}`, href: `appellation/${a.i}` };
    },
    () => {                                                   // particularité → pays
      const p = pick(PAYS), f = pick(p.faits), opts = shuffle([p, ...shuffle(PAYS.filter(x => x.id !== p.id)).slice(0, 3)]);
      const hide = t => p.nom.split(/[ ()]+/).filter(w => w.length > 3).reduce((acc, w) => acc.replace(new RegExp(w, 'gi'), '…'), t);
      return { q: `Quel pays ou vignoble ? « ${hide(f)} »`, opts: opts.map(x => x.nom), ok: p.nom, expl: `${p.flag} ${p.nom} : ${p.resume}`, href: `pays/${p.id}` };
    },
    () => {                                                   // bulles : la méthode
      const m = pick(M.BULLES.methodes), opts = shuffle([m, ...shuffle(M.BULLES.methodes.filter(x => x !== m)).slice(0, 3)]);
      return { q: `Comment fait-on les bulles de : ${m.ex} ?`, opts: opts.map(x => x.titre), ok: m.titre, expl: m.txt, href: 'bulles' };
    },
    () => {                                                   // bulles : le sucre
      const [n, g] = pick(M.BULLES.dosages), opts = shuffle([n, ...shuffle(M.BULLES.dosages.map(x => x[0]).filter(x => x !== n)).slice(0, 3)]);
      return { q: `Des bulles qui ont ${g.replace(/ :.*$/, '').replace(/ \(.*\)$/, '')} de sucre, c'est…`, opts, ok: n, expl: M.BULLES.dosageNote, href: 'bulles' };
    },
    () => {                                                   // rosé
      const x = pick(M.ROSE.styles), opts = shuffle([x, ...shuffle(M.ROSE.styles.filter(y => y !== x)).slice(0, 3)]);
      const hide = t => x.nom.split(/[ ,()]+/).filter(w => w.length > 3).reduce((a, w) => a.replace(new RegExp(w, 'gi'), '…'), t);
      return { q: `Quel rosé ? « ${hide(x.txt)} »`, opts: opts.map(y => y.nom), ok: x.nom, expl: x.txt, href: 'rose' };
    },
    () => {                                                   // rosé : comment on le fait
      const L = M.ROSE.faire.filter(([t]) => !/mélange/i.test(t)), x = pick(L), opts = shuffle([x, ...shuffle(L.filter(y => y !== x)).slice(0, 3)]);
      return { q: `Quelle méthode de rosé ? « ${x[1].split('. ')[0]}. »`, opts: opts.map(y => y[0].replace(/^\S+ /, '')), ok: x[0].replace(/^\S+ /, ''), expl: x[1], href: 'rose' };
    },
    () => {                                                   // sans alcool : la méthode
      const L = M.SANS_ALCOOL.methodes, x = pick(L), opts = shuffle([...L.map(y => y[0].replace(/^\S+ /, '')), 'L’ébullition à 100 °C']);
      return { q: `Quelle méthode pour retirer l'alcool ? « ${x[1].split(' : ')[0].split('. ')[0]} »`, opts, ok: x[0].replace(/^\S+ /, ''), expl: x[1], href: 'sans-alcool' };
    },
    () => {                                                   // grand domaine
      const d = pick(GD), f = pick(d.faits), opts = shuffle([d, ...shuffle(GD.filter(x => x.id !== d.id)).slice(0, 3)]);
      const hide = t => d.nom.replace(/[()]/g, ' ').split(/\s+/).filter(w => w.length > 3 && !/^(Château|Domaine|Chateau)$/i.test(w))
        .reduce((acc, w) => acc.replace(new RegExp(w.replace(/[.*+?^${}|[\]\\]/g, '\\$&'), 'gi'), '…'), t);
      return { q: `Quel domaine ? « ${hide(f)} »`, opts: opts.map(x => x.nom), ok: d.nom, expl: `${d.nom} · ${d.lieu} · ${d.style}`, href: `grand-domaine/${d.id}` };
    },
    () => {                                                   // vocabulaire
      const [m, def] = pick(GLO.filter(([w]) => w.length < 30)), opts = shuffle([m, ...shuffle(GLO.map(g => g[0]).filter(x => x !== m && x.length < 30)).slice(0, 3)]);
      return { q: `Quel mot ? « ${def} »`, opts, ok: m, expl: `${m} : ${def}`, href: 'vocabulaire' };
    },
    () => {                                                   // accord mets-vin
      const x = pick(PLATS), opts = shuffle([x, ...shuffle(PLATS.filter(y => y.region !== x.region)).slice(0, 3)]);
      return { q: `Avec ${x.em} ${x.plat.toLowerCase()}, on sert plutôt…`, opts: opts.map(y => y.vin), ok: x.vin, expl: x.pourquoi, href: 'table' };
    },
    () => {                                                   // histoire
      const h = pick(M.HISTOIRE), opts = shuffle([h, ...shuffle(M.HISTOIRE.filter(y => y[0] !== h[0])).slice(0, 3)]);
      return { q: `Quand ? « ${h[1]} »`, opts: opts.map(y => y[0]), ok: h[0], expl: `${h[0]} : ${h[1]}`, href: 'histoire' };
    },
    () => {                                                   // notion
      const n = pick(F.NOTIONS), opts = shuffle([n, ...shuffle(F.NOTIONS.filter(x => x.id !== n.id)).slice(0, 3)]);
      return { q: `De quoi parle-t-on ? « ${n.txt.split('. ')[0]}. »`, opts: opts.map(x => x.titre), ok: n.titre, expl: n.txt, href: 'bases' };
    },
  ];
  let quiz = null;
  function newQuiz() {
    const qs = [];
    let guard = 0;
    while (qs.length < 10 && guard++ < 200) {
      const q = pick(QTYPES)();
      if (q && new Set(q.opts).size === 4 && !qs.some(x => x.q === q.q)) qs.push(q);
    }
    quiz = { qs, i: 0, score: 0, answered: false };
  }
  function quizView() {
    if (!quiz) newQuiz();
    const { qs, i, score } = quiz;
    if (i >= qs.length) {
      const best = Math.max(score, store.get('quiz_best', 0));
      store.set('quiz_best', best);
      const verdict = score >= 9 ? '🏆 Sommelier du club !' : score >= 7 ? '🍷 Beau palais, collègue.' : score >= 4 ? '🙂 Pas mal, ça s\'arrose.' : '🤡 Peuchère… direction les fiches !';
      return `<div class="card center"><div class="big-emoji">🎓</div><div class="score-big">${score} / ${qs.length}</div>
        <h2>${verdict}</h2><p class="hint">Ton record : ${best} / 10</p>
        <button class="btn-primary btn-block btn-xl" data-act="quiz-new">🔁 Nouvelle partie</button>
        <a class="btn btn-ghost btn-block" href="#/apprendre">📚 Réviser les fiches</a></div>`;
    }
    const q = qs[i];
    return `<h2 class="page">🎓 Le quiz du club</h2>
      <div class="card">
        <p class="hint">Question ${i + 1} / ${qs.length} · score ${score}</p>
        <div class="q-progress"><div style="width:${(i / qs.length) * 100}%"></div></div>
        <p class="q-text">${esc(q.q)}</p>
        <div class="q-opts">${q.opts.map((o, k) => `<button data-opt="${k}">${esc(o)}</button>`).join('')}</div>
        <div id="q-expl"></div>
      </div>`;
  }
  function answer(k) {
    if (quiz.answered) return;
    quiz.answered = true;
    const q = quiz.qs[quiz.i], good = q.opts[k] === q.ok;
    if (good) quiz.score++;
    document.querySelectorAll('[data-opt]').forEach(b => {
      b.disabled = true;
      if (q.opts[b.dataset.opt] === q.ok) b.classList.add('good');
      else if (Number(b.dataset.opt) === k) b.classList.add('bad');
    });
    document.getElementById('q-expl').innerHTML = `<div class="q-expl ${good ? '' : ''}">
      <p class="notice">${good ? '✅ Bien vu !' : `❌ C'était : <strong>${esc(q.ok)}</strong>`}<br>${esc(q.expl)}</p>
      <p><a href="#/${q.href}" target="_self">En savoir plus →</a></p>
      <button class="btn-primary btn-block" data-act="quiz-next">${quiz.i + 1 < quiz.qs.length ? 'Question suivante →' : 'Voir mon score'}</button></div>`;
  }

  /* 🧮 Ma bouteille : les bonus/malus avant d'acheter */
  function bottleCalc() {
    const last = store.get('calc', { price: '8,50', shop: 'supermarche', zone: 'rhone' });
    return `${crumbs(['regles', 'Règles'], [null, 'Ma bouteille'])}
      <h2 class="page">🧮 Ma bouteille : combien de points ?</h2>
      <div class="card">
        <form id="f-calc" autocomplete="off">
          <label class="field">Prix (€) <input name="price" inputmode="decimal" value="${esc(last.price)}"></label>
          <label class="field">Achetée chez
            <div class="seg">${[['supermarche', '🛒 Supermarché'], ['caviste', '🍇 Caviste']].map(([v, t]) =>
              `<label><input type="radio" name="shop" value="${v}" ${last.shop === v ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div></label>
          <label class="field">C'est…
            <div class="seg">${[['vins', '🍷 Un vin (barème ' + C.PRICE_PIVOT + ' €)'], ['bulles', '🫧 Des bulles (barème ' + C.BULLES_PRICE_PIVOT + ' €)']].map(([v, t]) =>
              `<label><input type="radio" name="kind" value="${v}" ${(last.kind || 'vins') === v ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div></label>
          <label class="field">D'où vient le vin ? <select name="zone">${Geo.options().replace(/<option value="custom">.*?<\/option>/, '')}</select></label>
        </form>
        <div id="calc-out"></div>
        <p class="hint">Ces points s'ajoutent à la moyenne des notes dans le classement général.
          La note, elle, se gagne dans le verre 😉. En plus : chacun gagne +${fmt(C.COLOR_PREF_BONUS)} pt sur les notes qu'il donne à la couleur qu'il ne préfère pas.</p>
      </div>`;
  }
  function calc() {
    const f = document.getElementById('f-calc');
    if (!f) return;
    const price = parseFloat(String(f.price.value).replace(',', '.'));
    const shop = f.shop.value, zone = f.zone.value, kind = f.kind.value || 'vins';
    store.set('calc', { price: f.price.value, shop, zone, kind });
    if (!(price > 0)) { document.getElementById('calc-out').innerHTML = '<p class="hint">Indique un prix.</p>'; return; }
    const loc = Geo.resolve(zone);
    const p = Sc.priceBonus(price, kind === 'bulles'), s = Sc.shopBonus(shop), d = Sc.distanceBonus(loc.lat, loc.lon), t = Math.round((p + s + d) * 100) / 100;
    const cls = x => (x > 0 ? 'plus' : x < 0 ? 'minus' : '');
    const km = loc.lat != null ? Math.round(Geo.distanceFromMarseille(loc.lat, loc.lon)) : null;
    document.getElementById('calc-out').innerHTML = `${kind === 'bulles' ? '<p class="hint" style="margin-top:1rem">🫧 Barème valable en soirée bulles. En soirée vins, une bouteille à bulles est hors concours : pas de points.</p>' : ''}<table class="calc-out" style="width:100%;margin-top:1rem">
      <tr><td>💶 Prix (barème ${kind === 'bulles' ? C.BULLES_PRICE_PIVOT : C.PRICE_PIVOT} €)</td><td class="${cls(p)}">${signed(p)}</td></tr>
      <tr><td>${shop === 'caviste' ? '🍇 Caviste' : '🛒 Supermarché'}</td><td class="${cls(s)}">${signed(s)}</td></tr>
      <tr><td>🧭 Distance${km != null ? ` (${km.toLocaleString('fr')} km de Marseille)` : ''}</td><td class="${cls(d)}">${signed(d)}</td></tr>
      <tr class="total"><td>Total</td><td class="${cls(t)}">${signed(t)} pt</td></tr></table>`;
  }

  /* 📜 Les règles (lues dans la configuration du club) */
  function rules() {
    const tiers = (list, word) => list.map(t => `<tr><td>${fmt(Math.min(t.from, t.to))} € → ${fmt(Math.max(t.from, t.to))} €</td>
      <td>${word} de ${fmt(Math.min(t.ptsFrom, t.ptsTo))} à ${fmt(Math.max(t.ptsFrom, t.ptsTo))} pt</td></tr>`).join('');
    return `<h2 class="page">📜 Les règles du club</h2>
      <a class="btn btn-gold btn-block btn-xl" href="#/bouteille">🧮 Calculer les points de ma bouteille</a>
      <div class="card"><h2>🍾 Le principe</h2>
        <p>Chacun apporte une bouteille (rouge, blanc ou rosé ; ou des bulles en soirée bulles). On la goûte ensemble, chacun la note sur ${C.NOTE_MAX} sur son téléphone,
          et les notes restent secrètes jusqu'à ce que tout le monde ait voté. À la fin : trophées, classements et podium.</p>
        <p>Deux façons de jouer, choisies par l'hôte avant la soirée :</p>
        <p><strong>🎲 À l'aveugle</strong> : personne (pas même l'hôte) ne sait qui a apporté quoi. Sacs numérotés, isoloir, charclage et bouclier.</p>
        <p><strong>🍾 Tout à découvert</strong> : on sait à qui est chaque bouteille. Le propriétaire la présente 🎤 et ne la note pas ; les autres peuvent la ⚔️ défier.</p></div>
      <div class="card"><h2>🍷 ou 🫧 : le thème de la soirée</h2>
        <p><strong>🍷 Soirée vins</strong> : rouge, blanc ou rosé. Une bouteille à bulles est goûtée et notée, mais <strong>hors concours</strong> :
          elle ne compte dans aucun classement, aucun trophée, aucun bonus (et pas de charclage ni de défi dessus).</p>
        <p><strong>🫧 Soirée bulles</strong> : champagne, crémant, prosecco, cava… Barème de prix propre, pas de bonus « couleur préférée »,
          et une devinette à chaque bouteille : <strong>« champagne ou pas ? »</strong> (🍾 trophée du nez de Reims). Un vin tranquille y est hors concours.</p>
        <p><strong>🧃 Sans alcool</strong> : une bouteille sans alcool (pour Sam ou une future maman) est toujours goûtée et hors concours. ${link('sans-alcool', '🧃 En savoir plus')}</p></div>
      <div class="card"><h2>💶 Le prix</h2><p>Barème : <strong>${C.PRICE_PIVOT} €</strong>. Moins cher = bonus, plus cher = malus (plafond ${fmt(C.PRICE_CAP)} pt).</p>
        <table class="tiers">${tiers(C.PRICE_BONUS_TIERS, 'Bonus')}${tiers(C.PRICE_MALUS_TIERS, 'Malus')}</table>
        <h3>🫧 En soirée bulles : barème ${C.BULLES_PRICE_PIVOT} €</h3>
        <table class="tiers">${tiers(C.BULLES_PRICE_BONUS_TIERS, 'Bonus')}${tiers(C.BULLES_PRICE_MALUS_TIERS, 'Malus')}</table></div>
      <div class="card"><h2>🛒 Le lieu d'achat, 🧭 la distance, 🎨 la couleur</h2>
        <p>🍇 Caviste : <strong>−${fmt(C.CAVISTE_MALUS)} pt</strong>. 🛒 Supermarché : rien.</p>
        <p>🧭 Plus le vin vient de loin, plus il rapporte : Marseille → Moscou = <strong>+${fmt(C.DISTANCE_BONUS_AT_REF)} pt</strong>, au plus <strong>+${fmt(C.DISTANCE_BONUS_CAP)} pt</strong> (Australie…).</p>
        <p>🎨 Chacun choisit sa couleur préférée (rouge, blanc ou rosé) et gagne <strong>+${fmt(C.COLOR_PREF_BONUS)} pt</strong> sur les notes qu'il donne aux autres couleurs.</p></div>
      <div class="card"><h2>🎯 À l'aveugle : charclage et bouclier</h2>
        <p>En votant, on peut <strong>charcler</strong> : deviner à qui est la bouteille. Réussi : <strong>−${fmt(C.CHARCLAGE_SUCCESS_MALUS)} pt</strong> pour elle.
          Raté : <strong>−${fmt(C.CHARCLAGE_FAIL_MALUS)} pt</strong> pour la bouteille du charcleur.</p>
        <p>🛡️ Le propriétaire a <strong>${C.SHIELD_MAX_PER_MEMBER} boucliers</strong> (chacun annule ${fmt(C.SHIELD_VALUE)} pt de charclage), posés à l'aveugle.</p>
        <p>🎯 Degré deviné à ${fmt(C.DEGREE_TOLERANCE, 1)}° près par la majorité : <strong>+${fmt(C.DEGREE_MAJORITY_BONUS)} pt</strong> pour la bouteille.</p></div>
      <div class="card"><h2>⚔️ À découvert : défis et pari</h2>
        <p>⚔️ <strong>${C.DEFI_MAX_PER_MEMBER} défis</strong> par soirée : on parie qu'une bouteille finira <strong>sous la médiane</strong> des moyennes.
          Gagné : <strong>−${fmt(C.DEFI_SUCCESS_MALUS)} pt</strong> pour elle. Perdu : <strong>−${fmt(C.DEFI_FAIL_MALUS)} pt</strong> pour la bouteille du défieur. Verdict à la révélation.</p>
        <p>🔮 Le propriétaire peut parier la moyenne de sa bouteille : juste à ${fmt(C.PREDICTION_TOLERANCE, 0)} pt près, il annule ${fmt(C.PREDICTION_SHIELD, 0)} pt de défi.</p>
        <p>🗯️ Une note de ${C.EXTREME_NOTE_LOW} ou moins, ou ${C.EXTREME_NOTE_HIGH} ou plus, s'explique en un mot.</p></div>
      <div class="card"><h2>🏆 Les classements et trophées</h2>
        <p><strong>Général</strong> (notes + bonus/malus) · <strong>brut</strong> (notes seules) · <strong>normalisé</strong> (les juges trop sévères ou trop gentils pèsent moins)
          · <strong>olympique</strong> (sans la meilleure ni la pire note).</p>
        <p>⚡ Le plus clivant · 🤝 celui qui met tout le monde corda · 🏷️ la plus belle étiquette · 💰 le meilleur rapport qualité/prix
          · 😇 le brave · 😈 l'enculé · 💸 le raspi (prix deviné) · 🎯 l'empégué (degré deviné) · 🎯 charcleur et 🫏 vier of the night
          · 🍾 le nez de Reims et 🙈 l'œil de taupe (soirée bulles) · 🎤 le tribun · 🔮 le lucide · 🎈 le mytho · ⚔️ le duelliste · 💣 le kamikaze · 🕊️ le diplomate.</p>
        <p class="hint">Les chiffres de cette page sont lus dans la configuration du jeu (v${esc(LHVC.VERSION)}) : ils sont toujours à jour.</p></div>`;
  }

  /* 🎮 Jouer : le jeu tourne sur le téléphone de l'hôte (son serveur), on y entre d'ici */
  function play() {
    if (LOCAL) return playLocal();
    const last = store.get('game_url', '');
    return `<h2 class="page">🎮 Jouer</h2>
      <div class="card">
        <h2>🍷 Rejoindre la soirée</h2>
        <div class="step"><b class="n">1</b><div>Connecte-toi au <strong>Wi-Fi de la soirée</strong> (le partage de connexion de l'hôte, ou la box de la maison).
          Le QR « Wi-Fi » de l'hôte se scanne avec l'appareil photo du téléphone, ou ci-dessous pour lire le nom et le mot de passe.</div></div>
        <div class="step"><b class="n">2</b><div>Scanne le QR <strong>« Vote »</strong> affiché sur le téléphone de l'hôte :</div></div>
        <button class="btn-primary btn-block btn-xl" data-act="scan">📷 Scanner le QR de l'hôte</button>
        <div id="cam"></div><div id="wifi"></div>
        <p class="hint center" style="margin:.8rem 0 .2rem">… ou tape l'adresse affichée sous le QR :</p>
        <form id="f-join" class="row" autocomplete="off">
          <input name="url" inputmode="url" placeholder="ex : 192.168.43.1:3000" value="${esc(last)}" style="margin:0">
          <button class="btn-gold" type="submit" style="flex:0 0 auto">▶ Ouvrir</button>
        </form>
        ${last ? `<a class="btn btn-ghost btn-block" href="${esc(toUrl(last))}">↩️ Revenir à la dernière soirée (${esc(last)})</a>` : ''}
        <p class="hint">Le jeu ne passe pas par Internet : il tourne sur le téléphone de l'hôte, et les notes restent dans la pièce.
          Si le navigateur affiche « non sécurisé », c'est normal (adresse locale).</p>
      </div>
      <div class="card">
        <h2>🎛️ C'est toi qui reçois ?</h2>
        <p>Le jeu s'installe une fois sur ton <strong>Android</strong>, dans l'appli <strong>Termux</strong> (depuis F-Droid), avec
          <code class="cmd">INSTALLER_SAVIM_TERMUX.sh</code> et le zip du jeu dans Téléchargements (le club ou n'importe qui : le jeu est libre). Ensuite, le soir même :</p>
        <div class="step"><b class="n">1</b><div>Active ton partage de connexion (ou connecte-toi à la box).</div></div>
        <div class="step"><b class="n">2</b><div>Dans Termux : <code class="cmd">vinasse</code>. Ton écran d'hôte s'ouvre avec les QR codes.</div></div>
        <div class="step"><b class="n">3</b><div>Animateur → ⚙️ Réglages : <strong>à l'aveugle</strong> ou <strong>tout à découvert</strong>, <strong>avec ou sans télé</strong>.</div></div>
        ${REPO ? `<a class="btn btn-gold btn-block" href="${esc(REPO.zip)}">📦 Télécharger le jeu (zip)</a>
          <a class="btn btn-ghost btn-block" href="${esc(REPO.url)}" target="_blank" rel="noopener">🛠️ Le code sur GitHub : l'adapter à vos envies</a>
          <p class="hint">Sur Android, une fois le zip téléchargé, dans Termux :</p>
          <pre class="cmd-block">termux-setup-storage
pkg install -y unzip && bash &lt;(unzip -p "$(ls -t ~/storage/downloads/*.zip | head -1)" '*INSTALLER_SAVIM_TERMUX.sh')</pre>` : ''}
        <p class="hint">Un essai avant la soirée : <code class="cmd">vinasse-test</code>. Sur PC : <code class="cmd">LANCER_SERVEUR.bat</code> (avec télé) ou
          <code class="cmd">LANCER_TEST_SOIREE_ANDROID.bat</code>.</p>
      </div>
      <div class="card center">
        <h2>🎓 Pas de soirée ce soir ?</h2>
        <p>Entraîne-toi : le quiz du club, 10 questions tirées des fiches.</p>
        <a class="btn btn-primary btn-block" href="#/quiz">Lancer le quiz</a>
      </div>`;
  }
  /* Le site est servi par le jeu : on est déjà sur le Wi-Fi de la soirée, tout est à un clic */
  const playLocal = () => `<h2 class="page">🎮 Jouer</h2>
    <div class="card center">
      <div class="big-emoji">🟢</div>
      <h2>Tu es sur le Wi-Fi de la soirée</h2>
      <p>Ce soir : <strong>${LOCAL.theme === 'bulles' ? '🫧 soirée bulles' : '🍷 soirée vins'}</strong>, <strong>${esc(MODES[LOCAL.anonMode] || LOCAL.anonMode)}</strong>.</p>
      <a class="big-play" href="/">🍷 Mon vote</a>
      <a class="btn btn-ghost btn-block" href="/tv?solo=1">🏆 La révélation</a>
    </div>
    <div class="card">
      <h2>🎛️ Pour l'hôte</h2>
      <div class="grid">
        <a class="tile big" href="/hote"><span class="em">📱</span><strong>Écran de l'hôte</strong><small>Les QR codes à montrer</small></a>
        <a class="tile big" href="/admin"><span class="em">🎛️</span><strong>Animateur</strong><small>Lancer les bouteilles, réglages</small></a>
        <a class="tile big" href="/tv"><span class="em">📺</span><strong>Page télé</strong><small>Si une télé est branchée</small></a>
      </div>
    </div>
    <p class="hint center">Les fiches, le quiz et les règles marchent aussi ici, sans Internet : c'est le téléphone de l'hôte qui les sert.</p>`;

  /* Adresse tapée → URL du jeu. Le jeu est servi en http sur le réseau local. */
  function toUrl(s) {
    let u = String(s || '').trim().replace(/\s+/g, '');
    if (!u) return '';
    if (!/^https?:\/\//i.test(u)) u = 'http://' + u;
    try { const x = new URL(u); return x.origin + (x.pathname === '/' ? '/' : x.pathname) + x.search; } catch { return ''; }
  }
  function openGame(raw) {
    const url = toUrl(raw);
    if (!url) return toast('Adresse illisible. Exemple : 192.168.43.1:3000', 'error');
    store.set('game_url', url.replace(/^https?:\/\//, '').replace(/\/$/, ''));
    location.href = url;
  }
  /* QR Wi-Fi « WIFI:T:WPA;S:nom;P:motdepasse;; » → on affiche le nom et le mot de passe (un site ne peut pas se connecter au Wi-Fi à ta place) */
  function wifiInfo(txt) {
    const get = k => (txt.match(new RegExp(`[;:]${k}:((?:\\\\.|[^;])*)`)) || [])[1]?.replace(/\\(.)/g, '$1') ?? '';
    return { ssid: get('S'), pass: get('P') };
  }
  let camStream = null, camTimer = null;
  function stopCam() {
    clearInterval(camTimer); camTimer = null;
    if (camStream) camStream.getTracks().forEach(t => t.stop());
    camStream = null;
    const box = document.getElementById('cam'); if (box) box.innerHTML = '';
  }
  async function loadJsQR() {
    if (window.jsQR) return;
    await new Promise((ok, ko) => { const s = document.createElement('script'); s.src = 'vendor/jsQR.js'; s.onload = ok; s.onerror = ko; document.head.appendChild(s); });
  }
  async function scan() {
    const box = document.getElementById('cam');
    if (camStream) return stopCam();
    if (!navigator.mediaDevices?.getUserMedia) return toast('Pas d\'accès à la caméra ici : utilise l\'appareil photo du téléphone, ou tape l\'adresse.', 'error');
    try {
      await loadJsQR();
      camStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
    } catch {
      camStream = null;
      return toast('Caméra refusée : autorise-la, ou tape l\'adresse.', 'error');
    }
    box.innerHTML = `<div class="cam"><video playsinline muted></video><div class="frame"></div></div>
      <button class="btn-ghost btn-block" data-act="scan">✖ Arrêter la caméra</button>`;
    const video = box.querySelector('video');
    video.srcObject = camStream; await video.play().catch(() => {});
    const cv = document.createElement('canvas'), ctx = cv.getContext('2d', { willReadFrequently: true });
    camTimer = setInterval(() => {
      if (!video.videoWidth) return;
      cv.width = video.videoWidth; cv.height = video.videoHeight;
      ctx.drawImage(video, 0, 0);
      const code = window.jsQR(ctx.getImageData(0, 0, cv.width, cv.height).data, cv.width, cv.height);
      if (!code?.data) return;
      const txt = code.data.trim();
      if (/^WIFI:/i.test(txt)) {
        const w = wifiInfo(txt);
        stopCam();
        document.getElementById('wifi').innerHTML = `<div class="wifi-box">📶 Réseau : <strong>${esc(w.ssid)}</strong><br>
          🔑 Mot de passe : <strong>${esc(w.pass) || '(aucun)'}</strong>
          ${w.pass ? `<button class="btn-ghost btn-small" data-act="copy" data-txt="${esc(w.pass)}">Copier</button>` : ''}
          <p class="hint">Connecte-toi à ce réseau dans les réglages Wi-Fi, puis scanne le QR « Vote ».</p></div>`;
        return;
      }
      if (/^https?:\/\//i.test(txt)) { stopCam(); toast('QR reconnu, ouverture du jeu…', 'ok'); openGame(txt); return; }
      toast('Ce QR n\'est ni le Wi-Fi ni le vote de la soirée.', 'error');
    }, 250);
  }

  const notFound = () => `<div class="card center"><div class="big-emoji">🤷</div><h2>Page introuvable</h2><a href="#/">Retour à l'accueil</a></div>`;
  const footer = () => `<footer class="site">Lou Honda Vinasse Club · v${esc(LHVC.VERSION)} · fiches et base du SAVIM 2026 ·
    lecture QR : jsQR (Apache 2.0)${REPO ? ` · <a href="${esc(REPO.url)}" target="_blank" rel="noopener">code libre sur GitHub (MIT)</a>` : ''}<br>L'abus d'alcool est dangereux pour la santé, à consommer avec modération.</footer>`;

  /* ---------- Routeur ---------- */
  const ROUTES = [
    [/^$/, home, 'accueil'], [/^apprendre$/, learn, 'apprendre'],
    [/^cepages$/, cepages, 'apprendre'], [/^cepage\/(.+)$/, m => cepage(decodeURIComponent(m[1])), 'apprendre'],
    [/^regions$/, regions, 'apprendre'], [/^region\/(.+)$/, m => region(decodeURIComponent(m[1])), 'apprendre'],
    [/^appellations$/, appellations, 'apprendre'], [/^appellation\/(\d+)$/, m => appellation(m[1]), 'apprendre'],
    [/^bases$/, bases, 'apprendre'],
    [/^grands-domaines$/, grandsDomaines, 'apprendre'], [/^grand-domaine\/(.+)$/, m => grandDomaine(decodeURIComponent(m[1])), 'apprendre'],
    [/^classements$/, classements, 'apprendre'], [/^vocabulaire$/, vocabulaire, 'apprendre'], [/^defauts$/, defauts, 'apprendre'],
    [/^service$/, service, 'apprendre'], [/^bulles$/, bulles, 'apprendre'], [/^rose$/, rose, 'apprendre'], [/^sans-alcool$/, sansAlcool, 'apprendre'], [/^histoire$/, histoire, 'apprendre'], [/^table$/, table, 'apprendre'],
    [/^monde$/, monde, 'apprendre'], [/^pays\/(.+)$/, m => pays(decodeURIComponent(m[1])), 'apprendre'],
    [/^domaines$/, domaines, 'apprendre'], [/^domaine\/(.+)$/, m => domaine(decodeURIComponent(m[1])), 'apprendre'],
    [/^quiz$/, quizView, 'quiz'], [/^bouteille$/, bottleCalc, 'regles'], [/^regles$/, rules, 'regles'], [/^jouer$/, play, 'jouer'],
  ];
  function render() {
    stopCam();
    const path = location.hash.replace(/^#\/?/, '');
    const [re, view, tab] = ROUTES.find(([r]) => r.test(path)) || [null, notFound, ''];
    const m = re ? path.match(re) : null;
    app.innerHTML = view(m) + footer();
    document.querySelectorAll('#tabs a').forEach(a => a.classList.toggle('on', a.dataset.tab === tab));
    const t = { cepages: cepList, appellations: appList, domaines: domList, vocabulaire: gloList, table: tableList }[path];
    if (t) t();
    if (path === 'bouteille') { document.querySelector('[name=zone]').value = store.get('calc', {}).zone ?? 'rhone'; calc(); }
    window.scrollTo(0, 0);
  }

  /* ---------- Événements ---------- */
  document.addEventListener('input', e => {
    if (e.target.id === 'q') {
      const path = location.hash.replace(/^#\/?/, '');
      ({ '': homeSearch, cepages: cepList, appellations: appList, domaines: domList, vocabulaire: gloList, table: tableList }[path] || (() => {}))(e.target.value);
    }
    if (e.target.closest('#f-calc')) calc();
  });
  document.addEventListener('change', e => { if (e.target.closest('#f-calc')) calc(); });
  document.addEventListener('submit', e => {
    if (e.target.id === 'f-join') { e.preventDefault(); openGame(e.target.url.value); }
    if (e.target.id === 'f-calc') e.preventDefault();
  });
  document.addEventListener('click', e => {
    const tf = e.target.closest('[data-tf]');
    if (tf) { tableFilter = tf.dataset.tf; document.querySelectorAll('[data-tf]').forEach(b => b.classList.toggle('on', b === tf)); tableList(document.getElementById('q')?.value || ''); }
    const cf = e.target.closest('[data-cf]'), dr = e.target.closest('[data-dr]'), opt = e.target.closest('[data-opt]'), act = e.target.closest('[data-act]');
    const q = () => document.getElementById('q')?.value || '';
    if (cf) { cepFilter = cf.dataset.cf; document.querySelectorAll('[data-cf]').forEach(b => b.classList.toggle('on', b === cf)); cepList(q()); }
    if (dr) { domReg = dr.dataset.dr; document.querySelectorAll('[data-dr]').forEach(b => b.classList.toggle('on', b === dr)); domList(q()); }
    if (opt) answer(Number(opt.dataset.opt));
    if (!act) return;
    const a = act.dataset.act;
    if (a === 'quiz-next') { quiz.i++; quiz.answered = false; app.innerHTML = quizView() + footer(); window.scrollTo(0, 0); }
    if (a === 'quiz-new') { newQuiz(); app.innerHTML = quizView() + footer(); }
    if (a === 'scan') scan();
    if (a === 'copy') navigator.clipboard?.writeText(act.dataset.txt).then(() => toast('Mot de passe copié', 'ok'), () => {});
  });
  window.addEventListener('hashchange', () => { if (location.hash === '#/quiz' && quiz && quiz.i >= quiz.qs.length) quiz = null; render(); });

  document.getElementById('ver').textContent = `v${LHVC.VERSION}`;
  render();
  // Servi par le jeu ? (jamais sur GitHub Pages, en https : inutile de demander)
  if (location.protocol === 'http:') {
    fetch('/api/meta', { cache: 'no-store' }).then(r => r.json()).then(d => {
      if (!d?.version || d.mode === 'savim') return;
      LOCAL = d;
      document.getElementById('ver').textContent = `🟢 soirée · v${LHVC.VERSION}`;
      const tab = document.querySelector('#tabs [data-tab=jouer]');
      if (tab) tab.innerHTML = '<span>🍷</span>Voter';
      render();
    }).catch(() => {});
  }
  // Hors connexion (https seulement, donc sur GitHub Pages) : le site reste consultable sans réseau
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
