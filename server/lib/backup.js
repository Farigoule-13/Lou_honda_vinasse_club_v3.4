/* =========================================================
 * BACKUP — Sauvegardes complètes de la partie, pour reprendre
 * exactement où on en était (membres, bouteilles, votes,
 * codes secrets, téléphones connectés, réglages, diapo…).
 *
 *  • Automatiques : server/data/sauvegardes/ (une toutes les
 *    2 minutes au plus pendant la soirée + à chaque étape clé).
 *  • Manuelles : téléchargées depuis la page animateur.
 * dir = null → rien n'est écrit sur disque (tests).
 * ========================================================= */
const fs = require('fs');
const path = require('path');
const { writeAtomic } = require('./file-storage');

const FORMAT = 'lhvc-sauvegarde';
const NAME_RX = /^lhvc_\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}_[a-z-]+\.json$/;

function stamp(d) {
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}_${p(d.getHours())}-${p(d.getMinutes())}-${p(d.getSeconds())}`;
}

/* Vérifie qu'un objet ressemble à une sauvegarde (nouvelle ou ancienne v1) */
function validate(obj) {
  if (!obj || typeof obj !== 'object') return 'Fichier illisible.';
  const s = obj.soiree;
  if (!s || typeof s !== 'object' || typeof s.members !== 'object' || typeof s.bottles !== 'object' || !Array.isArray(s.votes))
    return "Ce fichier n'est pas une sauvegarde du club.";
  for (const v of s.votes) {
    if (!s.members[v.voterKey] || !s.bottles[v.bottleNum]) return 'Sauvegarde incohérente (vote orphelin).';
  }
  for (const b of Object.values(s.bottles)) if (!s.members[b.ownerKey]) return 'Sauvegarde incohérente (bouteille sans propriétaire).';
  return null;
}

/* Petit résumé lisible d'une sauvegarde */
function summary(obj) {
  const s = obj.soiree;
  return {
    savedAt: obj.savedAt || obj.exportedAt || null,
    members: Object.keys(s.members).length,
    bottles: Object.keys(s.bottles).length,
    tasted: new Set(s.votes.map(v => v.bottleNum)).size,
    votes: s.votes.length,
    revealed: !!s.revealed,
    full: obj.format === FORMAT,
  };
}

function createBackups(dir, { keep = 60, minIntervalMs = 120_000, now = () => new Date() } = {}) {
  if (dir) fs.mkdirSync(dir, { recursive: true });
  let lastAuto = 0;

  function write(obj, reason) {
    if (!dir) return null;
    const name = `lhvc_${stamp(now())}_${reason}.json`;
    writeAtomic(path.join(dir, name), JSON.stringify(obj));
    prune();
    return name;
  }

  function prune() {
    const files = list();
    files.slice(keep).forEach(f => { try { fs.unlinkSync(path.join(dir, f.name)); } catch { /* déjà supprimé */ } });
  }

  /* Sauvegarde automatique, au plus une fois par intervalle (sauf force) */
  function auto(collect, reason = 'auto', force = false) {
    const t = now().getTime();
    if (!force && t - lastAuto < minIntervalMs) return null;
    lastAuto = t;
    return write(collect(), reason);
  }

  function list() {
    if (!dir) return [];
    return fs.readdirSync(dir).filter(f => NAME_RX.test(f)).sort().reverse().map(name => {
      let info = null;
      try { info = summary(JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8'))); } catch { /* fichier abîmé */ }
      return { name, reason: name.replace(/^lhvc_[\d_-]+_/, '').replace('.json', ''), ...(info || { broken: true }) };
    });
  }

  function read(name) {
    if (!dir || !NAME_RX.test(String(name))) return null;
    try { return JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8')); } catch { return null; }
  }

  return { write, auto, list, read };
}

module.exports = { createBackups, validate, summary, FORMAT };
