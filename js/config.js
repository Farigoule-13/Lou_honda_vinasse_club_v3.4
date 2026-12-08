/* =========================================================
 * CONFIG — Toutes les règles chiffrées du club.
 * Pour changer une règle, on ne touche QUE ce fichier.
 * ========================================================= */
window.LHVC = window.LHVC || {};

LHVC.Config = Object.freeze({
  ADMIN_PIN: '1664',                       // code de l'onglet Admin

  // --- Notes ---
  NOTE_MIN: 0, NOTE_MAX: 20, NOTE_STEP: 0.5,          // notes sur 20 (v2)

  // --- Prix (règle n°1) : interpolation linéaire par paliers ---
  PRICE_PIVOT: 10,
  PRICE_BONUS_TIERS: [                     // prix < 10 €
    { from: 10, to: 7,    ptsFrom: 0,    ptsTo: 1 },
    { from: 7,  to: 1.99, ptsFrom: 1.01, ptsTo: 3 },
  ],
  PRICE_MALUS_TIERS: [                     // prix > 10 €
    { from: 10, to: 13, ptsFrom: 0,    ptsTo: 1 },
    { from: 13, to: 17, ptsFrom: 1.01, ptsTo: 3 },
  ],
  PRICE_CAP: 3,                            // au-delà des paliers : plafond

  // --- Lieu d'achat (règle n°3) ---
  CAVISTE_MALUS: 0.5,                      // ⚠️ PDF : 0,5 (p.3) contre 0,75 (p.4)

  // --- Distance (règle n°2) ---
  DISTANCE_REF_KEY: 'moscou',              // Marseille→Moscou = 1 point
  DISTANCE_BONUS_AT_REF: 1,
  DISTANCE_BONUS_CAP: 1.5,                 // Australie / Thaïlande = 1,5 point

  // --- Couleur préférée ---
  COLOR_PREF_BONUS: 0.15,                  // + sur les notes données à l'autre couleur

  // --- Degré ---
  DEGREE_TOLERANCE: 0.5,
  DEGREE_MAJORITY_BONUS: 0.5,              // "à voir" dans le PDF

  // --- Compétences ---
  CHARCLAGE_SUCCESS_MALUS: 1,              // pour la bouteille du charclé
  CHARCLAGE_FAIL_MALUS: 1,                 // pour la bouteille du charcleur
  MAX_CHARCLAGES_PER_MEMBER: null,         // null = illimité
  SHIELD_MAX_PER_MEMBER: 2,
  SHIELD_VALUE: 0.5,                       // chaque bouclier annule 0,5 pt de malus de charclage
  SHIELD_FOR_OTHERS: false,                // true = un camarade peut protéger la bouteille d'un autre

  // --- Mode « À découvert » (v2.7) : on sait qui a apporté quoi ---
  DEFI_MAX_PER_MEMBER: 2,                  // ⚔️ défis par soirée
  DEFI_SUCCESS_MALUS: 1,                   // défi gagné (bouteille sous la médiane) : −1 pt pour la bouteille défiée
  DEFI_FAIL_MALUS: 1,                      // défi perdu : −1 pt pour la bouteille du défieur
  PREDICTION_TOLERANCE: 1,                 // 🔮 pari du propriétaire juste à 1 pt près…
  PREDICTION_SHIELD: 1,                    // …= bouclier qui annule 1 pt de défi reçu
  EXTREME_NOTE_LOW: 6,                     // note ≤ 6 ou ≥ 18 : un mot d'explication est demandé
  EXTREME_NOTE_HIGH: 18,

  // --- Bulles (v3.1) : soirée « 🫧 Bulles » (champagne, crémant…) ---
  // En soirée « vins », une bouteille à bulles est HORS CONCOURS (goûtée, notée pour le plaisir, jamais classée).
  // En soirée « bulles », c'est l'inverse : un vin tranquille est hors concours. Barème de prix propre aux bulles :
  BULLES_PRICE_PIVOT: 20,
  BULLES_PRICE_BONUS_TIERS: [              // prix < 20 €
    { from: 20, to: 14, ptsFrom: 0, ptsTo: 1 },
    { from: 14, to: 4, ptsFrom: 1.01, ptsTo: 3 },
  ],
  BULLES_PRICE_MALUS_TIERS: [              // prix > 20 €
    { from: 20, to: 26, ptsFrom: 0, ptsTo: 1 },
    { from: 26, to: 34, ptsFrom: 1.01, ptsTo: 3 },
  ],
  BULLES_COLOR_PREF: false,                // pas de bonus « couleur préférée » en soirée bulles

  // --- Divers ---
  EXCLUDE_OWNER_VOTE: true,                // la note du propriétaire ne compte pas
  CARD_AT_PARTICIPATION: 2,                // carte de membre à la 2e participation

  // Bonus/malus appliqués à chaque classement ("à définir" dans le PDF)
  APPLY_BONUS:      { general: true, normalized: true, olympic: true },
  APPLY_COLOR_PREF: { general: true, normalized: true, olympic: true },

  // --- Mode test : stockage isolé (activé par dev.html) ---
  TEST_MODE: !!window.LHVC_TEST_MODE,
  STORAGE_KEYS: window.LHVC_TEST_MODE
    ? { soiree: 'lhvc_TEST_soiree', registry: 'lhvc_TEST_registry' }
    : { soiree: 'lhvc_soiree_v1',  registry: 'lhvc_registry_v1' },
});