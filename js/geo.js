/* =========================================================
 * GEO — Zones viticoles + distance à vol d'oiseau (haversine)
 * Coordonnées APPROXIMATIVES (centre de la zone) : à ajuster.
 * ========================================================= */
LHVC.Geo = (() => {
  const MARSEILLE = { lat: 43.2965, lon: 5.3698 };

  const LOCATIONS = [
    // France
    { key: 'provence',   group: 'France', label: 'Provence',               lat: 43.50, lon: 6.00 },
    { key: 'rhone',      group: 'France', label: 'Vallée du Rhône',        lat: 44.90, lon: 4.85 },
    { key: 'languedoc',  group: 'France', label: 'Languedoc-Roussillon',   lat: 43.60, lon: 3.30 },
    { key: 'corse',      group: 'France', label: 'Corse',                  lat: 42.00, lon: 9.00 },
    { key: 'bordeaux',   group: 'France', label: 'Bordeaux',               lat: 44.84, lon: -0.58 },
    { key: 'sudouest',   group: 'France', label: 'Sud-Ouest (Cahors…)',    lat: 44.45, lon: 1.44 },
    { key: 'bourgogne',  group: 'France', label: 'Bourgogne',              lat: 47.02, lon: 4.84 },
    { key: 'beaujolais', group: 'France', label: 'Beaujolais',             lat: 46.10, lon: 4.60 },
    { key: 'jura',       group: 'France', label: 'Jura',                   lat: 46.70, lon: 5.55 },
    { key: 'savoie',     group: 'France', label: 'Savoie',                 lat: 45.60, lon: 6.00 },
    { key: 'loire',      group: 'France', label: 'Val de Loire',           lat: 47.39, lon: 0.69 },
    { key: 'alsace',     group: 'France', label: 'Alsace',                 lat: 48.08, lon: 7.36 },
    { key: 'champagne',  group: 'France', label: 'Champagne',              lat: 49.04, lon: 3.96 },
    // Europe
    { key: 'piemont',    group: 'Europe', label: 'Italie – Piémont',       lat: 44.70, lon: 8.00 },
    { key: 'toscane',    group: 'Europe', label: 'Italie – Toscane',       lat: 43.50, lon: 11.25 },
    { key: 'rome',       group: 'Europe', label: 'Italie – Rome / Latium', lat: 41.90, lon: 12.50 },
    { key: 'sicile',     group: 'Europe', label: 'Italie – Sicile',        lat: 37.50, lon: 14.00 },
    { key: 'rioja',      group: 'Europe', label: 'Espagne – Rioja',        lat: 42.47, lon: -2.45 },
    { key: 'douro',      group: 'Europe', label: 'Portugal – Douro/Porto', lat: 41.15, lon: -8.60 },
    { key: 'moselle',    group: 'Europe', label: 'Allemagne – Moselle',    lat: 49.90, lon: 7.00 },
    { key: 'valais',     group: 'Europe', label: 'Suisse – Valais',        lat: 46.20, lon: 7.40 },
    { key: 'autriche',   group: 'Europe', label: 'Autriche',               lat: 48.20, lon: 16.37 },
    { key: 'tokaj',      group: 'Europe', label: 'Hongrie – Tokaj',        lat: 48.12, lon: 21.40 },
    { key: 'grece',      group: 'Europe', label: 'Grèce',                  lat: 37.98, lon: 23.73 },
    { key: 'moscou',     group: 'Europe', label: 'Russie – Moscou',        lat: 55.76, lon: 37.62 },
    { key: 'georgie',    group: 'Europe', label: 'Géorgie',                lat: 41.70, lon: 44.80 },
    // Monde
    { key: 'liban',      group: 'Monde',  label: 'Liban – Bekaa',          lat: 33.85, lon: 35.90 },
    { key: 'afriquesud', group: 'Monde',  label: 'Afrique du Sud',         lat: -33.93, lon: 18.86 },
    { key: 'californie', group: 'Monde',  label: 'USA – Californie',       lat: 38.30, lon: -122.30 },
    { key: 'chili',      group: 'Monde',  label: 'Chili',                  lat: -33.45, lon: -70.67 },
    { key: 'argentine',  group: 'Monde',  label: 'Argentine – Mendoza',    lat: -32.89, lon: -68.83 },
    { key: 'australie',  group: 'Monde',  label: 'Australie',              lat: -34.50, lon: 138.95 },
    { key: 'nz',         group: 'Monde',  label: 'Nouvelle-Zélande',       lat: -41.50, lon: 173.95 },
    { key: 'chine',      group: 'Monde',  label: 'Chine – Ningxia',        lat: 38.47, lon: 106.27 },
    { key: 'thailande',  group: 'Monde',  label: 'Thaïlande',              lat: 14.40, lon: 101.40 },
  ];
  const byKey = Object.fromEntries(LOCATIONS.map(l => [l.key, l]));

  function haversineKm(a, b) {
    const R = 6371, rad = d => d * Math.PI / 180;
    const dLat = rad(b.lat - a.lat), dLon = rad(b.lon - a.lon);
    const h = Math.sin(dLat / 2) ** 2 +
              Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }

  const distanceFromMarseille = (lat, lon) => haversineKm(MARSEILLE, { lat, lon });

  function refDistance() {
    const ref = byKey[LHVC.Config.DISTANCE_REF_KEY];
    return distanceFromMarseille(ref.lat, ref.lon);
  }

  function options() {
    const groups = [...new Set(LOCATIONS.map(l => l.group))];
    return `<option value="">— Inconnue (pas de bonus) —</option>` +
      groups.map(g => `<optgroup label="${g}">` +
        LOCATIONS.filter(l => l.group === g)
          .map(l => `<option value="${l.key}">${l.label}</option>`).join('') +
        `</optgroup>`).join('') +
      `<option value="custom">📍 Autre (coordonnées GPS)</option>`;
  }

  function resolve(key, lat, lon) {
    if (key === 'custom') {
      const la = parseFloat(lat), lo = parseFloat(lon);
      return (isNaN(la) || isNaN(lo)) ? { lat: null, lon: null } : { lat: la, lon: lo };
    }
    const l = byKey[key];
    return l ? { lat: l.lat, lon: l.lon } : { lat: null, lon: null };
  }

  const labelOf = key => key === 'custom' ? 'GPS perso' : (byKey[key]?.label ?? '—');

  return { distanceFromMarseille, refDistance, options, resolve, labelOf, haversineKm };
})();