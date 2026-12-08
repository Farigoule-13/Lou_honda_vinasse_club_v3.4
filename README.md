# 🍷 Lou Honda Vinasse Club

Le jeu de dégustation d'un club d'amis marseillais. Chacun apporte une bouteille, on goûte, chacun note sur son téléphone,
et une révélation finale distribue les trophées. Les règles sont faites pour s'amuser autant que pour apprendre.

**Libre à vous de jouer et de l'adapter à vos envies.**

| Je veux… | Comment |
|---|---|
| 📚 **Découvrir le vin** (cépages, régions, bulles, rosé, accords, quiz…) | Le site du club, publié depuis le dossier [`docs/`](docs/) avec GitHub Pages |
| 🎮 **Jouer une soirée** | Un PC Windows ou un téléphone Android sert de serveur ; chacun vote sur son téléphone. Mode d'emploi : [`LISEZ-MOI.md`](LISEZ-MOI.md) et [`soiree/SOIREE_ANDROID_A_DECOUVERT.md`](soiree/SOIREE_ANDROID_A_DECOUVERT.md) |
| 🛠️ **Adapter les règles** | Tout est dans [`js/config.js`](js/config.js) : prix barème, bonus, malus, défis… Puis `node tools/build_site.js` pour mettre le site à jour |
| ✍️ **Enrichir le site** | [`docs/data/monde.js`](docs/data/monde.js) (vins du monde, cépages) et [`docs/data/savoirs.js`](docs/data/savoirs.js) (grands domaines, vocabulaire, bulles, rosé, accords…) |
| ✅ **Vérifier que rien n'est cassé** | `LANCER_TESTS.bat` (Windows) ou `cd server && node run-tests.js` |

## Installer le jeu

Seul **Node.js** est nécessaire (version LTS, [nodejs.org](https://nodejs.org)). Pas de `npm install`, aucune dépendance.

- **PC Windows** : télécharger le projet (bouton vert **Code → Download ZIP**), dézipper, double-cliquer `LANCER_SERVEUR.bat`.
- **Téléphone Android** : installer **Termux** (depuis F-Droid), télécharger le zip du projet (**Code → Download ZIP**), puis dans Termux :
  ```
  termux-setup-storage
  pkg install -y unzip && bash <(unzip -p "$(ls -t ~/storage/downloads/*.zip | head -1)" '*INSTALLER_SAVIM_TERMUX.sh')
  ```
  Ensuite, le soir de la soirée : `vinasse`.

## Les modes de jeu

- 🎲 **À l'aveugle** : personne, pas même l'hôte, ne sait qui a apporté quelle bouteille (sacs numérotés, isoloir, charclage et bouclier).
- 🍾 **Tout à découvert** : chacun présente sa bouteille, les autres notent et peuvent la défier.
- 🍷 **Soirée vins** (rouge, blanc, rosé) ou 🫧 **soirée bulles** (champagne, crémant…) : ce qui ne correspond pas au thème est goûté mais hors concours.
- 📺 Avec ou 📱 sans télé.

## Bon à savoir

- Le code animateur par défaut est dans `js/config.js` (`1664`). Pour en mettre un autre sans toucher au code : variable `LHVC_ADMIN_PIN`.
- Les données des soirées (`server/data/`) ne sont jamais publiées : voir `.gitignore`.
- Composants inclus : générateur de QR codes (Kazuhiko Arase, licence MIT) et jsQR (licence Apache 2.0), dans les dossiers `vendor`.

L'abus d'alcool est dangereux pour la santé, à consommer avec modération.
