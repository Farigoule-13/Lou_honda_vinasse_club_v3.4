/* =========================================================
 * CHARCLAGE — Animations plein écran sur la télé quand tout
 * le monde a voté pour une bouteille :
 *   🎯 réussi  : charcleurs + charclé démasqué
 *   💥 percé   : réussi malgré un bouclier → charcleurs + charclé
 *   🛡️ bloqué  : le bouclier annule tout → charcleurs seulement
 *   🤡 raté    : charcleurs seulement
 * Chaque annonce n'est jouée qu'une fois (mémorisée sur la télé).
 * ========================================================= */
window.LHVC = window.LHVC || {};
LHVC.Charclage = (() => {
  const { esc, fmt } = LHVC.Client;
  const SHOW_MS = 9500;
  const el = () => document.getElementById('ann');
  let SEEN_KEY = 'lhvc_tv_annonces_vues';
  let queue = [], playing = false, timers = [];

  const and = list => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} et ${list[list.length - 1]}`);
  const plural = (n, one, many) => (n > 1 ? many : one);
  const pts = x => `${fmt(x, Number.isInteger(x) ? 0 : 1)} pt${x > 1 ? 's' : ''}`;

  const line = LHVC.Client.annonceLine;      // phrase courte (récapitulatif), partagée avec le téléphone

  /* Écran plein : scène stickman + texte */
  const TITLES = {
    reussi: 'Carreau ! Charclage réussi',
    perce: 'Oh fan ! Le bouclier a pété',
    bloque: 'Té ! Le bouclier tient bon',
    rate: 'Peuchère… charclage raté',
  };
  function card(e, bottle, i, n) {
    const names = `<strong>${esc(and(e.charcleurs))}</strong>`;
    const many = e.charcleurs.length > 1;
    const text = {
      reussi: `${names} ${many ? 'ont' : 'a'} démasqué <strong class="victim-name">${esc(e.charcle)}</strong>, propriétaire de la bouteille n°${bottle}`,
      perce: `${names} ${many ? 'ont' : 'a'} démasqué <strong class="victim-name">${esc(e.charcle)}</strong> malgré son bouclier (bouteille n°${bottle})`,
      bloque: `${names} ${many ? 'avaient' : 'avait'} vu juste sur la bouteille n°${bottle}… mais dégun ne saura à qui elle est 🤫`,
      rate: `${names} ${many ? 'se sont trompés' : 's’est trompé'} sur la bouteille n°${bottle}`,
    }[e.type];
    const foot = {
      reussi: `−${pts(e.malus)} pour sa bouteille`,
      perce: `🛡️ ×${e.shields} n’a pas suffi · −${pts(e.malus)} pour sa bouteille`,
      bloque: 'Aucun malus : le bouclier a tout arrêté',
      rate: `−${pts(e.malus)} sur ${many ? 'leur' : 'sa'} propre bouteille`,
    }[e.type];
    return `<div class="box">
        <div class="scene-wrap">${LHVC.Stickman.scene(e.type, e)}</div>
        <div class="ttl">${TITLES[e.type]}</div>
        <div class="who">${text}</div>
        <div class="foot">${foot}</div>
      </div>${n > 1 ? `<div class="count">Annonce ${i + 1} / ${n}</div>` : ''}`;
  }

  function next() {
    const box = el();
    if (!queue.length) { playing = false; box.classList.add('hidden'); return; }
    playing = true;
    const { e, bottle, i, n } = queue.shift();
    box.className = `ann ${e.type}`;
    box.innerHTML = card(e, bottle, i, n);
    LHVC.Sounds?.play(e.type);
    timers.push(setTimeout(() => { box.classList.add('out'); timers.push(setTimeout(next, 450)); }, SHOW_MS));
  }

  /* Appelé à chaque rafraîchissement de la télé */
  function update(annonces) {
    if (!annonces) return;
    const key = JSON.stringify(annonces);
    let seen = '';
    try { seen = localStorage.getItem(SEEN_KEY) || ''; } catch { /* rien */ }
    if (seen === key) return;
    try { localStorage.setItem(SEEN_KEY, key); } catch { /* rien */ }
    const n = annonces.events.length;
    annonces.events.forEach((e, i) => queue.push({ e, bottle: annonces.bottle, i, n }));
    if (!playing) next();
  }

  const recap = a => (!a ? '' : `<div class="recap-ann">${a.events.map(e => `<div class="${e.type}">${line(e, a.bottle)}</div>`).join('')}</div>`);

  const setSeenKey = k => { SEEN_KEY = k; };

  /* Coupe tout (utilisé par la démo quand on change de scène) */
  function cancel() {
    timers.forEach(clearTimeout); timers = []; queue = []; playing = false;
    const box = el(); box.className = 'ann hidden'; box.innerHTML = '';
  }

  return { update, recap, line, setSeenKey, cancel };
})();
