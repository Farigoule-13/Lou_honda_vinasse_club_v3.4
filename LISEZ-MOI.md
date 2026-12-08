# 🍷 Lou Honda Vinasse Club — version 3.4

## Historique des versions

| Version | Nouveautés |
|---|---|
| **v3.4** | **🧃 Sans alcool.** Dans le jeu : case « Sans alcool » à l'inscription (degré 0 accepté), bouteille goûtée et notée mais **toujours hors concours**, sa diapo à la révélation. Sur le site : page **Sans alcool** (ce que dit l'étiquette depuis le règlement européen de 2021, méthodes de désalcoolisation, goût, petits degrés, alternatives sans vin, bons réflexes), French Bloom dans les grands domaines, 5 mots de vocabulaire, une question de quiz |
| v3.3 | **Libre pour tous sur GitHub** : tout le projet peut être publié (site dans `docs/`, jeu à côté). `README.md` (page d'accueil du dépôt), licence **MIT** (`LICENSE`), `.gitignore` (les données des soirées ne partent jamais). L'installateur Android accepte aussi le zip téléchargé sur GitHub, avec une commande d'une ligne. Sur le site publié, l'onglet Jouer propose **📦 Télécharger le jeu** et **🛠️ Le code sur GitHub**. Guide : `docs/PUBLIER_SUR_GITHUB.md` |
| v3.2 | **🌸 Le rosé, en grand** : page Rosé complète (chiffres, méthodes dont le vin gris, nuancier des couleurs, ses cépages, **19 rosés de France** classés par région, rosés du monde, idées reçues et « rosé piscine », accords), **crus classés de Provence** dans les classements, nouveaux grands domaines (Minuty, Clos Cibonne), cépages tibouren et négrette, 5 mots de vocabulaire, questions de quiz |
| v3.1 | **🌸 Rosé et 🫧 bulles.** Le rosé devient une couleur à part entière (bouteille et couleur préférée). Nouveau réglage **« Qu'est-ce qu'on goûte ? »** : 🍷 **soirée vins** (une bouteille à bulles est goûtée et notée mais **hors concours** : aucun classement, trophée, bonus, charclage ni défi) ou 🫧 **soirée bulles** (champagne, crémant, prosecco, cava… : barème de prix à 20 €, pas de bonus couleur, devinette **« champagne ou pas ? »** avec 🍾 le nez de Reims et 🙈 l'œil de taupe, diapo **champagne contre le reste** ; un vin tranquille y est hors concours). Diapo « hors concours » à la révélation. Site : pages **🫧 Les bulles** (méthodes, dosages, les 8 crémants, champagne, bulles d'ailleurs, service) et **🌸 Le rosé**, calculateur bulles, nouveaux grands domaines, mots, accords, dates et questions de quiz |
| v3.0 | **La version « club complet »** : le jeu et le site du club ne font plus qu'un (un seul zip, le site servi sur `/club/` et publié sur GitHub Pages), le mode tout à découvert, et une partie Apprendre bien plus complète. Nouveau dans cette version : **Apprendre, en beaucoup plus complet** (`docs/data/savoirs.js`) : 🏆 **41 grands domaines** (Bordeaux, Bourgogne, Champagne, Rhône, Provence, Italie, Espagne, Nouveau Monde…), 🏅 les **classements** (1855, Saint-Émilion, Bourgogne, Alsace, Champagne, Beaujolais, Italie), 🗣️ **40 mots de vocabulaire**, 🤢 les **défauts du vin**, 🍾 **service & cave**, 📜 une **histoire du vin** (de la Géorgie à Massalia), et 🍽️ **À table** : 26 plats, 12 fromages et les règles d'or des accords. Liens croisés (régions, pays, cépages), recherche et quiz enrichis (domaines, vocabulaire, accords, histoire) |
| v2.9 | **Un seul zip, une interface commune** : le site du club devient le dossier `docs/`. Il est **servi par le jeu sur `/club/`** (sans Internet, depuis le téléphone ou le PC de l'hôte ; l'onglet 🎮 Jouer devient 🍷 Voter) et publié tel quel sur GitHub Pages (source **/docs**). Liens du jeu vers le site : page d'accueil, menu ☰, fiches des bouteilles, écran de l'hôte. Tests : le site ne contient pas le code animateur et ses règles sont celles du jeu |
| v2.8 | **🌐 Site du club pour GitHub Pages** (dossier `site/`, devenu `docs/` en v2.9) : 71 cépages, 14 régions, **🌍 17 fiches vins du monde** (Géorgie, Argentine, Chili, Espagne, Portugal, Afrique du Sud, Australie…), 58 appellations, les bases, les 173 domaines du SAVIM, recherche, **🎓 quiz**, **🧮 calculateur de bonus**, règles lues dans `js/config.js`, et onglet **🎮 Jouer** (scanner le QR de l'hôte ou taper son adresse). Hors connexion en https. Guide : `docs/PUBLIER_SUR_GITHUB.md` |
| v2.7 | **🍾 Mode « Tout à découvert »** (pas d'anonymat : pas de sacs ni d'isoloir, le propriétaire 🎤 présente sa bouteille au lieu de la noter, mot obligatoire pour une note extrême, ⚔️ défis, 🔮 pari du propriétaire, vote du meilleur pitch, nouveaux trophées) · **📚 fiche « pour apprendre »** de chaque bouteille (cépages, région, appellation : les fiches du SAVIM) et journal des bouteilles goûtées · **📱 soirée sur l'Android de l'hôte** (commande `vinasse`, page `/hote`, sans PC ni télé) · essai sur PC avec données à part (`LANCER_TEST_SOIREE_ANDROID.bat`). Guide : `soiree/SOIREE_ANDROID_A_DECOUVERT.md` |
| v2.6 | **Mode SAVIM = appli du salon des vignerons** (`/salon`) : base des 173 exposants vins du SAVIM 2026 et 400 cuvées relevées, navigation par vignettes, note en 3 touches, **hors connexion** (envoi automatique au retour sur le Wi-Fi de l'hôte, ou fichier par message), **QR et codes** pour partager un vin entre copains séparés, **bouteilles communes**, fiches cépages / régions / appellations, **nouveaux classements** (deux pistes, personnes, sans bonus/malus), page **Résultats** de l'hôte. Charclage, bouclier et bonus/malus retirés du mode SAVIM. Guide : `savim/SAVIM_Guide_v2.6.md` |
| v2.5 | **Mode SAVIM** (version portable) : le serveur tourne sur le téléphone Android de l'hôte, qui partage sa connexion · page **/savim** pour montrer les QR codes · installation Termux en une commande · guides hôte et participant (dossier `savim/`) |
| v2.4 | **Bouteilles scellées** (un retardataire ne rouvre plus les votes déjà annoncés) · **nouvelles du charclage sur les téléphones** · réglage **📱 Sans télé** (révélation feuilletée sur son téléphone) · **✏️ corriger sa bouteille** soi-même · anti-triche des codes **par appareil** · raccourci sur l'écran d'accueil · adresse du serveur saisissable (Android) |
| v2.3 | Page de test **sur le PC** (`http://localhost:3000/test`, affichée dans la fenêtre du serveur) · case **📺 Afficher sur la page Télé** plus claire et **retenue** d'une fois sur l'autre · lien **⤢ aperçu en grand** · vitesse de la simulation éclair **modifiable en cours de route** |
| v2.2 | **Réinitialisation avec code** (recommencer la partie ou nouvelle soirée) · page de test : **⚡ simulation éclair** avec ▶/⏸ (une partie complète en 2 min) et réinitialisation du mode test **sans code** · **📊 simulations en masse** des règles avec rapport HTML (`LANCER_SIMULATIONS.bat`) |
| v2.1 | Annonces de charclage en **scènes stickman animées** (pétanque !) · **page de test & démo** (`/test`) · **thème marseillais** (couleurs du logo, sang et or, la Bonne Mère, vocabulaire du coin) |
| v2.0 | Vote sur téléphone, télé, page animateur à onglets, notes sur 20, anonymat par tirage, sauvegardes et reprise, annonces de charclage, logo |

La version est affichée dans la fenêtre noire du serveur et en bas de l'onglet ⚙️ Réglages.

## Ce qui change par rapport à la version 1

| Avant (v1) | Maintenant (v2) |
|---|---|
| Un seul PC dans l'isoloir, on se le passe pour voter | Chacun vote **sur son téléphone**, dans l'isoloir, puis repart |
| Notes sur 10 | Notes **sur 20** (bonus et malus inchangés) |
| On tape le numéro pioché (risque de faute de frappe) | Le **serveur tire le numéro** et l'affiche seulement sur le téléphone du membre |
| L'animateur voit qui a apporté quoi | Personne, **pas même l'animateur**, ne voit le lien bouteille → membre avant la révélation |
| Vote enregistré = définitif | **« Modifier mon vote »** tant que tout le monde n'a pas voté pour la bouteille, avec un écran de confirmation avant chaque vote |
| Charclages découverts à la fin | **Annonces animées sur la télé** dès que tout le monde a voté pour la bouteille (voir plus bas) |
| Résultats affichés d'un bloc | **Révélation en diapos** sur la télé : trophées, puis classements, podium du général en dernier |
| Thème bordeaux | **Thème marseillais** : couleurs du logo, rayures sang et or, la Bonne Mère sur la télé, vocabulaire du coin |
| Pilotage au clavier du PC | Page **animateur à onglets** (`/admin`, sur téléphone ou PC) : 👥 Participants · 🍾 Bouteilles · ⚙️ Réglages |

`index.html` (l'ancienne version, un seul PC) fonctionne toujours en **secours**, avec les notes sur 20.

---

## Installation (une seule fois)

1. Installez **Node.js** (version LTS) depuis nodejs.org, options par défaut.
2. Dézippez le dossier où vous voulez (Bureau, par exemple).
3. Double-cliquez **`LANCER_TESTS.bat`** : vous devez lire `✅ 397/397 tests réussis.`

Aucun `npm install` n'est nécessaire : le générateur de QR code est déjà inclus.

## Le jour de la soirée

### 1. Le réseau : le point d'accès du PC
1. Windows → **Paramètres → Réseau et Internet → Point d'accès sans fil mobile**.
   Notez le **nom du réseau** et le **mot de passe** (bouton *Modifier* pour les changer), puis activez-le.
   Désactivez l'option *Économie d'énergie*, sinon Windows coupe le point d'accès quand plus personne n'est connecté.
2. Laissez le PC connecté à votre box (ou à un partage 4G) : Windows a besoin d'une connexion à partager.

> **Limite de Windows : 8 appareils connectés en même temps.** Comme chacun coupe le Wi-Fi en sortant de l'isoloir, ça suffit.
> Plan B si besoin : clé de registre `HKEY_LOCAL_MACHINE\SYSTEM\CurrentControlSet\Services\icssvc\Settings`,
> valeur DWORD `WifiMaxPeers` = `12`, point d'accès éteint, puis redémarrage du PC.

### 2. Le serveur
1. Double-cliquez **`LANCER_SERVEUR.bat`**. Une fenêtre noire s'ouvre : **laissez-la ouverte toute la soirée.**
2. **Première fois :** Windows demande d'autoriser Node.js → cochez **Réseaux privés ET publics**, sinon les téléphones ne verront pas le PC.
3. La page **télé** s'ouvre toute seule dans le navigateur (`http://localhost:3000/tv`). Touche **F** = plein écran.

### 3. Les réglages (page animateur)
1. Sur votre téléphone, connectez-vous au point d'accès et ouvrez l'adresse **Animateur** affichée dans la fenêtre noire
   (en général `http://192.168.137.1:3000/admin`). Le code est `ADMIN_PIN` dans `js/config.js` (1664 par défaut : changez-le !).
2. **Réglages** :
   - *Anonymat* : **🎲 Tirage** (recommandé), voir plus bas ;
   - *Nombre de sacs numérotés* : 10 si vous êtes 10 ;
   - *QR code Wi-Fi* : recopiez le nom et le mot de passe du point d'accès ;
   - *Adresse du PC* : laissez « Automatique » (le point d'accès `192.168.137.1` est choisi en priorité).
3. **🖨️ Affiche isoloir** : imprimez-la et posez-la dans l'isoloir (QR Wi-Fi + QR du vote).
   À réimprimer seulement si l'adresse du PC change.

### 4. Déroulé
1. **Arrivée** : chacun entre **seul** dans l'isoloir, scanne le QR Wi-Fi, puis le QR « Voter ». Il s'inscrit (prénom, bouteille, code à 4 chiffres).
   Son téléphone lui montre son **numéro secret** (en maintenant le doigt) : il glisse sa bouteille dans le sac qui porte ce numéro.
   En sortant, il coupe le Wi-Fi. L'onglet **👥 Participants** de la page animateur montre qui est inscrit.
2. **Lancement** : quand tout le monde est là, onglet 👥 → **▶️ Lancer la partie**. La télé affiche « La partie commence ! ».
   **Retardataire** : il s'inscrit à tout moment (affiche de l'isoloir, ou QR code de l'onglet 👥 → « Ajouter un participant »).
   Il peut voter dès la bouteille en cours, et sa bouteille s'ajoute à la liste. Il apparaît avec l'étiquette « retardataire ».
   Une bouteille dont les charclages ont déjà été annoncés est **scellée** : il peut encore la noter, mais sans charclage, et son arrivée ne déverrouille le vote de personne.
3. **Dégustation**, onglet **🍾 Bouteilles** : chaque bouteille a sa tuile (*À déguster* / *Vote en cours* / *Dégustée*).
   **▶ Lancer le vote** sur la tuile choisie, ou **🎲 au hasard**. « ↻ Rouvrir » relance une bouteille déjà passée (pour un retardataire).
   La télé annonce la bouteille.
   On la goûte au salon, puis chacun passe à son tour dans l'isoloir : il remet le Wi-Fi, rouvre la page (elle se souvient de lui), vote et confirme.
   La télé montre qui a déjà voté, mais **jamais ce qu'il a voté**.
4. Quand la télé affiche **« Tout le monde a voté ! »**, les votes de la bouteille sont verrouillés et les **charclages sont annoncés** (voir plus bas). L'animateur lance ensuite la suivante.
   Vous pouvez aussi régler un lancement automatique (Réglages → « Bouteille suivante automatique »).
5. **Fin** : chacun vote pour la plus belle étiquette, puis l'animateur appuie sur **🏆 Lancer la révélation** (onglet 🍾) et fait défiler les diapos avec **Diapo suivante ▶**.

### En cas de pépin
| Problème | Solution |
|---|---|
| Un téléphone n'ouvre pas la page | Il est bien sur le Wi-Fi du PC ? Couper les **données mobiles** pendant le vote aide certains Android |
| Un membre a fermé la page | « Je me reconnecte » → son prénom + son code |
| Code oublié | Page animateur → 🔓 à côté de son nom : le prochain code qu'il tape devient son nouveau code |
| Erreur à l'inscription (mauvais prix…) | Sur son téléphone : menu ☰ → **✏️ Corriger ma bouteille** (possible tant que sa bouteille n'est pas en dégustation ; le numéro secret ne change pas). Sinon : page animateur → ✖ pour le supprimer, puis il se réinscrit |
| Une page est actualisée / le Wi-Fi coupe | Rien n'est perdu : la page se reconnecte toute seule, la saisie en cours reste |
| Le serveur plante ou le PC redémarre | Relancez `LANCER_SERVEUR.bat` : la partie reprend où elle en était, personne n'est déconnecté |
| Réinitialisation faite par erreur, fichier abîmé… | Onglet ⚙️ → **🛟 Sauvegardes** → **Restaurer** (copie « avant réinitialisation » ou une copie automatique). Les téléphones se reconnectent tout seuls |
| Rejouer la partie avec les mêmes inscrits | Onglet ⚙️ → **♻️ Réinitialisation** → 🔁 *Recommencer la partie* + code animateur |
| Nouvelle soirée | Onglet ⚙️ → **💾 Télécharger une sauvegarde** (archive), puis **♻️ Réinitialisation** → 🗑️ *Nouvelle soirée* + code animateur |

### ♻️ Réinitialisation (onglet ⚙️ Réglages)
| Mode | Ce qui est gardé | Ce qui est effacé |
|---|---|---|
| 🔁 **Recommencer la partie** | Inscrits, bouteilles, codes ; les téléphones restent connectés | Votes, étiquettes, boucliers, charclages, révélation |
| 🗑️ **Nouvelle soirée** | Les réglages | Tout le reste |

Il faut **retaper le code animateur** pour confirmer : un mauvais code n'efface rien. Une sauvegarde est faite juste avant, dans tous les cas.
La seule réinitialisation **sans code** est celle de la page 🧪 Test, et elle ne remet à zéro **que la démo** (jamais la vraie partie).

## 📱 Les nouvelles sur le téléphone, et la soirée sans télé (v2.4)

À chaque passage dans l'isoloir, le téléphone affiche **📣 Les nouvelles du charclage** : les annonces déjà faites, avec exactement les mêmes informations que la télé
(le charclé reste caché si le charclage est raté ou bloqué). Les annonces pas encore lues sont marquées « nouveau ».

Pas de télé là où vous jouez ? Onglet ⚙️ → **Écran du salon → 📱 Sans télé**. Rien d'autre ne change pendant la dégustation
(pensez à « Bouteille suivante automatique » si personne ne veut jouer l'animateur). À la révélation, chaque téléphone propose
**🏆 Voir toute la révélation** : les mêmes diapos que la télé, à feuilleter à son rythme (boutons ◀ ▶ ou glissement du doigt, téléphone en paysage).
Avec une télé, ce bouton existe aussi, mais le téléphone suit alors les diapos de l'animateur : pas de divulgâchage.

**Raccourci sur l'écran d'accueil :** dans Safari (Partager → *Sur l'écran d'accueil*) ou Chrome (⋮ → *Ajouter à l'écran d'accueil*), la page de vote s'installe avec le logo du club.
Sur iPhone, ce raccourci a sa propre mémoire : faites-le **avant** de vous inscrire, sinon reconnectez-vous une fois avec prénom + code.
Ce n'est pas une appli hors ligne : il faut toujours être sur le Wi-Fi de la soirée.

## 🎯 Annonces de charclage sur la télé

Dès que **tout le monde a voté** pour une bouteille, la télé joue une **scène animée de stickman, façon jeux Flash**, avec les prénoms et un son, pour chaque charclage.
À Marseille, on se charcle à la boule de pétanque :
- 🎯 **Réussi** : CARREAU ! Le charclé s'écroule, avec le tampon « CHARCLÉ ! ».
- 💥 **Bouclier percé** : la boule traverse le bouclier (CRAC !) et le charclé tombe quand même.
- 🛡️ **Bloqué** : la boule rebondit sur le bouclier (BOING !). Le charclé, un sac sur la tête, reste anonyme.
- 🤡 **Raté** : le charcleur lance en l'air et se reprend sa propre boule sur la tête. PEUCHÈRE !
Ensuite, un récapitulatif reste affiché jusqu'à la bouteille suivante.

| Cas | Ce que la télé annonce |
|---|---|
| 🎯 **Charclage réussi** | Les noms des charcleurs **et** du charclé (tampon « CHARCLÉ ! »), avec le malus |
| 💥 **Réussi, mais bouclier insuffisant** (malus restant) | Les noms des charcleurs **et** du charclé, avec le malus restant |
| 🛡️ **Réussi, mais le bouclier annule tout** | Seulement les noms des charcleurs : le charclé reste caché 🤫 |
| 🤡 **Charclage raté** | Seulement les noms des charcleurs (leur cible n'est pas dévoilée) |

Pourquoi attendre que tout le monde ait voté ? Pour que le propriétaire pose son bouclier **à l'aveugle**, comme le dit le règlement,
et pour que personne ne note une bouteille en sachant déjà à qui elle appartient.
À ce moment-là, la bouteille est **scellée** et ses votes verrouillés pour de bon : impossible d'annuler un charclage raté après l'avoir vu à la télé,
même si un retardataire s'inscrit ensuite ou si l'animateur rouvre la bouteille.
Un bouclier posé sans qu'il y ait de charclage n'est jamais annoncé (sinon il trahirait le propriétaire).

**Son :** les navigateurs ne jouent le son qu'après un premier clic sur la page télé (par exemple sur « Plein écran »).
Le bouton 🔊 (ou la touche **S**) coupe et remet le son. Chaque annonce n'est jouée qu'une fois, même si on recharge la page.

## 🧪 Page de test & démo

Sur le PC : **`http://localhost:3000/test`** (adresse rappelée dans la fenêtre noire), ou page animateur → bouton **🧪 Test**. Elle rejoue avec une **fausse soirée** (8 Marseillais, 8 bouteilles) :
- tous les **écrans de la télé** : accueil, partie lancée, vote en cours, tout le monde a voté, fin ;
- toutes les **annonces de charclage** : réussi, percé, bloqué, raté, deux annonces d'affilée, trois lanceurs ;
- toute la **révélation**, diapo par diapo.

Un **aperçu en direct** de la télé est intégré à la page. Par défaut, la démo n'apparaît que dans cet aperçu.
Pour voir la démo **en grand sur la page Télé du PC** (`localhost:3000/tv`, celle branchée sur la télé), cochez **« 📺 Afficher sur la page Télé »** :
une pastille « 🧪 DÉMO » s'affiche, et la télé revient toute seule à la partie à la fin de la durée choisie. La case est retenue pour la prochaine fois.
Le lien **⤢ ouvrir l'aperçu en grand** ouvre l'aperçu dans un onglet à part, sans toucher à la page Télé.
**La vraie partie n'est jamais modifiée** : inscrits, votes et sauvegardes restent intacts.

**⚡ Simulation éclair** : une partie complète jouée toute seule (arrivées, votes, annonces de charclage, révélation),
en ×1 (≈ 3 min), ×2 (≈ 2 min) ou ×4 (≈ 1 min 40) ; la vitesse se change même en cours de route. Boutons **▶ / ⏸**, **⏮** pour recommencer, **⏹** pour arrêter, aucune confirmation.
**♻️ Réinitialiser le mode test** (sans code) : arrête la démo et remet la page à zéro. La vraie partie n'est pas touchée.

## 📊 Simulations des règles (statistiques)

Pour savoir si les règles sont justes, l'ordinateur joue **des centaines de soirées imaginaires** (6 à 12 joueurs) avec les vraies règles de `js/config.js`.
Chaque vin y a une « vraie qualité » cachée, et chaque dégustateur un caractère (gentil ou sévère), du flair pour charcler, etc.
Le rapport compare ensuite ce que donnent les classements à cette vérité.

**Lancer :** double-clic sur **`LANCER_SIMULATIONS.bat`** (nombre de soirées au choix, 2000 par défaut). Le rapport s'ouvre tout seul ; il est rangé dans `rapports/`.
Ou depuis la page 🧪 Test → carte **📊 Statistiques des règles** (300, 1 000 ou 5 000 soirées), si le serveur tourne. Le calcul se fait à part : la vraie partie n'est pas touchée.
En ligne de commande : `node tools/simulations.js --n 5000 --seed 7 --min 6 --max 12` (dans `server`).

Le rapport (une page HTML autonome, à ouvrir ou partager) a deux onglets :
- **🏆 Résultats**, façon remise des prix : classement le plus juste (podium), roi du petit prix, ce qui fait gagner, charclage, effet des bonus sur le vainqueur, caviste ou supermarché, distance, et le verdict du Club ;
- **📊 Statistiques & paramètres** : tous les chiffres (taux de réussite, top 3, corrélation de Spearman, parts de variance, groupes de bouteilles…), des variantes « et si » (sans charclage, sans bonus prix, bonus doublés), les règles utilisées, les hypothèses de la simulation (objet `PROFILE` de `js/dev/simulator.js`, modifiable), les définitions et les données brutes en JSON.

## 🛟 Sauvegardes : à l'abri des pertes

| Niveau | Où | Quand |
|---|---|---|
| **État en direct** | `server/data/*.json` | Après **chaque** action (inscription, vote…). Écriture « atomique » : un plantage en pleine écriture n'abîme pas le fichier |
| **Copies automatiques** | `server/data/sauvegardes/` | Au plus toutes les 2 min pendant la soirée, et à chaque étape clé : lancement, révélation, démarrage du serveur, avant « Nouvelle soirée », avant une restauration. Les 60 dernières sont gardées |
| **Fichier téléchargé** | Sur votre téléphone ou le PC | Quand vous appuyez sur **💾 Télécharger une sauvegarde** (onglet ⚙️) |

**Reprendre une partie :** onglet ⚙️ → **📂 Charger un fichier de sauvegarde…** (ou **Restaurer** une copie automatique).
Tout revient : membres, bouteilles, votes, codes secrets, compétences, réglages, diapo en cours.
Les téléphones déjà connectés **se reconnectent tout seuls** en quelques secondes.
Un ancien fichier de la v1 est aussi accepté ; dans ce cas, chacun choisit un nouveau code à sa reconnexion.

Une sauvegarde contient les inscriptions en clair (qui a apporté quelle bouteille) : **ne l'ouvrez pas** avant la révélation si vous voulez rester à l'aveugle !

---

## 🍾 v2.7 : la soirée tout à découvert, sur le téléphone de l'hôte

Tout est expliqué dans **`soiree/SOIREE_ANDROID_A_DECOUVERT.md`** (hôte et participants). En bref :
- Termux : `vinasse` (la vraie soirée) ou `vinasse-test` (un essai, données à part). Sur PC : `LANCER_TEST_SOIREE_ANDROID.bat`.
- Au 1er démarrage : **📱 Sans télé** + **🍾 À découvert**. Tout se change dans Animateur → ⚙️ Réglages → « Comment on joue ? » et « Écran du salon ».
- Le mode de jeu se **verrouille dès la première inscription** (passer à découvert ou en sortir trahirait qui a apporté quoi) : ♻️ Nouvelle soirée pour en changer. La télé, elle, s'ajoute ou s'enlève à tout moment.
- Les règles chiffrées (2 défis, −1 pt, pari à 1 pt près, notes extrêmes ≤ 6 ou ≥ 18) sont dans `js/config.js`.
- La page 🧪 Test (démo, simulation éclair) montre toujours le mode à l'aveugle. Pour voir le mode à découvert tourner seul : serveur lancé, puis `npm run bots` dans `server`.

## 🌐 Le site du club (v2.8 et v2.9) : en ligne ET pendant la soirée

Le dossier **`docs/`** est le site du club. Il a deux usages :
- **pendant la soirée**, le jeu le sert sur **`http://<adresse>:3000/club/`**, sans Internet. On y arrive depuis l'accueil du vote, le menu ☰ ou l'écran de l'hôte ;
- **en ligne**, sur GitHub Pages, pour tout le monde. Mise en ligne : **`docs/PUBLIER_SUR_GITHUB.md`** (déposer le dossier `docs`, source « /docs »).
- **Contenu** : fiches de culture (cépages, régions, vins du monde, appellations, bases, domaines du SAVIM), quiz, calculateur « Ma bouteille », règles.
- **🎮 Jouer** : on rejoint la soirée en scannant le QR « Vote » de l'hôte ou en tapant son adresse. Le jeu tourne toujours sur le téléphone ou le PC de l'hôte.
- **Après un changement de règle ou de fiches** : `node tools/build_site.js` (copie règles et données dans `docs/`, **sans** le code animateur). Les tests signalent un oubli.
- **Les vins du monde** et les cépages étrangers sont dans `docs/data/monde.js`, les grands domaines, classements, vocabulaire, défauts, service, histoire et accords dans `docs/data/savoirs.js` : à enrichir librement (les tests vérifient les liens).
- Essai sur le PC : serveur lancé, puis http://localhost:3000/club/

## Les 3 modes d'anonymat (+ « À découvert » en v2.7)

| Mode | Comment | Préparation | Risque d'erreur |
|---|---|---|---|
| **🎲 Tirage** (recommandé) | Le serveur tire un numéro libre et l'affiche seulement sur le téléphone du membre, en maintenant le doigt | Des sacs opaques numérotés de 1 à N | Très faible : rien à taper, rien à retenir |
| **🎟️ Tickets** | Tickets imprimés (numéro + QR unique) dans l'urne. On pioche, on scanne : le numéro se remplit tout seul, et un ticket ne sert qu'une fois | Imprimer et découper les tickets le jour même | Faible |
| **✍️ Manuel** | Comme la 1re soirée : on pioche et on tape le numéro | Urne | Faute de frappe possible |

Dans tous les modes :
- **Reconnexion avec le prénom** : plus besoin de retenir son numéro.
- **L'animateur ne voit jamais le lien bouteille → membre** : il joue à l'aveugle comme les autres.
- **Ordre de dégustation tiré au hasard.**
- **Vote identique pour le propriétaire et les autres** : une seule liste « Compétence secrète » (bouclier pour le propriétaire, charclage pour les autres), donc rien qui saute aux yeux par-dessus l'épaule.

## 🔐 Codes secrets

Après 5 codes faux, l'appareil fautif est bloqué 1 minute, puis 2, 4… jusqu'à 15 minutes. Le compteur est tenu **par appareil** :
un farceur qui se trompe exprès ne bloque que lui, jamais l'animateur ni le copain dont il essaie le prénom.

## 🥂 Mode SAVIM v2.6 : l'appli du salon des vignerons

Tout est expliqué dans **`savim/SAVIM_Guide_v2.6.md`** (participants, hôte, classements, base des vins).
En bref : `savim` dans Termux → page /savim (QR Wi-Fi, QR appli, adresse) → chacun note dans `/salon`, même sans réseau →
l'hôte ouvre `/resultats` (code animateur) et lance la révélation. Fichiers : `public/salon/` (appli autonome, publiable en https),
`server/lib/salon.js` (réception et fusion des notes), `public/salon/rankings.js` (classements), `tests` : `server/tests/salon.test.js`.
En mode SAVIM, l'adresse `/` mène directement à l'appli du salon ; la soirée classique (isoloir, télé, charclage) reste disponible en mode PC.

## 📱 Mode SAVIM : la version portable (v2.5)

Le **téléphone Android de l'hôte** remplace le PC : il fait tourner le serveur (dans l'appli Termux) et partage sa connexion.
Les autres s'y connectent et votent exactement comme avec le PC. Pas de télé, rien à imprimer. Un iPhone peut voter, mais pas servir d'hôte.

| Pour qui | Fichiers |
|---|---|
| **Hôte** | `Lou_Honda_Vinasse_Club_v2.6.zip` + `INSTALLER_SAVIM_TERMUX.sh` (dans Téléchargements du téléphone) + `savim/SAVIM_Guide_v2.6.md` |
| **Participants** | Rien à installer. La partie « participants » du guide, à envoyer dans le groupe |

**Installation** (une fois) : Termux depuis F-Droid, puis `termux-setup-storage` et `bash ~/storage/downloads/INSTALLER_SAVIM_TERMUX.sh`.
**Soirée** : partage de connexion activé, Termux → `savim`. La page **/savim** s'ouvre : QR Wi-Fi puis QR de vote à montrer à chaque arrivant,
et des raccourcis vers l'animateur, son propre vote et la révélation.

Ce que change le mode SAVIM (fichier `server/lib/savim.js`, prévu pour accueillir les règles propres au mode) :
- au premier démarrage d'une soirée : réglages **📱 Sans télé** et **🎲 Tirage** (modifiables ensuite) ;
- l'adresse du partage est cherchée via `ifconfig` / `ip` quand Android interdit à Node de la lire ; sinon, saisissez-la dans ⚙️ → **Adresse du serveur** ;
- la fenêtre Termux affiche l'adresse de l'écran de l'hôte et celle des invités.

Sur PC, `npm run savim` (dans `server`) simule ce mode. Non testé sur un vrai téléphone Android : faites un essai avant la soirée.

## Organisation du code

```
index.html, dev.html, css/, js/   ← v1 (mode secours) + calculs partagés (scoring, rankings…)
public/                           ← pages servies aux appareils
   phone.html  (/)                  isoloir sur téléphone
   tv.html     (/tv)                écran télé, sans aucun secret
   js/tv/charclage.js, sounds.js    annonces de charclage animées et sons
   js/tv/stickman.js                scènes stickman (pétanque) dessinées en SVG
   savim.html  (/savim)             écran du téléphone de l'hôte (mode SAVIM)
   hote.html   (/hote)              écran du téléphone de l'hôte (soirée, v2.7)
   js/phone/open.js                 écrans du mode à découvert (v2.7)
   test.html   (/test)              page de test & démo (js/admin/test.js)
   admin.html  (/admin)             pilotage animateur
   affiche.html (/affiche)          affiche A4 de l'isoloir
   tickets.html (/tickets)          tickets à imprimer (mode tickets)
   js/shared/client.js              appels serveur, QR codes
   js/vendor/qrcode.js              générateur de QR (licence MIT, Kazuhiko Arase)
   img/logo.jpg                     logo du club (remplacez ce fichier pour changer de logo, même nom)
   manifest.webmanifest             raccourci sur l'écran d'accueil (nom, icônes, couleurs)
server/
   server.js                        serveur HTTP, aucune dépendance
   lib/api.js                       toutes les routes (testables sans réseau)
   lib/reveal.js                    diapos de la révélation
   lib/backup.js                    sauvegardes automatiques et restauration
   lib/demo.js                      fausse soirée et simulation éclair pour la page de test
   lib/sim-stats.js, sim-report.js  simulations en masse et rapport HTML
   lib/sim-runner.js                lance les simulations dans un processus à part
   lib/savim.js                     mode SAVIM (réglages et règles à venir)
   lib/android.js                   soirée sur l'Android de l'hôte (v2.7)
   lib/decouvert.js                 mode à découvert : fiches et cartes des bouteilles (v2.7)
   tests/v27.test.js                tests v2.7 (découvert, défis, pari, pitch, verrou du mode, Android)
   lib/auth.js, tickets.js, settings.js, network.js, static.js
   tests/api.test.js                tests serveur
   tools/fake-phones.js             faux téléphones pour tester seul
   tools/simulations.js             simulations des règles → rapports/*.html
   tests/sim.test.js                tests des simulations
   tests/savim.test.js              tests du mode SAVIM
   tests/v24.test.js                tests v2.4 (scellés, sans télé, correction de bouteille, codes)
   data/                            état de la soirée (créé automatiquement)
   data/sauvegardes/                copies automatiques horodatées
docs/                             ← site du club : servi sur /club/ ET publié sur GitHub Pages (v2.9)
   index.html, app.js, site.css      les pages (navigation #/…)
   data/monde.js                     vins du monde et cépages étrangers (écrits pour le site)
   data/regles.js, fiches.js…        copiés par tools/build_site.js (ne pas modifier à la main)
server/tests/v29.test.js            tests du site (accès /club/, pas de code animateur, règles à jour)
   PUBLIER_SUR_GITHUB.md             mise en ligne pas à pas
tools/build_site.js                 prépare docs/ à partir des règles et des fiches
```

**Tester seul :** serveur lancé, puis dans un 2e terminal ouvert dans `server` : `npm run bots`. Neuf faux membres s'inscrivent et votent ; pilotez depuis `/admin` et regardez `/tv`.
