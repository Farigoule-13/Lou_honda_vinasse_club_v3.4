/* =========================================================
 * ANDROID — Mode « soirée sur le téléphone de l'hôte » (v2.7) :
 * le serveur de la SOIRÉE (vote, défis, révélation) tourne dans
 * Termux sur l'Android de l'hôte, qui partage sa connexion ou est
 * branché au Wi-Fi de la maison. Pas de PC, pas de télé.
 * (À ne pas confondre avec le mode SAVIM, qui sert l'appli du salon.)
 *
 * Activation :  LHVC_MODE=android node server.js   (ou : vinasse)
 * ========================================================= */
const ANDROID = Object.freeze({
  name: 'Android',
  /* Réglages appliqués au 1er démarrage d'une soirée (modifiables ensuite dans ⚙️) */
  defaults: {
    sansTele: true,          // tout se passe sur les téléphones
    anonMode: 'decouvert',   // tout à découvert : pas de sacs, pas d'isoloir
  },
});

const isAndroid = (env = process.env, argv = process.argv) =>
  String(env.LHVC_MODE || '').toLowerCase() === 'android' || argv.includes('--android');

/* Au démarrage : applique les réglages tant que personne n'est inscrit */
function applyAndroidDefaults(settings, memberCount) {
  if (memberCount > 0) return false;
  settings.update({ ...settings.get(), ...ANDROID.defaults });
  return true;
}

module.exports = { ANDROID, isAndroid, applyAndroidDefaults };
