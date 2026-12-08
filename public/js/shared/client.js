/* =========================================================
 * CLIENT — Briques partagées par le téléphone, la télé et
 * la page animateur : appels au serveur, jeton, messages,
 * QR codes, petites fonctions de mise en forme.
 * ========================================================= */
window.LHVC = window.LHVC || {};

LHVC.Client = (() => {
  /* ---------- Appels au serveur ---------- */
  function createApi(tokenKey) {
    const store = {
      get: () => { try { return localStorage.getItem(tokenKey); } catch { return null; } },
      set: t => { try { localStorage.setItem(tokenKey, t); } catch { /* navigation privée */ } },
      clear: () => { try { localStorage.removeItem(tokenKey); } catch { /* idem */ } },
    };
    async function call(method, url, body) {
      const headers = { 'Content-Type': 'application/json' };
      const t = store.get();
      if (t) headers.Authorization = `Bearer ${t}`;
      try {
        const res = await fetch(url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), cache: 'no-store' });
        const data = await res.json().catch(() => ({ ok: false, error: 'Réponse illisible du serveur' }));
        return { status: res.status, data };
      } catch {
        return { status: 0, data: { ok: false, error: 'Serveur injoignable 📡' } };
      }
    }
    return {
      get: (url, params) => call('GET', params ? `${url}?${new URLSearchParams(params)}` : url),
      post: (url, body = {}) => call('POST', url, body),
      getToken: store.get, setToken: store.set, clearToken: store.clear,
      hasToken: () => !!store.get(),
    };
  }

  /* ---------- Interrogation régulière du serveur ---------- */
  function poller(fn, ms) {
    let timer = null, busy = false;
    const run = async () => { if (busy) return; busy = true; try { await fn(); } finally { busy = false; } };
    return {
      start() { this.stop(); run(); timer = setInterval(run, ms); },
      stop() { clearInterval(timer); timer = null; },
      now: run,
    };
  }

  /* ---------- Mise en forme ---------- */
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (x, d = 2) => (x == null || Number.isNaN(Number(x)) ? '—' : Number(x).toFixed(d).replace('.', ','));
  const fmtNote = x => (x == null ? '—' : (Number.isInteger(x) ? String(x) : fmt(x, 1)));
  const num = v => Number.parseFloat(String(v ?? '').replace(',', '.'));

  function toast(msg, type = 'info', ms = 3200) {
    let t = document.getElementById('toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; document.body.appendChild(t); }
    t.textContent = msg;
    t.className = `toast show ${type}`;
    clearTimeout(t._h);
    t._h = setTimeout(() => { t.className = 'toast'; }, ms);
  }

  /* ---------- QR code (bibliothèque MIT embarquée : js/vendor/qrcode.js) ---------- */
  function qrSvg(text, { ecc = 'M', margin = 2 } = {}) {
    if (!window.qrcode) return '<p>QR indisponible</p>';
    window.qrcode.stringToBytes = window.qrcode.stringToBytesFuncs['UTF-8'];
    const q = window.qrcode(0, ecc);
    q.addData(String(text), 'Byte');
    q.make();
    return q.createSvgTag({ cellSize: 4, margin, scalable: true });
  }

  /* Compte à rebours lisible (« 0:25 ») à partir des horloges serveur/client */
  function countdown(nextAt, serverNow) {
    if (!nextAt) return null;
    const ms = Math.max(0, nextAt - serverNow);
    const s = Math.ceil(ms / 1000);
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }

  /* Phrase courte d'une annonce de charclage (récapitulatif télé et journal du téléphone) */
  function annonceLine(e, bottle) {
    const and = list => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} et ${list[list.length - 1]}`);
    const many = e.charcleurs.length > 1;
    const pts = x => `${fmt(x, Number.isInteger(x) ? 0 : 1)} pt${x > 1 ? 's' : ''}`;
    const who = esc(and(e.charcleurs));
    return {
      reussi: `🎯 <strong>${who}</strong> ${many ? 'ont' : 'a'} fait carreau sur <strong>${esc(e.charcle)}</strong> · −${pts(e.malus)} sur la n°${bottle}`,
      perce: `💥 <strong>${who}</strong> ${many ? 'ont' : 'a'} pété le bouclier de <strong>${esc(e.charcle)}</strong> · −${pts(e.malus)} sur la n°${bottle}`,
      bloque: `🛡️ <strong>${who}</strong> ${many ? 'avaient' : 'avait'} vu juste… mais le bouclier tient bon sur la n°${bottle}`,
      rate: `🤡 <strong>${who}</strong> ${many ? 'se sont' : 's’est'} planté${many ? 's' : ''}, peuchère · −${pts(e.malus)} sur ${many ? 'leur' : 'sa'} propre bouteille`,
    }[e.type] || '';
  }

  return { createApi, poller, esc, fmt, fmtNote, num, toast, qrSvg, countdown, annonceLine };
})();
