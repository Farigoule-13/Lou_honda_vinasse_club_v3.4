/* =========================================================
 * UI COMMON — Fonctions d'affichage partagées
 * ========================================================= */
LHVC.UI = {};
LHVC.UI.Common = (() => {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const fmt = (x, d = 2) => (x == null || isNaN(x)) ? '—' : Number(x).toFixed(d);
  const signed = x => (x > 0 ? '+' : '') + fmt(x);
  const medal = i => ['🥇', '🥈', '🥉'][i] ?? (i + 1);

  function toast(msg, type = 'info') {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.className = `toast ${type}`;
    clearTimeout(t._timer);
    t._timer = setTimeout(() => t.classList.add('hidden'), 3500);
  }

  /* ⚠️ Les cellules sont du HTML brut : échapper avec esc() avant ! */
  const table = (headers, rows) =>
    `<table><thead><tr>${headers.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead>
     <tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;

  const formData = form => Object.fromEntries(new FormData(form).entries());

  function memberOptions(members, { exclude = [], placeholder = '— Choisis ton nom —' } = {}) {
    return `<option value="">${placeholder}</option>` +
      Object.entries(members)
        .filter(([k]) => !exclude.includes(k))
        .sort((a, b) => a[1].name.localeCompare(b[1].name))
        .map(([k, m]) => `<option value="${esc(k)}">${esc(m.name)}</option>`).join('');
  }

  const radios = (name, values) => values.map((v, i) =>
    `<label><input type="radio" name="${name}" value="${v}" ${i === 0 ? 'required' : ''}> ${v}</label>`).join('');

  return { esc, fmt, signed, medal, toast, table, formData, memberOptions, radios };
})();