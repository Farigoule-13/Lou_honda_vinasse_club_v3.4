/* =========================================================
 * STICKMAN — Scènes animées « façon jeux Flash » pour les
 * annonces de charclage. Dessinées en SVG (aucune image à
 * télécharger), avec les vrais prénoms. À Marseille, on se
 * charcle… à la boule de pétanque.
 *
 *   reussi : la boule fait CARREAU sur le charclé, qui tombe
 *   perce  : la boule traverse le bouclier, le charclé tombe
 *   bloque : la boule rebondit sur le bouclier (charclé masqué)
 *   rate   : le charcleur se reprend sa propre boule sur la tête
 *
 * Chronologie : élan 0,4 s → lancer 0,9 s → impact ≈ 1,8 s
 * ========================================================= */
window.LHVC = window.LHVC || {};
LHVC.Stickman = (() => {
  const { esc } = LHVC.Client;
  const W = 900, GROUND = 285, TARGET_X = 700;
  const T_THROW = 0.9, T_HIT = 1.8;

  /* Un bonhomme : pieds en (0,0). L'élément .arm pivote à l'épaule. */
  function figure({ cls = '', head = 'round', throwing = false, shield = false }) {
    const headSvg = head === 'bag'
      ? `<g class="bag"><path d="M-24,-176 h48 l-4,48 h-40 z" /><circle cx="-9" cy="-152" r="3.5"/><circle cx="9" cy="-152" r="3.5"/>
           <text x="0" y="-132" text-anchor="middle">?</text></g>`
      : `<circle class="head" cx="0" cy="-152" r="21"/>`;
    const arm = throwing
      ? `<g class="arm throw"><line x1="0" y1="-118" x2="34" y2="-88"/></g>`
      : `<g class="arm"><line x1="0" y1="-118" x2="30" y2="-86"/></g>`;
    const shieldSvg = shield
      ? `<g class="shield"><g class="half left"><path d="M-62,-150 h22 v70 q-11,14 -22,22 z"/></g>
           <g class="half right"><path d="M-40,-150 h22 v70 q-11,8 -22,22 z" transform="translate(-0,0)"/></g>
           <path class="emblem" d="M-40,-140 l7,12 h-14 z"/></g>`
      : '';
    return `<g class="sm ${cls}"><g class="body">
      ${headSvg}
      <line x1="0" y1="-131" x2="0" y2="-62"/>
      <line x1="0" y1="-118" x2="-30" y2="-86"/>${arm}
      <line x1="0" y1="-62" x2="-24" y2="0"/><line x1="0" y1="-62" x2="24" y2="0"/>
      ${shieldSvg}</g></g>`;
  }

  /* Boule de pétanque qui suit une trajectoire (SMIL : fonctionne dans tous les navigateurs) */
  /* from/ctrl/to : points absolus ; then = { rel: 'l40,120', dur } suite relative au point d'arrivée */
  function boule([fx, fy], [cx, cy], [tx, ty], begin, dur, then = null) {
    const path = `M${fx},${fy} Q${cx},${cy} ${tx},${ty}`;
    const second = then ? `<animateMotion path="M${tx},${ty} ${then.rel}" begin="${begin + dur}s" dur="${then.dur}s" fill="freeze"/>` : '';
    return `<g class="boule" opacity="0">
      <set attributeName="opacity" to="1" begin="${begin}s" fill="freeze"/>
      <animateMotion path="${path}" begin="${begin}s" dur="${dur}s" fill="freeze" calcMode="spline" keyTimes="0;1" keySplines=".3 0 .7 1"/>
      ${second}
      <circle r="13" fill="url(#steel)"/><path d="M-12,-3 q12,6 24,0 M-11,4 q11,6 22,0" />
    </g>`;
  }

  const label = (x, text, cls = '') => `<text class="lbl ${cls}" x="${x}" y="${GROUND + 42}" text-anchor="middle">${esc(text)}</text>`;
  const pop = (x, y, text, delay, cls = '') => `<text class="pop ${cls}" x="${x}" y="${y}" text-anchor="middle" style="animation-delay:${delay}s">${esc(text)}</text>`;
  const stars = (x, y, delay) => `<g class="stars" style="animation-delay:${delay}s">
      <text x="${x - 34}" y="${y - 10}">✦</text><text x="${x + 26}" y="${y - 22}">✧</text><text x="${x + 6}" y="${y - 42}">✦</text></g>`;

  /* Décor : terrain de pétanque, cochonnet, bout de mer et la Bonne Mère au loin */
  const decor = `
    <defs>
      <radialGradient id="steel" cx="35%" cy="35%" r="70%"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#b9c2cc"/><stop offset="1" stop-color="#59636e"/></radialGradient>
    </defs>
    <path class="far" d="M330,120 q60,-46 130,-36 q50,10 80,36 z"/>
    <g class="far"><rect x="414" y="64" width="40" height="26"/><rect x="427" y="28" width="14" height="38"/><circle cx="434" cy="21" r="7"/>
      <path d="M760,118 l38,-62 v62 z M796,118 h40 l-6,8 h-30 z"/></g>
    <rect class="sea" x="0" y="120" width="${W}" height="${GROUND - 120}" />
    <path class="wave" d="M0,150 q22,-8 45,0 t45,0 t45,0 t45,0 t45,0 t45,0 t45,0 t45,0 t45,0 t45,0 t45,0 t45,0 t45,0 t45,0 t45,0 t45,0 t45,0 t45,0 t45,0 t45,0"/>
    <rect class="ground" x="0" y="${GROUND}" width="${W}" height="70"/>
    <g class="pebbles">${Array.from({ length: 22 }, (_, i) => `<circle cx="${(i * 41 + 13) % W}" cy="${GROUND + 12 + (i * 7) % 40}" r="${2 + (i % 3)}"/>`).join('')}</g>
    <circle class="cochonnet" cx="560" cy="${GROUND - 6}" r="6"/>`;

  /* Lanceurs : jusqu'à 3 bonshommes, les autres prénoms dans l'étiquette */
  function throwers(names, { cls = '' } = {}) {
    const shown = names.slice(0, 3);
    const xs = shown.map((_, i) => 140 + i * 85);
    const figs = shown.map((_, i) => `<g transform="translate(${xs[i]},${GROUND})">${figure({ cls: `thrower ${cls}`, throwing: true }).replace('class="arm throw"', `class="arm throw" style="animation-delay:${i * 0.25}s"`)}</g>`).join('');
    const center = xs.reduce((a, b) => a + b, 0) / xs.length;
    return { xs, svg: figs + label(center, names.join(' & '), 'who') };
  }

  /* ---------------- Les 4 scènes ---------------- */
  function scene(type, e) {
    const t = throwers(e.charcleurs, { cls: type === 'rate' ? 'oops' : '' });
    let parts = '';
    const start = x => [x + 34, GROUND - 205];
    const HEAD = [TARGET_X - 4, GROUND - 152], SHIELD = [TARGET_X - 44, GROUND - 115];
    const ctrl = (x, h) => [(x + TARGET_X) / 2, GROUND - h];

    if (type === 'reussi') {
      parts += `<g transform="translate(${TARGET_X},${GROUND})">${figure({ cls: 'victim fall' })}</g>`;
      t.xs.forEach((x, i) => { parts += boule(start(x), ctrl(x, 330), HEAD, T_THROW + i * 0.25, 0.9, { rel: `q40,-40 70,${152 - 13}`, dur: .6 }); });
      parts += stars(TARGET_X, GROUND - 175, T_HIT) + pop(TARGET_X - 10, GROUND - 230, 'CARREAU !', T_HIT, 'hit');
      parts += label(TARGET_X, e.charcle, 'victim-lbl') + pop(TARGET_X + 10, GROUND - 40, 'CHARCLÉ !', T_HIT + 0.9, 'stamp-pop');
    }
    if (type === 'perce') {
      parts += `<g transform="translate(${TARGET_X},${GROUND})">${figure({ cls: 'victim fall late', shield: true }).replace('class="shield"', 'class="shield breaks"')}</g>`;
      t.xs.forEach((x, i) => { parts += boule(start(x), ctrl(x, 320), SHIELD, T_THROW + i * 0.25, 0.9, { rel: `l40,-30 q30,0 50,${145 - 13}`, dur: .7 }); });
      parts += pop(TARGET_X - 40, GROUND - 230, 'CRAC !', T_HIT, 'hit') + stars(TARGET_X, GROUND - 175, T_HIT + 0.3);
      parts += label(TARGET_X, e.charcle, 'victim-lbl') + pop(TARGET_X + 10, GROUND - 40, 'CHARCLÉ !', T_HIT + 1.1, 'stamp-pop');
    }
    if (type === 'bloque') {
      parts += `<g transform="translate(${TARGET_X},${GROUND})">${figure({ cls: 'victim proud', head: 'bag', shield: true }).replace('class="shield"', 'class="shield glow"')}</g>`;
      t.xs.forEach((x, i) => { parts += boule(start(x), ctrl(x, 320), SHIELD, T_THROW + i * 0.25, 0.9, { rel: `q-120,-170 -250,${115 - 13}`, dur: 1.1 }); });
      parts += pop(TARGET_X - 40, GROUND - 230, 'BOING !', T_HIT, 'block');
      parts += label(TARGET_X, '???', 'mystery') + pop(t.xs[0], GROUND - 215, '?', T_HIT + 1, 'think');
    }
    if (type === 'rate') {
      parts += `<g transform="translate(${TARGET_X},${GROUND})">${figure({ cls: 'victim shrug', head: 'bag' })}</g>` + label(TARGET_X, '???', 'mystery');
      t.xs.forEach((x, i) => {
        parts += boule(start(x), [x + 90, GROUND - 470], [x + 2, GROUND - 175], T_THROW + i * 0.25, 1.1,
                       { rel: `q40,-40 90,${175 - 13}`, dur: .6 });
      });
      parts += stars(t.xs[0], GROUND - 175, T_HIT + 0.2) + pop(t.xs[0] + 40, GROUND - 240, 'PEUCHÈRE !', T_HIT + 0.3, 'oops-txt');
    }
    return `<svg class="stick-scene ${type}" viewBox="0 0 ${W} 340" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      ${decor}${t.svg}${parts}</svg>`;
  }

  return { scene };
})();
