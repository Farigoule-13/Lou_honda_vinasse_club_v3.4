/* =========================================================
 * FAKE PHONES — Simule N téléphones qui s'inscrivent et votent.
 *   node tools/fake-phones.js 9                       (serveur local)
 *   node tools/fake-phones.js 9 http://192.168.1.42:3000
 * Les faux membres utilisent le code 0000. Mode « tickets » :
 * générez d'abord les tickets, les bots les prendront dans l'ordre.
 * ========================================================= */
const N = Number(process.argv[2]) || 9;
const BASE = (process.argv[3] || 'http://localhost:3000').replace(/\/$/, '');
const NAMES = ['Marius', 'Fanny', 'César', 'Panisse', 'Escartefigue', 'Honorine', 'Norine', 'Félix', 'Titine', 'Momo', 'Zézette'];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = arr => arr[Math.floor(Math.random() * arr.length)];

async function call(method, url, body, token) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const r = await fetch(BASE + url, { method, headers, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, data: await r.json() };
}

let meta = {};
async function bot(i, ticket) {
  const name = NAMES[i] || `Bot${i}`, bias = rnd(-3, 3);
  await sleep(i * 400);
  let r = await call('POST', '/api/register', {
    name, bottleNum: 100 + i, ticket, pin: '0000',
    color: Math.random() < 0.6 ? 'rouge' : 'blanc', favColor: Math.random() < 0.6 ? 'rouge' : 'blanc',
    price: rnd(3, 18).toFixed(2), degree: rnd(11.5, 14.5).toFixed(1),
    shop: Math.random() < 0.3 ? 'caviste' : 'supermarche', location: pick(['', 'rhone', 'bordeaux', 'chili', 'provence']),
    origin: pick(['Syrah', 'Grenache, Syrah – Côtes-du-Rhône', 'Merlot', 'Chardonnay', 'Carménère', 'Rosé du cousin']),
    pitch: pick(['', 'Trouvée en promo, peuchère', 'Le vin du mariage de ma cousine', 'Conseillée par le caviste du coin']),   // mode à découvert
    prediction: Math.random() < 0.7 ? (Math.round(rnd(9, 16) * 2) / 2).toFixed(1) : '',
  });
  if (!r.data.ok) r = await call('POST', '/api/login', { name, pin: '0000' });
  if (!r.data.ok) return console.log(`❌ ${name} : ${r.data.error}`);
  const token = r.data.token;
  console.log(`🤖 ${name} connecté${r.data.bottleNum ? ` (bouteille n°${r.data.bottleNum})` : ''}`);
  for (;;) {
    try {
      await sleep(rnd(1500, 3000));
      const me = await call('GET', '/api/me', null, token);
      if (me.status === 401) return console.log(`👋 ${name} déconnecté (soirée réinitialisée ?)`);
      const d = me.data;
      if (!d.ok || d.revealed) continue;
      if (d.phase === 'fin' && !d.hasLabelVoted) {
        const choices = d.bottleNums.filter(n => n !== d.me.bottleNum);
        await call('POST', '/api/label', { bottleNum: pick(choices) }, token);
        continue;
      }
      if (d.open && d.phase === 'fin' && !d.hasPitchVoted) {
        await call('POST', '/api/pitch', { bottleNum: pick(d.bottleNums.filter(n => n !== d.me.bottleNum)) }, token);
        continue;
      }
      if (d.currentBottle == null || d.hasVoted) continue;
      if (d.open) {                                                     // à découvert : le propriétaire présente, les autres notent
        if (d.isOwner) continue;
        await sleep(rnd(2000, 7000));
        const note = Math.min(20, Math.max(0, Math.round((rnd(7, 18) + bias) * 2) / 2));
        const extreme = note <= meta.extremeLow || note >= meta.extremeHigh;
        const v = await call('POST', '/api/vote', {
          bottleNum: d.currentBottle, note, mot: extreme ? pick(['Bouchonné', 'Fada', 'Piquette', 'Nectar', 'Trop sucré']) : pick(['', '', 'Fruité', 'Boisé']),
          defi: d.me.defisLeft > 0 && !d.noSkill && Math.random() < 0.2,
        }, token);
        console.log(v.data.ok ? `🗳️  ${name} a voté (n°${d.currentBottle})` : `⚠️  ${name} : ${v.data.error}`);
        continue;
      }
      await sleep(rnd(2000, 7000));                                    // temps de dégustation 🍷
      let skill = '';
      if (!d.isOwner && Math.random() < 0.2 && d.others.length) skill = `charcle:${pick(d.others).key}`;
      if (d.isOwner && d.me.shieldsLeft > 0 && Math.random() < 0.4) skill = 'shield:1';
      const v = await call('POST', '/api/vote', {
        bottleNum: d.currentBottle, skill,
        note: Math.min(20, Math.max(0, Math.round((rnd(8, 17) + bias) * 2) / 2)),
        degreeGuess: rnd(11.5, 14.5).toFixed(1), priceGuess: rnd(4, 16).toFixed(2),
      }, token);
      console.log(v.data.ok ? `🗳️  ${name} a voté (n°${d.currentBottle})` : `⚠️  ${name} : ${v.data.error}`);
    } catch {
      console.log(`📡 ${name} : serveur injoignable, nouvelle tentative…`);
      await sleep(3000);
    }
  }
}

(async () => {
  console.log(`Lancement de ${N} faux téléphones vers ${BASE}…`);
  // Mode tickets : il faut un code animateur pour lire la liste des tickets
  let tickets = [];
  meta = (await call('GET', '/api/meta')).data;
  if (meta.anonMode === 'tickets') {
    const pin = process.env.LHVC_ADMIN_PIN || '1664';
    const a = (await call('POST', '/api/admin/login', { pin })).data;
    if (a.ok) tickets = (await call('GET', '/api/admin/tickets', null, a.token)).data.list.filter(t => !t.used);
  }
  await Promise.all([...Array(N)].map((_, i) => bot(i, tickets[i]?.token)));
})();
