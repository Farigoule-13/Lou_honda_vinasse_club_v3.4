/* =========================================================
 * PHONE VIEWS — Gabarits HTML du téléphone (aucune logique réseau)
 * ========================================================= */
window.Phone = window.Phone || {};

Phone.Views = (() => {
  const { esc, fmt, fmtNote, annonceLine } = LHVC.Client;

  const seg = (name, items, checked) => `<div class="seg">${items.map(([v, txt]) =>
    `<label><input type="radio" name="${name}" value="${v}" ${v === checked ? 'checked' : ''} required><span>${txt}</span></label>`).join('')}</div>`;

  const stepper = (name, { step, placeholder, value = '', start }) => `
    <div class="stepper" data-step="${step}" data-start="${start}">
      <button type="button" data-step-dir="-1" aria-label="moins">−</button>
      <input name="${name}" type="text" inputmode="decimal" autocomplete="off" placeholder="${placeholder}" value="${value}" required>
      <button type="button" data-step-dir="1" aria-label="plus">+</button>
    </div>`;

  /* Petite échelle d'humeur pour la note sur 20 */
  function mood(n, max) {
    const r = n / max;
    if (r < 0.25) return '🤮 Une purge, peuchère';
    if (r < 0.45) return '😕 Bof, ça se boit';
    if (r < 0.6) return '🙂 Correct, sans plus';
    if (r < 0.75) return '😋 Il est bon, té';
    if (r < 0.9) return '🤩 Je suis fada de ce vin';
    return '👑 Nectar de la Bonne Mère';
  }

  const modeHelp = {
    tirage: "À l'inscription, ton téléphone te donnera un <strong>numéro secret</strong> : glisse ta bouteille dans le sac qui porte ce numéro.",
    tickets: "Pioche un <strong>ticket</strong> dans l'urne et scanne son QR code avec l'appareil photo : ton numéro se remplit tout seul.",
    manuel: "Pioche un numéro dans l'urne, garde-le secret et tape-le à l'inscription.",
    decouvert: "Ce soir, <strong>tout est à découvert</strong> : chacun sait qui a apporté quoi. Inscris ta bouteille, puis tu la présenteras aux copains 🎤",
  };

  /* ---------------- Écrans d'accueil ---------------- */
  const loading = () => `<div class="card center"><img class="logo-big" src="/public/img/logo.jpg" alt=""><p>Chargement…</p></div>`;

  const serverDown = () => `
    <div class="card center"><div class="big-emoji">📡</div><h2>Serveur injoignable</h2>
      <p>Vérifie que ton téléphone est connecté au <strong>Wi-Fi de la soirée</strong>, puis réessaie.</p>
      <button class="btn-primary btn-block" data-action="reload">Réessayer</button></div>`;

  function home(meta, notice = '') {
    const ticketsMode = meta.anonMode === 'tickets';
    return `
      <div class="card center">
        <img class="logo-big" src="/public/img/logo.jpg" alt="Logo du club">
        <h2>Bienvenue au club, collègue</h2>
        ${meta.anonMode === 'decouvert' ? '' : '<p class="hint">Tu es seul dans l\'isoloir : dégun ne voit ton écran.</p>'}
        ${notice ? `<p class="notice err">${notice}</p>` : ''}
        ${meta.theme === 'bulles' ? '<p class="notice">🫧 Ce soir, c’est <strong>soirée bulles</strong> : champagne, crémant, prosecco, cava…</p>' : ''}
        <p class="notice">${modeHelp[meta.anonMode]}</p>
        ${ticketsMode ? '' : '<button class="btn-primary btn-block btn-xl" data-go="register">🆕 Je m’inscris</button>'}
        <button class="btn-ghost btn-block" data-go="login">🔑 Déjà inscrit : je me reconnecte</button>
        <a class="btn btn-ghost btn-block" href="/club/">📚 Le site du club : fiches, quiz, règles</a>
      </div>`;
  }

  /* 🌸 Trois couleurs, et 🫧 les bulles (hors concours en soirée « vins », le thème en soirée « bulles ») */
  const COLOR_OPTS = [['rouge', '🍷 Rouge'], ['blanc', '🥂 Blanc'], ['rose', '🌸 Rosé']];
  /* 🧃 Une bouteille sans alcool : goûtée et notée, toujours hors concours (pour Sam qui conduit, ou une future maman) */
  const sansAlcoolField = (on = false) => `<label class="check"><input type="checkbox" name="sansAlcool" value="1" ${on ? 'checked' : ''}>
      <span>🧃 <strong>Sans alcool</strong> <small>(vin désalcoolisé, 0,0 %…)</small><br><small>Goûtée et notée, mais hors concours. Indique 0 pour le degré.</small></span></label>`;
  function bullesField(meta, value = '') {
    const bulles = meta.theme === 'bulles';
    const opts = bulles
      ? [['champagne', '🍾 Champagne'], ['cremant', '🥂 Crémant'], ['autre', '🫧 Autres bulles (prosecco, cava, pét-nat…)'], ['', '🍷 Vin tranquille (hors concours)']]
      : [['', '🍷 Non, un vin tranquille'], ['champagne', '🍾 Champagne'], ['cremant', '🥂 Crémant'], ['autre', '🫧 Autres bulles (prosecco, cava, pét-nat…)']];
    const v = value ?? (bulles ? 'champagne' : '');
    return `<label class="field">${bulles ? 'Quelles bulles ?' : '🫧 Des bulles ?'}
        <select name="bulles">${opts.map(([k, t]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      <p class="hint">${bulles ? 'Ce soir, on goûte des bulles. Un vin tranquille est goûté mais <strong>hors concours</strong>.'
        : 'Une bouteille à bulles est goûtée et notée, mais <strong>hors concours</strong> : elle ne compte dans aucun classement.'}</p>`;
  }

  function register(meta, ticket) {
    const manual = meta.anonMode === 'manuel';
    return `
      <div class="card"><h2>📝 Inscription${ticket ? ' · ticket scanné ✅' : ''}</h2>
        <form id="f-register" autocomplete="off" novalidate>
          <label class="field">Ton prénom <input name="name" maxlength="30" required autocapitalize="words"></label>
          ${manual ? `<label class="field">Numéro pioché dans l'urne <input name="bottleNum" type="text" inputmode="numeric" pattern="[0-9]*" required></label>` : ''}
          <label class="field">Ta bouteille ${seg('color', COLOR_OPTS)}</label>
          ${bullesField(meta, meta.theme === 'bulles' ? 'champagne' : '')}
          ${sansAlcoolField()}
          <div class="row">
            <label class="field">Prix (€) <input name="price" type="text" inputmode="decimal" placeholder="7,50" required></label>
            <label class="field">Degré (%) <input name="degree" type="text" inputmode="decimal" placeholder="13" required></label>
          </div>
          <label class="field">Achetée ${seg('shop', [['supermarche', '🛒 Supermarché'], ['caviste', '🍇 Caviste']], 'supermarche')}</label>
          <label class="field">Provenance <span class="sub">(cépage, appellation… facultatif)</span>
            <input name="origin" maxlength="100" placeholder="ex : Syrah – Côtes-du-Rhône"></label>
          <label class="field">Région ou pays <span class="sub">(bonus distance)</span>
            <select name="location">${meta.locationOptionsHtml}</select></label>
          <div id="custom-coords" class="row hidden">
            <label class="field">Latitude <input name="lat" type="text" inputmode="decimal"></label>
            <label class="field">Longitude <input name="lon" type="text" inputmode="decimal"></label>
          </div>
          <label class="field">Ta couleur préférée ${seg('favColor', COLOR_OPTS)}</label>
          ${meta.anonMode === 'decouvert' ? openFields(meta) : ''}
          <div class="row">
            <label class="field">Code secret <span class="sub">(4 chiffres)</span>
              <input name="pin" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="4" required></label>
            <label class="field">Confirme <input name="pin2" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="4" required></label>
          </div>
          <p class="hint">Ton prénom et ce code servent à te reconnecter si tu fermes la page.</p>
          <button class="btn-primary btn-block btn-xl" type="submit">Valider</button>
          <button class="btn-ghost btn-block" type="button" data-go="home">Retour</button>
        </form>
      </div>`;
  }

  /* À découvert : l'accroche (le pitch, en une phrase) et le pari du propriétaire */
  const openFields = (meta, b = {}) => `
    <label class="field">🎤 Ton accroche <span class="sub">(une phrase pour la présenter, facultatif)</span>
      <input name="pitch" maxlength="140" value="${esc(b.pitch || '')}" placeholder="ex : le vin du mariage de mon cousin"></label>
    <label class="field">🔮 Ton pari : la moyenne qu'elle aura <span class="sub">(sur ${meta.note.max}, facultatif)</span>
      ${stepper('prediction', { step: 0.5, placeholder: 'ex : 13', start: 12, value: b.prediction == null ? '' : String(b.prediction).replace('.', ',') }).replace(' required', '')}</label>
    <p class="hint">Pari juste à ${String(meta.predictionTolerance).replace('.', ',')} pt près : il annule un défi gagné contre ta bouteille. Il reste secret jusqu'à la fin de son vote.</p>`;

  const login = meta => `
    <div class="card"><h2>🔑 Reconnexion</h2>
      <form id="f-login" autocomplete="off">
        <label class="field">Ton prénom
          <select name="name" required><option value="">— Choisis —</option>
            ${meta.names.map(n => `<option value="${esc(n)}">${esc(n)}</option>`).join('')}</select></label>
        <label class="field">Ton code secret <input name="pin" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="4" required></label>
        <p class="hint">Code oublié ? L'animateur peut te débloquer : tu choisiras alors un nouveau code.</p>
        <button class="btn-primary btn-block" type="submit">Me connecter</button>
        <button class="btn-ghost btn-block" type="button" data-go="home">Retour</button>
      </form>
    </div>`;

  /* Numéro secret : visible uniquement en maintenant le doigt dessus */
  const holdBox = numHtml => `
    <div class="hold" data-hold>
      <div class="hold-cover">👆 Maintiens ton doigt ici<br><small>vérifie que personne ne regarde</small></div>
      <div class="hold-value">${numHtml}</div>
    </div>`;

  function secret(r) {
    const n = r.bottleNum;
    if (r.mode === 'decouvert') return `
      <div class="card center">
        <div class="big-emoji">🥂</div>
        <h2>Bienvenue ${esc(r.name)} !</h2>
        <p>Participation n°${r.participations}.</p>
        ${r.giveCard ? '<p class="notice">🎉 2e participation : va réclamer ta <strong>carte de membre</strong> !</p>' : ''}
        <p>Ta bouteille porte le <strong class="secret-num" style="font-size:2rem">n°${n}</strong></p>
        <p class="hint">Pose-la avec les autres, étiquette bien visible. Quand elle sera servie, tu la présenteras aux copains 🎤</p>
        <button class="btn-primary btn-block btn-xl" data-action="joined">✅ C'est parti</button>
      </div>`;
    const what = {
      tirage: 'Glisse ta bouteille dans le <strong>sac qui porte ce numéro</strong>, puis pose-le avec les autres.',
      tickets: 'Glisse ton <strong>ticket</strong> dans le sac avec ta bouteille.',
      manuel: 'Ton numéro est bien enregistré.',
    }[r.mode];
    return `
      <div class="card center">
        <div class="big-emoji">🥂</div>
        <h2>Bienvenue ${esc(r.name)} !</h2>
        <p>Participation n°${r.participations}.</p>
        ${r.giveCard ? '<p class="notice">🎉 2e participation : va réclamer ta <strong>carte de membre</strong> !</p>' : ''}
        <h3>Ton numéro secret</h3>
        ${holdBox(`<span class="secret-num">${n}</span>`)}
        <p class="hint" data-hold-text>${what}</p>
        <p class="hint">En sortant de l'isoloir, tu peux couper le Wi-Fi : ton téléphone se souvient de toi.</p>
        <button class="btn-primary btn-block btn-xl" data-action="joined">✅ C'est fait, je rejoins le salon</button>
      </div>`;
  }

  /* ---------------- Écran principal ---------------- */
  const topWho = d => (d.open ? `👤 ${esc(d.me.name)} · ⚔️ ${d.me.defisLeft}` : `👤 ${esc(d.me.name)} · 🛡️ ${d.me.shieldsLeft}`);

  const progress = d => (d.currentBottle == null ? '' : `${d.progress.voted} / ${d.progress.total} ont voté`);

  const waiting = d => `
    <div class="card center">
      <div class="big-emoji">⏳</div>
      <h2>${{ accueil: 'Tranquille, la dégustation va commencer', pret: 'Zou, la partie est lancée !' }[d.phase] || 'Té, attends la prochaine bouteille'}</h2>
      <p class="hint">Tu peux couper le Wi-Fi et retourner au salon. ${d.sansTele
        ? 'Quand une bouteille est servie, reviens dans l’isoloir et rouvre cette page.'
        : 'Quand la télé annonce une bouteille, reviens dans l’isoloir et rouvre cette page.'}</p>
    </div>`;

  /* Journal des charclages déjà annoncés (les mêmes phrases que sur la télé, rien de plus).
     seen = nombre d'annonces déjà lues sur ce téléphone : les suivantes sont marquées « nouveau ». */
  function news(d, seen = 0) {
    if (!d.news?.length) return '';
    const items = d.news.map((a, i) => a.events.map(e =>
      `<li class="${e.type}${i >= seen ? ' fresh' : ''}">${annonceLine(e, a.bottle)}</li>`).join('')).reverse().join('');
    return `<details class="card news" open>
      <summary><strong>📣 Les nouvelles du charclage</strong> <span class="pill">${d.news.length}</span></summary>
      <ul class="news-list">${items}</ul></details>`;
  }

  /* Corriger SA bouteille (faute de frappe), tant qu'elle n'est pas en dégustation */
  function fixBottle(meta, b) {
    const v = x => esc(String(x ?? '').replace('.', ','));
    return `
      <div class="sheet-bg" data-sheet>
        <div class="sheet">
          <h2 style="margin-top:0">✏️ Corriger ma bouteille</h2>
          <p class="hint">${b.pitch !== undefined ? 'Le numéro de ta bouteille ne change pas.' : 'Ton numéro secret ne change pas : la bouteille reste dans le même sac.'}</p>
          <form id="f-bottle" autocomplete="off" novalidate>
            <label class="field">Ta bouteille ${seg('color', COLOR_OPTS, b.color)}</label>
            ${bullesField(meta, b.bulles || '')}
            ${sansAlcoolField(b.sansAlcool)}
            <div class="row">
              <label class="field">Prix (€) <input name="price" type="text" inputmode="decimal" value="${v(b.price)}" required></label>
              <label class="field">Degré (%) <input name="degree" type="text" inputmode="decimal" value="${v(b.degree)}" required></label>
            </div>
            <label class="field">Achetée ${seg('shop', [['supermarche', '🛒 Supermarché'], ['caviste', '🍇 Caviste']], b.shop)}</label>
            <label class="field">Provenance <input name="origin" maxlength="100" value="${esc(b.origin || '')}"></label>
            <label class="field">Région ou pays <select name="location">${meta.locationOptionsHtml}</select></label>
            <div id="custom-coords" class="row ${b.locationKey === 'custom' ? '' : 'hidden'}">
              <label class="field">Latitude <input name="lat" type="text" inputmode="decimal" value="${b.locationKey === 'custom' ? v(b.lat) : ''}"></label>
              <label class="field">Longitude <input name="lon" type="text" inputmode="decimal" value="${b.locationKey === 'custom' ? v(b.lon) : ''}"></label>
            </div>
            ${b.pitch !== undefined ? openFields(meta, b) : ''}
            <button class="btn-primary btn-block btn-xl" type="submit">Enregistrer</button>
            <button class="btn-ghost btn-block" type="button" data-action="close-sheet">Annuler</button>
          </form>
        </div>
      </div>`;
  }

  function skillOptions(d) {
    const opts = ['<option value="">— Aucune —</option>'];
    if (d.isOwner) {
      for (let i = 1; i <= d.me.shieldsLeft; i++) opts.push(`<option value="shield:${i}">🛡️ Utiliser ${i} bouclier${i > 1 ? 's' : ''}</option>`);
    } else if (d.me.charclagesLeft !== 0) {
      d.others.forEach(o => opts.push(`<option value="charcle:${esc(o.key)}">🎯 Charcler ${esc(o.name)}</option>`));
    }
    return opts.join('');
  }

  function vote(d, meta) {
    const n = meta.note, start = (n.min + n.max) / 2;
    const ownerHint = d.isOwner
      ? `🤫 C'est la tienne. Note-la normalement pour rester discret${meta.excludeOwnerVote ? ' : ta note ne compte pas' : ''}. Tu peux poser un bouclier.`
      : `🎯 Charclage réussi : −${meta.charclageSuccess} pt pour sa bouteille. Raté : −${meta.charclageFail} pt pour la tienne.`;
    return `
      <div class="card vote-card">
        <div class="bottle-head"><span class="label">Bouteille</span><span class="num">n°${d.currentBottle}</span></div>
        <form id="f-vote" autocomplete="off" novalidate>
          <div class="note-box">
            <div class="note-value"><output id="note-out">${fmtNote(start)}</output><small> / ${n.max}</small></div>
            <div class="note-mood" id="note-mood">${mood(start, n.max)}</div>
            <div class="note-ctrl">
              <button type="button" class="btn-ghost" data-note="-1">−</button>
              <input name="note" type="range" min="${n.min}" max="${n.max}" step="${n.step}" value="${start}">
              <button type="button" class="btn-ghost" data-note="1">+</button>
            </div>
          </div>
          ${d.currentHC ? `<p class="notice">${d.currentSansAlcool ? '🧃' : '🫧'} <strong>Hors concours</strong> : ${d.currentSansAlcool ? 'une bouteille sans alcool' : meta.theme === 'bulles' ? 'un vin tranquille ce soir' : 'des bulles'} !
            Note-la pour le plaisir, elle ne compte dans aucun classement. Pas de devinette ni de compétence.</p>` : `
          <label class="field">Degré estimé (%) ${stepper('degreeGuess', { step: 0.5, placeholder: 'ex : 13', start: 12.5 })}</label>
          <label class="field">Prix estimé (€) ${stepper('priceGuess', { step: 0.5, placeholder: 'ex : 7,50', start: meta.theme === 'bulles' ? 15 : 7 })}</label>
          ${meta.theme === 'bulles' ? `<label class="field">🍾 À ton avis, c'est du champagne ? ${seg('champGuess', [['oui', '🍾 Oui'], ['non', '🥂 Non'], ['', '🤷 Aucune idée']], '')}</label>` : ''}
          ${d.noSkill
            ? '<p class="notice">⏰ Cette bouteille a déjà été annoncée avant ton arrivée : tu la notes, mais sans charclage.</p>'
            : `<label class="field">Compétence secrète <select name="skill">${skillOptions(d)}</select></label>
          <p class="hint skill-hint">${ownerHint}</p>`}`}
          <button class="btn-primary btn-block btn-xl" type="submit">🗳️ Voter</button>
        </form>
        <p id="progress" class="hint center">${progress(d)}</p>
      </div>`;
  }

  function recapRows(v, meta) {
    const skill = v.skillLabel || 'Aucune';
    if (v.degreeGuess == null || Number.isNaN(v.degreeGuess)) return `<table class="recap">
      <tr><td>Note</td><td>${fmtNote(v.note)} / ${meta.note.max}</td></tr><tr><td>Statut</td><td>🫧 hors concours</td></tr></table>`;
    return `<table class="recap">
      <tr><td>Note</td><td>${fmtNote(v.note)} / ${meta.note.max}</td></tr>
      ${v.champGuess ? `<tr><td>Champagne ?</td><td>${v.champGuess === 'oui' ? '🍾 Oui' : '🥂 Non'}</td></tr>` : ''}
      <tr><td>Degré estimé</td><td>${fmt(v.degreeGuess, 1)} %</td></tr>
      <tr><td>Prix estimé</td><td>${fmt(v.priceGuess)} €</td></tr>
      <tr><td>Compétence</td><td>${esc(skill)}</td></tr></table>`;
  }

  const confirmSheet = (v, meta, bottle) => `
    <div class="sheet-bg" data-sheet>
      <div class="sheet">
        <h2 style="margin-top:0">Bouteille n°${bottle} : on valide ?</h2>
        ${recapRows(v, meta)}
        <button class="btn-primary btn-block btn-xl" data-action="confirm-vote">✅ Confirmer mon vote</button>
        <button class="btn-ghost btn-block" data-action="close-sheet">Corriger</button>
      </div>
    </div>`;

  function voted(d, meta) {
    const v = d.myVote;
    const skill = v.charcleTarget ? `🎯 Charclage de ${v.charcleTarget}` : v.shields ? `🛡️ ${v.shields} bouclier(s)` : 'Aucune';
    const last = d.phase === 'fin';
    return `
      <div class="card center">
        <div class="big-emoji">✅</div>
        <h2>Vote enregistré, à la bonne heure · n°${d.currentBottle}</h2>
        ${recapRows({ ...v, skillLabel: skill }, meta)}
        <p id="progress" class="hint">${progress(d)}</p>
        <p id="countdown" class="notice ${d.nextAt ? '' : 'hidden'}"></p>
        <p class="notice">🚪 Tu peux couper le Wi-Fi et retourner au salon. Au prochain passage dans l'isoloir,
          reconnecte-toi au Wi-Fi et rouvre simplement cette page : tu tomberas directement sur le vote.</p>
        ${d.locked || last ? `<p class="hint">🔒 Tout le monde a voté : les votes sont verrouillés. ${d.sansTele ? 'Les charclages sont annoncés ci-dessous 👇' : 'Regarde la télé 📺'}</p>`
          : '<button class="btn-ghost btn-block" data-action="retract">✏️ Modifier mon vote</button>'}
      </div>`;
  }

  const finished = d => `
    <div class="card center">
      <div class="big-emoji">🎉</div>
      <h2>Oh fan, tout est goûté !</h2>
      <p>Vote pour la plus belle étiquette ci-dessous, puis ${d?.sansTele ? 'attends que l’animateur lance la révélation : elle s’affichera ici.' : 'regarde la télé pour la révélation.'}</p>
    </div>`;

  function revealed(d) {
    const r = d.myResult;
    return `
      <div class="card center">
        <img class="logo-big" src="/public/img/logo.jpg" alt="">
        <h2>${d.sansTele ? 'Les résultats sont là, té !' : 'Les résultats sont sur la télé, té !'}</h2>
        ${r ? `<p>Ta bouteille finit <strong>${r.rank}${r.rank === 1 ? 're' : 'e'} sur ${r.of}</strong> au classement général
              (${fmt(r.score)} pts).</p>` : ''}
        <a class="btn-primary btn-block btn-xl as-btn" href="/tv?solo=1">🏆 ${d.sansTele ? 'Voir toute la révélation' : 'Suivre la révélation sur mon téléphone'}</a>
        <p class="hint">Trophées, classements et podium${d.sansTele ? ' : fais défiler les diapos à ton rythme' : ', au rythme de l’animateur'}. Tourne ton téléphone en paysage.</p>
        <p class="hint">Merci d'avoir joué, et à la prochaine 🍷⚓</p>
      </div>`;
  }

  /* L'étiquette : toutes les bouteilles sont listées (cacher la sienne trahirait son numéro) */
  const label = (d, open) => (!d.bottleNums.length ? '' : `
    <details class="card" ${open ? 'open' : ''}>
      <summary><strong>🏷️ Vote pour la plus belle étiquette</strong> <span class="hint">(une seule fois)</span></summary>
      <form id="f-label" class="row" style="margin-top:.6rem;align-items:flex-end">
        <select name="bottleNum" required><option value="">Bouteille…</option>
          ${d.bottleNums.map(n => `<option value="${n}">N°${n}</option>`).join('')}</select>
        <button class="btn-primary" type="submit" style="flex:0 0 auto">Voter</button>
      </form>
    </details>`);

  const menuSheet = d => `
    <div class="sheet-bg" data-sheet>
      <div class="sheet">
        <h2 style="margin-top:0">Menu</h2>
        ${d?.open ? `<h3>Ma bouteille : n°${d.me.bottleNum}</h3>` : `<h3>Mon numéro secret</h3>
        ${holdBox('<span class="secret-num" data-my-num></span>')}`}
        ${d?.myBottle?.editable
          ? '<button class="btn-ghost btn-block" data-action="fix-bottle">✏️ Corriger ma bouteille (prix, degré…)</button>'
          : '<p class="hint">✏️ La fiche de ta bouteille ne se corrige plus une fois sa dégustation lancée.</p>'}
        <a class="btn btn-ghost btn-block" href="/club/">📚 Le site du club : fiches, quiz, règles</a>
        <button class="btn-ghost btn-block" data-action="logout">🚪 Me déconnecter</button>
        <button class="btn-ghost btn-block" data-action="close-sheet">Fermer</button>
      </div>
    </div>`;

  return { loading, serverDown, home, register, login, secret, waiting, vote, voted, finished, revealed,
           label, confirmSheet, menuSheet, topWho, progress, mood, news, fixBottle };
})();
