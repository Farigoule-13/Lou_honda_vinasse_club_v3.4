/* =========================================================
 * FILE STORAGE — Imite localStorage, mais écrit dans un fichier.
 * file = null → stockage en mémoire (tests).
 * ========================================================= */
const fs = require('fs');
const path = require('path');

function writeAtomic(file, text) {
  const tmp = `${file}.tmp`;
  try {
    fs.writeFileSync(tmp, text);
    fs.renameSync(tmp, file);            // écriture atomique
  } catch {
    fs.writeFileSync(file, text);        // repli (antivirus Windows qui verrouille le fichier…)
  }
}

function readJson(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return fallback; }
}

function createFileStorage(file) {
  let data = {};
  if (file) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    data = readJson(file, {});
  }
  const flush = () => { if (file) writeAtomic(file, JSON.stringify(data)); };
  return {
    getItem: k => (Object.prototype.hasOwnProperty.call(data, k) ? data[k] : null),
    setItem: (k, v) => { data[k] = String(v); flush(); },
    removeItem: k => { delete data[k]; flush(); },
    clear: () => { data = {}; flush(); },
  };
}

/* Petit fichier JSON clé/valeur (réglages, codes, tickets) */
function createJsonFile(file, defaults) {
  let data = structuredClone(defaults);
  if (file) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    data = { ...data, ...readJson(file, {}) };
  }
  return {
    get: () => data,
    set: next => { data = next; if (file) writeAtomic(file, JSON.stringify(data, null, 2)); },
  };
}

module.exports = { createFileStorage, createJsonFile, writeAtomic };
