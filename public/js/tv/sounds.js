/* =========================================================
 * SOUNDS — Petits effets sonores synthétisés (aucun fichier).
 * Les navigateurs n'autorisent le son qu'après un clic ou une
 * touche : cliquez une fois sur la télé (ex. « Plein écran »).
 * Touche S ou bouton 🔊 : couper / remettre le son.
 * ========================================================= */
window.LHVC = window.LHVC || {};
LHVC.Sounds = (() => {
  let ctx = null;
  let on = (() => { try { return localStorage.getItem('lhvc_tv_sound') !== 'off'; } catch { return true; } })();

  const unlock = () => {
    try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); } catch { /* pas de son */ }
  };
  ['click', 'keydown', 'pointerdown'].forEach(ev => document.addEventListener(ev, unlock));

  function tone(freq, start, dur, { type = 'triangle', vol = .25, slideTo = null } = {}) {
    const t0 = ctx.currentTime + start, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + .02); g.gain.exponentialRampToValueAtTime(.001, t0 + dur);
    o.connect(g).connect(ctx.destination); o.start(t0); o.stop(t0 + dur + .05);
  }

  const SFX = {
    reussi: () => { [523, 659, 784].forEach((f, i) => tone(f, i * .14, .22)); tone(1047, .45, .9, { vol: .3 }); tone(80, 2.5, .25, { type: 'square', vol: .35 }); },
    perce:  () => { tone(1800, 0, .4, { type: 'square', vol: .12, slideTo: 300 }); [523, 659, 784, 1047].forEach((f, i) => tone(f, .5 + i * .14, .25)); },
    bloque: () => { [1568, 2093, 1568].forEach((f, i) => tone(f, i * .18, .6, { type: 'sine', vol: .2 })); },
    rate:   () => { [392, 370, 349].forEach((f, i) => tone(f, i * .45, .42, { type: 'sawtooth', vol: .15 })); tone(330, 1.35, 1.1, { type: 'sawtooth', vol: .15, slideTo: 250 }); },
  };

  return {
    play(type) { if (!on || !ctx) return; try { SFX[type]?.(); } catch { /* rien */ } },
    toggle() { on = !on; try { localStorage.setItem('lhvc_tv_sound', on ? 'on' : 'off'); } catch { /* rien */ } return on; },
    isOn: () => on,
  };
})();
