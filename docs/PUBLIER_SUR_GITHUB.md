# 🌐 Mettre le club sur GitHub : le site ET le jeu, libres pour tous

Tout le projet tient dans **un seul zip**, `Lou_Honda_Vinasse_Club_v3.4.zip`, et peut aller tel quel sur GitHub.
- Le dossier **`docs/`** devient le **site public** du club (GitHub Pages) : on y apprend, on révise, on rejoint la soirée.
- **Le reste du projet** (le jeu) est à côté, dans le même dépôt : n'importe qui peut le télécharger, y jouer et l'adapter.
  La licence MIT (fichier `LICENSE`) l'autorise noir sur blanc.
- Pendant une soirée, le **même site** est servi par le téléphone de l'hôte à l'adresse **/club/**, sans Internet.

C'est gratuit, ça prend environ 15 minutes et il n'y a rien à installer.

Tu obtiens deux adresses :
- **https://ton-pseudo.github.io/vinasse-club/** : le site, à mettre dans le groupe WhatsApp ;
- **https://github.com/ton-pseudo/vinasse-club** : le code. Sa page d'accueil (fichier `README.md`) explique comment jouer et adapter le jeu.

## 1. Créer le compte et le dépôt
1. Va sur **github.com** → *Sign up*. Ton pseudo apparaîtra dans les adresses.
2. En haut à droite : **+** → **New repository** :
   - *Repository name* : `vinasse-club`, sans espace ni accent ;
   - coche **Public** (GitHub Pages est gratuit pour les dépôts publics) ;
   - ne coche **pas** *Add a README* (le projet a déjà le sien) ;
   - **Create repository**.

## 2. Déposer le projet (en deux fois)
Le site de GitHub accepte au plus 100 fichiers par envoi. Le projet en compte environ 140 : on le dépose donc en deux fois.
1. Dézippe **`Lou_Honda_Vinasse_Club_v3.4.zip`** sur ton PC et ouvre le dossier `Lou_Honda_Vinasse_Club_v3.4`.
2. Dans le dépôt : lien **uploading an existing file** (ou **Add file → Upload files**).
3. **1er envoi** : glisse les dossiers **`docs`** et **`public`** (les dossiers eux-mêmes) → **Commit changes**.
4. **2e envoi** : **Add file → Upload files**, sélectionne **tout le reste** (`server`, `js`, `css`, `tools`, `soiree`, `savim` et les fichiers
   `README.md`, `LICENSE`, `LISEZ-MOI.md`, `VERSION`, `.gitignore`, les `.bat` et les `.sh`…) et glisse-les → **Commit changes**.
   Si `.gitignore` n'apparaît pas (fichier caché), ce n'est pas grave.
5. **Ne dépose jamais** un dossier `server/data`, `server/data-test` ou `rapports` s'il existe chez toi : ce sont les données de tes soirées
   (prénoms, votes, sauvegardes). Le zip du club ne les contient pas.

Vérifie : à la racine du dépôt, tu dois voir `README.md`, `docs`, `public`, `server`…, et la page d'accueil du dépôt affiche la présentation du club.

## 3. Activer le site
1. **Settings** → menu de gauche **Pages**.
2. *Source* : **Deploy from a branch** ; *Branch* : **main** et le dossier **/docs** → **Save**.
3. Attends 1 à 2 minutes et recharge la page. L'adresse apparaît (« Your site is live at… »).

Sur le site, l'onglet 🎮 **Jouer** propose alors tout seul **📦 Télécharger le jeu** et **🛠️ Le code sur GitHub**.

## Pour n'importe qui : installer le jeu depuis GitHub
- **PC Windows** : sur la page du dépôt, **Code → Download ZIP**, dézipper, double-cliquer `LANCER_SERVEUR.bat` (avec télé)
  ou `LANCER_TEST_SOIREE_ANDROID.bat` (pour un essai). Seul Node.js est nécessaire.
- **Android** : installer **Termux** depuis F-Droid, télécharger le zip (bouton du site ou **Code → Download ZIP**), puis dans Termux :
  ```
  termux-setup-storage
  pkg install -y unzip && bash <(unzip -p "$(ls -t ~/storage/downloads/*.zip | head -1)" '*INSTALLER_SAVIM_TERMUX.sh')
  ```
  L'installateur reconnaît le zip de GitHub (`vinasse-club-main.zip`) comme celui du club. Ensuite : `vinasse`.

## Le jour de la soirée
- **L'hôte** lance le jeu : `vinasse` dans Termux (ou `LANCER_SERVEUR.bat` sur PC).
- **Les invités** se connectent au Wi-Fi de la soirée, ouvrent le site → 🎮 **Jouer** → 📷 **Scanner le QR de l'hôte**,
  ou tapent l'adresse affichée sous le QR. Scanner le QR « Vote » avec l'appareil photo marche aussi.
- Le jeu **ne passe pas par Internet** : il tourne chez l'hôte, le site sert seulement de porte d'entrée.

## Mettre à jour
- **Une règle** (`js/config.js`) **ou les fiches** changent : lance `node tools/build_site.js` dans le dossier du projet.
  Il recopie les règles et les données dans `docs/`. `LANCER_TESTS.bat` te prévient si tu as oublié.
- **Enrichir le site** : `docs/data/monde.js` (pays, cépages étrangers), `docs/data/savoirs.js` (grands domaines, vocabulaire, bulles, rosé, accords…).
- **Sur GitHub** : ouvre le dossier concerné du dépôt → **Add file → Upload files**, glisse les fichiers modifiés (ils remplacent les anciens) → **Commit changes**.
  On peut aussi modifier un fichier directement sur GitHub (icône ✏️).
- Pour que les téléphones prennent la nouvelle version du site tout de suite, change le numéro `CACHE` en haut de `docs/sw.js`.

## Bon à savoir
- **Le code animateur** par défaut (`1664`, dans `js/config.js`) devient public avec le dépôt. Entre amis, ce n'est pas un problème :
  il ne sert que sur le Wi-Fi de la soirée. Pour en mettre un autre sans toucher au code, lance le serveur avec la variable `LHVC_ADMIN_PIN`.
- **Les données des soirées** restent sur l'appareil de l'hôte : elles ne sont pas dans le zip et le fichier `.gitignore` les exclut.
- Le site public ne contient pas le code animateur (`tools/build_site.js` le retire), ni aucune donnée de soirée.
