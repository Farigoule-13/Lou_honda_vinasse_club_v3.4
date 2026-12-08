/* Règles du club, générées depuis js/config.js par tools/build_site.js (v3.4).
 * Le code animateur n'est volontairement PAS copié : ce site est public. */
window.LHVC = window.LHVC || {};
LHVC.VERSION = "3.4";
LHVC.Config = Object.freeze({
  "NOTE_MIN": 0,
  "NOTE_MAX": 20,
  "NOTE_STEP": 0.5,
  "PRICE_PIVOT": 10,
  "PRICE_BONUS_TIERS": [
    {
      "from": 10,
      "to": 7,
      "ptsFrom": 0,
      "ptsTo": 1
    },
    {
      "from": 7,
      "to": 1.99,
      "ptsFrom": 1.01,
      "ptsTo": 3
    }
  ],
  "PRICE_MALUS_TIERS": [
    {
      "from": 10,
      "to": 13,
      "ptsFrom": 0,
      "ptsTo": 1
    },
    {
      "from": 13,
      "to": 17,
      "ptsFrom": 1.01,
      "ptsTo": 3
    }
  ],
  "PRICE_CAP": 3,
  "CAVISTE_MALUS": 0.5,
  "DISTANCE_REF_KEY": "moscou",
  "DISTANCE_BONUS_AT_REF": 1,
  "DISTANCE_BONUS_CAP": 1.5,
  "COLOR_PREF_BONUS": 0.15,
  "DEGREE_TOLERANCE": 0.5,
  "DEGREE_MAJORITY_BONUS": 0.5,
  "CHARCLAGE_SUCCESS_MALUS": 1,
  "CHARCLAGE_FAIL_MALUS": 1,
  "MAX_CHARCLAGES_PER_MEMBER": null,
  "SHIELD_MAX_PER_MEMBER": 2,
  "SHIELD_VALUE": 0.5,
  "SHIELD_FOR_OTHERS": false,
  "DEFI_MAX_PER_MEMBER": 2,
  "DEFI_SUCCESS_MALUS": 1,
  "DEFI_FAIL_MALUS": 1,
  "PREDICTION_TOLERANCE": 1,
  "PREDICTION_SHIELD": 1,
  "EXTREME_NOTE_LOW": 6,
  "EXTREME_NOTE_HIGH": 18,
  "BULLES_PRICE_PIVOT": 20,
  "BULLES_PRICE_BONUS_TIERS": [
    {
      "from": 20,
      "to": 14,
      "ptsFrom": 0,
      "ptsTo": 1
    },
    {
      "from": 14,
      "to": 4,
      "ptsFrom": 1.01,
      "ptsTo": 3
    }
  ],
  "BULLES_PRICE_MALUS_TIERS": [
    {
      "from": 20,
      "to": 26,
      "ptsFrom": 0,
      "ptsTo": 1
    },
    {
      "from": 26,
      "to": 34,
      "ptsFrom": 1.01,
      "ptsTo": 3
    }
  ],
  "BULLES_COLOR_PREF": false,
  "EXCLUDE_OWNER_VOTE": true,
  "CARD_AT_PARTICIPATION": 2,
  "APPLY_BONUS": {
    "general": true,
    "normalized": true,
    "olympic": true
  },
  "APPLY_COLOR_PREF": {
    "general": true,
    "normalized": true,
    "olympic": true
  }
});
