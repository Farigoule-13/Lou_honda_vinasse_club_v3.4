/* =========================================================
 * AUTH — Codes secrets des membres (hachés), sessions,
 * blocage anti-force brute. Les sessions sont enregistrées
 * dans server/data/auth.json : un redémarrage du serveur ne
 * déconnecte personne.
 * file = null → rien n'est écrit sur disque (tests).
 * ========================================================= */
const crypto = require('crypto');
const { createJsonFile } = require('./file-storage');

function createAuth(file, { maxFails = 5, lockMs = 60_000, maxLockMs = 15 * 60_000, now = Date.now } = {}) {
  const store = createJsonFile(file, { pins: {}, sessions: {} });
  const data = () => store.get();
  const save = () => store.set(data());
  const fails = new Map();                                  // « identifiant|appareil » → { count, until, strikes }

  const hash = (pin, salt) => crypto.createHash('sha256').update(`${salt}:${pin}`).digest('hex');

  /* ---- Anti-force brute ----
     Le compteur est tenu PAR APPAREIL (adresse IP) : un farceur qui se trompe exprès
     ne bloque que lui-même, jamais l'animateur ou le copain visé.
     Le blocage double à chaque récidive (1 min, 2 min, 4 min… jusqu'à 15 min). */
  const failKey = (id, ip) => `${id}|${ip || ''}`;
  function lockedMessage(id) {
    const f = fails.get(id);
    if (f && f.until > now()) {
      const sec = Math.ceil((f.until - now()) / 1000);
      return `Trop d'essais. Réessaie dans ${sec > 90 ? `${Math.ceil(sec / 60)} min` : `${sec} s`}.`;
    }
    return null;
  }
  function recordFail(id) {
    const f = fails.get(id) || { count: 0, until: 0, strikes: 0 };
    f.count += 1;
    if (f.count >= maxFails) {
      f.strikes += 1;
      f.until = now() + Math.min(lockMs * 2 ** (f.strikes - 1), maxLockMs);
      f.count = maxFails - 1;                                // après un blocage : un seul essai avant le suivant
    }
    fails.set(id, f);
    if (fails.size > 5000) fails.clear();                    // garde-fou mémoire
  }

  /* ---- Codes des membres (clé = nom en minuscules) ---- */
  function setPin(memberKey, pin) {
    const salt = crypto.randomBytes(8).toString('hex');
    data().pins[memberKey] = { salt, hash: hash(pin, salt) };
    save();
  }
  const hasPin = memberKey => !!data().pins[memberKey]?.hash;

  /* L'animateur « débloque » un membre qui a oublié son code :
     le prochain code tapé par ce membre devient son nouveau code. */
  function clearPin(memberKey) {
    data().pins[memberKey] = { salt: null, hash: null };
    for (const [t, s] of Object.entries(data().sessions)) if (s.memberKey === memberKey) delete data().sessions[t];
    save();
  }

  function checkPin(memberKey, pin, ip) {
    const id = failKey(`m:${memberKey}`, ip);
    const locked = lockedMessage(id);
    if (locked) return { ok: false, error: locked };
    const entry = data().pins[memberKey];
    if (entry && !entry.hash) { setPin(memberKey, pin); return { ok: true, claimed: true }; }
    if (!entry || hash(pin, entry.salt) !== entry.hash) {
      recordFail(id);
      return { ok: false, error: 'Nom ou code incorrect.' };
    }
    fails.delete(id);
    return { ok: true };
  }

  /* ---- Code animateur ---- */
  function checkAdmin(pin, expected, ip) {
    const id = failKey('admin', ip);
    const locked = lockedMessage(id);
    if (locked) return { ok: false, error: locked };
    if (String(pin) !== String(expected)) { recordFail(id); return { ok: false, error: 'Code incorrect.' }; }
    fails.delete(id);
    return { ok: true };
  }

  /* ---- Sessions ---- */
  function newSession(info) {
    const token = crypto.randomBytes(16).toString('hex');
    data().sessions[token] = { ...info, at: now() };
    save();
    return token;
  }
  const getSession = token => (token && data().sessions[token]) || null;
  function endSession(token) { delete data().sessions[token]; save(); }

  function removeMember(memberKey) {
    delete data().pins[memberKey];
    for (const [t, s] of Object.entries(data().sessions)) if (s.memberKey === memberKey) delete data().sessions[t];
    save();
  }
  function resetMembers() {
    data().pins = {};
    for (const [t, s] of Object.entries(data().sessions)) if (s.role === 'member') delete data().sessions[t];
    save();
  }

  /* Sauvegarde : codes (hachés) + sessions. À la restauration, l'animateur
     qui restaure garde sa session (sinon il serait déconnecté). */
  const dump = () => structuredClone(data());
  function load(d) {
    const admins = Object.fromEntries(Object.entries(data().sessions).filter(([, s]) => s.role === 'admin'));
    store.set({ pins: { ...(d?.pins || {}) }, sessions: { ...(d?.sessions || {}), ...admins } });
  }

  return { dump, load, setPin, hasPin, clearPin, checkPin, checkAdmin, newSession, getSession, endSession, removeMember, resetMembers };
}

module.exports = { createAuth };
