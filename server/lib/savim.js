/* =========================================================
 * SAVIM — Mode « version portable » : le serveur tourne sur le
 * téléphone Android de l'hôte (Termux), qui partage sa connexion.
 * Les autres se connectent à ce partage et votent comme d'habitude.
 *
 * Activation :  LHVC_MODE=savim node server.js   (ou ./LANCER_SAVIM.sh)
 *
 * Ce fichier regroupe tout ce qui est propre au mode SAVIM, pour
 * ajouter facilement les règles à venir sans toucher au reste.
 * ========================================================= */
const SAVIM = Object.freeze({
  name: 'SAVIM',
  /* Réglages appliqués au 1er démarrage d'une soirée en mode SAVIM
     (l'animateur peut ensuite les changer dans l'onglet ⚙️). */
  defaults: {
    sansTele: true,          // pas de télé : nouvelles et révélation sur les téléphones
    anonMode: 'tirage',      // le serveur tire le numéro : rien à imprimer
  },
  /* Règles spécifiques à SAVIM : À COMPLÉTER (détails à venir). */
  rules: {},
});

const isSavim = (env = process.env, argv = process.argv) =>
  String(env.LHVC_MODE || '').toLowerCase() === 'savim' || argv.includes('--savim');

/* Au démarrage : applique les réglages SAVIM tant que la soirée n'a pas commencé */
function applyDefaults(settings, memberCount) {
  if (memberCount > 0) return false;
  settings.update({ ...settings.get(), ...SAVIM.defaults });
  return true;
}

module.exports = { SAVIM, isSavim, applyDefaults };
