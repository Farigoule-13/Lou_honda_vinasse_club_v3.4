# 🍾 Soirée « tout à découvert » sur le téléphone de l'hôte (v2.7)

Pas de PC, pas de télé, pas de sacs ni d'isoloir. Ton Android fait tourner la soirée et chacun vote sur son téléphone.
Tout le monde sait qui a apporté quelle bouteille, et l'étiquette est visible.

---

## 📱 Pour l'hôte

### Installation (une fois, puis à chaque nouvelle version)
1. **Termux** depuis F-Droid (pas le Play Store).
2. Mets `Lou_Honda_Vinasse_Club_v3.4.zip` et `INSTALLER_SAVIM_TERMUX.sh` dans **Téléchargements**.
3. Dans Termux : `bash ~/storage/downloads/INSTALLER_SAVIM_TERMUX.sh`. Les tests doivent finir par `✅ 397/397 tests réussis.`
4. Ferme et rouvre Termux. Tes commandes :
   - `vinasse` : **la soirée** ;
   - `vinasse-test` : un **essai** avec des données à part (la vraie soirée n'est pas touchée) ;
   - `savim` : l'appli du salon des vignerons (rien à voir avec la soirée).

Les données d'une version précédente sont reprises automatiquement.

### Avant la soirée : un essai
`vinasse-test` sur ton téléphone, ou `LANCER_TEST_SOIREE_ANDROID.bat` sur un PC Windows (le téléphone sur le même Wi-Fi que le PC).
Pour voir une partie tourner toute seule : dans un 2e onglet Termux (ou une 2e fenêtre sur PC), dossier `server`,
`node tools/fake-phones.js 6` → six faux copains s'inscrivent, présentent, notent et défient.
Pour remettre l'essai à zéro : supprime le dossier `server/data-test`.

### Le jour J
1. **Le réseau**, au choix :
   - **chez quelqu'un qui a une box** (le mieux) : ton téléphone et tous les autres sur le Wi-Fi de la box. Aucune limite ;
   - **sinon, ton partage de connexion**. ⚠️ Un partage Android accepte en général **5 à 10 appareils** selon le modèle,
     et ici tout le monde reste connecté. Teste avant avec le nombre de téléphones prévu.
2. Termux → `vinasse`. La page **/hote** s'ouvre : c'est l'écran à montrer aux arrivants.
3. Une seule fois : 🎛️ **Animateur** (code animateur : `1664` par défaut, `ADMIN_PIN` dans `js/config.js` — change-le) → ⚙️ Réglages :
   - nom et mot de passe du Wi-Fi : un QR Wi-Fi apparaît sur /hote ;
   - vérifie **Comment on joue ? → 🍾 À découvert** et **Écran du salon → 📱 Sans télé** (déjà réglés au 1er démarrage).
4. À chaque arrivant : QR **Wi-Fi**, puis QR **Vote**. Il s'inscrit à table.
5. Toi aussi tu joues : 🍷 **Mon vote** (un autre onglet du navigateur).
6. Animateur → 👥 **▶️ Lancer la partie**, puis 🍾 **▶ Lancer le vote** sur une bouteille (ou 🎲 au hasard).
7. Laisse Termux tourner : le « wake lock » empêche Android d'endormir le serveur.

### 🍷 Soirée vins ou 🫧 soirée bulles
Animateur → ⚙️ Réglages → **« Qu'est-ce qu'on goûte ? »**, avant les inscriptions :
- **🍷 Vins** : rouge, blanc ou rosé. Quelqu'un arrive avec des bulles ? Il l'indique à l'inscription : la bouteille est goûtée et notée,
  mais **hors concours** (elle ne compte dans aucun classement, et on ne peut pas la défier).
- **🫧 Bulles** : champagne, crémant, prosecco… Barème de prix à 20 € au lieu de 10 €, pas de bonus « couleur préférée ». À l'aveugle,
  chacun devine en plus « champagne ou pas ? ». Un vin tranquille y est hors concours.

### Choisir un autre mode
- **Télé ou pas** : modifiable à tout moment (⚙️ → Écran du salon). Avec une télé, ouvre `http://<adresse>:3000/tv` sur un écran branché à la télé.
- **À l'aveugle ou à découvert** : choisi **avant la première inscription**. Ensuite il est verrouillé,
  parce que changer en cours de route trahirait qui a apporté quoi. Pour en changer : ⚙️ → ♻️ **Nouvelle soirée**.

---

## 👥 Pour les participants (à envoyer dans le groupe)

1. **En arrivant** : scanne le QR **Wi-Fi** sur le téléphone de l'hôte, puis le QR **Vote**. Garde la page ouverte toute la soirée.
2. **Inscris ta bouteille** : prix, degré, où tu l'as achetée, cépage et région si tu les connais, et un code à 4 chiffres pour te reconnecter.
   En plus, deux choses facultatives :
   - 🎤 **ton accroche**, une phrase pour la présenter ;
   - 🔮 **ton pari** : la moyenne que tu penses qu'elle aura. Juste à 1 point près, il te protège d'un défi. Il reste secret jusqu'à la fin de son vote.
3. **Quand ta bouteille est servie**, ton téléphone affiche 🎤 : **présente-la aux copains**. Tu ne la notes pas.
4. **Pour les autres bouteilles** : ta note sur 20. Une note de **6 ou moins, ou 18 ou plus**, s'explique en **un mot** (« bouchonné », « fada »…).
   Tu peux aussi ⚔️ **défier** la bouteille, 2 fois dans la soirée : tu paries qu'elle finira **sous la médiane** des bouteilles.
   - Défi gagné : −1 pt pour la bouteille défiée.
   - Défi perdu : −1 pt pour **ta** bouteille.
5. **Les notes restent cachées** jusqu'à ce que tout le monde ait voté. On peut ✏️ modifier son vote jusque-là.
6. Ensuite, chaque téléphone affiche la **moyenne**, le **pari** du propriétaire, les **défis** posés (verdict à la révélation),
   les **mots** du groupe (sans les noms) et la fiche **📚 Pour apprendre** : cépage, région, appellation et une notion de base.
   Les bouteilles déjà goûtées restent consultables en bas de la page.
7. **Pendant toute la soirée** : 📚 *Le site du club* (accueil ou menu ☰) ouvre les fiches, le quiz et les règles, servis par le téléphone de l'hôte, sans Internet.
8. **À la fin** : vote pour la 🏷️ plus belle étiquette et le 🎤 meilleur pitch. La **révélation** se feuillette sur ton téléphone (en paysage).

Bonus et malus inchangés : prix (barème 10 €), caviste, distance, couleur préférée.

---

## 🏆 La révélation à découvert

| Diapo | Contenu |
|---|---|
| Les trophées des bouteilles | ⚡ clivant · 🤝 corda · 🏷️ étiquette · 💰 rapport qualité/prix |
| Les trophées du jeu | 🎤 le tribun (meilleur pitch) · 🔮 le lucide (meilleur pari) · 🎈 le mytho (le pari le plus gonflé) · ⚔️ le duelliste (défis gagnés) · 💣 le kamikaze (défis perdus) · 🕊️ le diplomate (aucune note extrême) |
| Les palais | 😇 le brave · 😈 l'enculé |
| ⚔️ Les défis | Chaque défi, la moyenne de la bouteille, la médiane de la soirée, gagné ou perdu |
| Classements | 3️⃣ olympique (une note de vengeance isolée ne compte pas) · 2️⃣ normalisé · 1️⃣ brut · 🏆 général avec podium |
| 🧮 Le détail des bonus | Prix, achat, distance, défis reçus, pari, défis ratés, total |

Règles de calcul (modifiables dans `js/config.js`) :
- la **médiane** est celle des moyennes brutes des bouteilles (notes seules, sans bonus). Il faut être **strictement en dessous** pour qu'un défi soit gagné ;
- le **pari** compare la moyenne prévue à la moyenne brute obtenue. Juste à 1 point près, il annule 1 point de défi gagné contre la bouteille ;
- un **retardataire** peut noter une bouteille déjà terminée, mais sans défi.

## En cas de pépin
| Problème | Solution |
|---|---|
| Un téléphone n'ouvre pas la page | Il est bien sur le même Wi-Fi que toi ? Couper ses **données mobiles** aide certains Android |
| Le partage refuse un appareil | Limite du partage atteinte : passez sur le Wi-Fi de la box, ou deux copains votent sur le même téléphone (chacun avec son prénom et son code, en se déconnectant entre les deux : ☰ → Me déconnecter) |
| « Des membres sont déjà inscrits… » en changeant de mode | Normal : le mode de jeu se choisit avant les inscriptions (♻️ Nouvelle soirée) |
| Termux fermé ou téléphone redémarré | Relance `vinasse` : la partie reprend où elle en était, les téléphones se reconnectent tout seuls |
| Code oublié | Animateur → 🔓 à côté du prénom : le prochain code tapé devient le nouveau |
