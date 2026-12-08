/* =========================================================
 * STORAGE — Lecture et écriture uniquement, sans logique métier
 * ========================================================= */
LHVC.Storage = (() => {
  const K = LHVC.Config.STORAGE_KEYS;

  function read(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      console.error('[Storage] lecture impossible', key, e);
      return fallback;
    }
  }
  const write = (key, value) => localStorage.setItem(key, JSON.stringify(value));

  return {
    loadSoiree:   () => read(K.soiree, null),
    saveSoiree:   s  => write(K.soiree, s),
    loadRegistry: () => read(K.registry, {}),
    saveRegistry: r  => write(K.registry, r),
    clearSoiree:  () => localStorage.removeItem(K.soiree),
    exportAll: () => JSON.stringify({
      exportedAt: new Date().toISOString(),
      soiree: read(K.soiree, null),
      registry: read(K.registry, {}),
    }, null, 2),
    importAll: json => {
      const d = JSON.parse(json);
      if (d.soiree) write(K.soiree, d.soiree);
      if (d.registry) write(K.registry, d.registry);
    },
  };
})();