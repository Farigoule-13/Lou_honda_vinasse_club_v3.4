# 🥂 Lou Honda Vinasse Club au SAVIM — guide express (v2.6)

Salon des vignerons, Parc Chanot (Marseille), du 20 au 23 novembre 2026.
Ni champagne ni gastronomie dans l'appli : seulement les **173 exposants vins** de la liste du salon.

---

## 👥 Pour les participants (à envoyer dans le groupe)

1. **Avant d'entrer** : connecte-toi au partage de connexion de l'hôte (QR « Wi-Fi » sur son téléphone),
   puis scanne le QR « Appli ». Donne ton prénom : c'est tout.
2. **Garde l'onglet ouvert toute la journée.** Tu peux t'éloigner, couper le Wi-Fi, repasser en 4G :
   tes notes restent sur ton téléphone. Ne vide pas l'historique du navigateur avant la fin.
3. **Au stand** : 🥂 *Je goûte* → l'exposant (recherche par nom, village ou numéro) → le vin → ta note → ✓.
   Le vin n'est pas dans la liste ? ➕ *Un vin qui n'est pas dans la liste*.
4. **Un copain doit goûter le même vin ?** Après ta note : 📤 *Faire goûter aux copains*.
   Il scanne le QR avec 📷 *Scanner*, ou tape le **code** affiché (ex. `47.3` = 3e vin de l'exposant 47).
5. **Bouteille commune** : choisissez-la ensemble, **une seule personne** la crée (🍾), puis montre le QR aux autres.
6. **En fin de salon** : reconnecte-toi au Wi-Fi de l'hôte, l'envoi est automatique (pastille verte en haut à droite).
   Si ça ne marche pas : 📤 *Envoyer à l'hôte* → 📎 *Envoyer le fichier* par WhatsApp.
   On peut renvoyer autant de fois qu'on veut : rien n'est compté deux fois.

La pastille en haut à droite : 🟢 l'hôte a tout reçu · 🟡 des notes attendent d'être envoyées · ⚪ jamais envoyé.
Les notes des autres restent **secrètes** jusqu'à la révélation. Le 📝 mémo perso ne quitte jamais ton téléphone.

**iPhone** : reste dans Safari (ne l'ajoute pas à l'écran d'accueil, il aurait une mémoire séparée).
Si la page se recharge sans réseau, elle peut rester blanche : pas de panique, les notes sont gardées ;
rouvre-la une fois revenu sur le Wi-Fi de l'hôte.

---

## 📱 Pour l'hôte

**Installation** (une fois, comme la v2.5) : `Lou_Honda_Vinasse_Club_v2.6.zip` dans Téléchargements, puis dans Termux :
`bash ~/storage/downloads/INSTALLER_SAVIM_TERMUX.sh`. Les tests doivent finir par `✅ 397/397 tests réussis.`

**Le jour J**
1. Active le partage de connexion, puis dans Termux : `savim`. La page **/savim** s'ouvre :
   - **1 · Wi-Fi** : QR du partage de connexion (renseigne nom + mot de passe une fois dans 🎛️ *Réglages Wi-Fi*) ;
   - **2 · Appli** : QR de l'appli du salon ;
   - **3 · Adresse** : pour ceux qui utilisent la version en ligne (voir plus bas).
2. Toi aussi tu notes : bouton 🥂 *Mon appli*.
3. Laisse Termux tourner (le « wake lock » empêche Android d'endormir le serveur). La fenêtre affiche chaque envoi reçu.

**Les résultats** : bouton 🏆 *Résultats* (ou `http://localhost:3000/resultats`), code animateur (1664 par défaut).
- Tu vois qui a envoyé combien de notes.
- 📎 *Importer des fichiers* : pour ceux qui t'ont envoyé leur fichier par message.
- 🏆 *Lancer la révélation* : les diapos défilent (glisse le doigt ou ◀ ▶). *Tout voir d'un coup* pour partager une capture.
- Les exposants et les vins **sans aucune note n'apparaissent nulle part**.

**Version en ligne (facultatif, la plus solide hors connexion)**
Le dossier `public/salon` est une appli autonome. Mis en ligne en **https** (par ex. glisser le dossier sur
Netlify Drop, ou GitHub Pages), elle s'ouvre même sans réseau et la caméra de 📷 *Scanner* fonctionne partout.
Dans ce cas, l'envoi se fait par 📤 *Envoyer à l'hôte* → *Par le Wi-Fi de l'hôte* (l'appli ouvre une page de ton serveur
qui reçoit les notes) ou par fichier. La page `resultats.html` de la version en ligne marche aussi sans serveur : on y importe les fichiers de chacun.

---

## 🏆 Les classements

Plus aucun bonus ni malus (prix, caviste, distance, préférence) ni charclage / bouclier. Deux pistes séparées :
**🥂 dégustations aux stands** et **🍾 bouteilles communes**.

| Vins (pour chaque piste) | Comment |
|---|---|
| 🏆 Général | Moyenne « lissée » : un vin noté par peu de monde est tiré vers la moyenne du jour. **2 notes minimum** (si le groupe était trop dispersé, les vins à 1 note sont acceptés et c'est signalé) |
| ⚖️ Normalisé | Chacun ramené à son propre barème (le sévère et le généreux pèsent pareil) |
| 🥉 Olympique | Sans la meilleure ni la pire note (3 notes min.) |
| ⚡ Clivant / 🤝 Corda | Plus grand / plus petit écart entre les notes (3 notes min.) |
| 🔴⚪🌸🟠🍯🫧 Par couleur | Rouges, blancs, rosés, orange, moelleux et doux, bulles |
| ❤️ Coups de cœur | 3 cœurs par personne pour toute la journée |
| 🛒 Le portefeuille | Le vin le plus acheté (case « j'en ai acheté ») |
| 💎 La pépite | Bouteilles communes seulement : meilleure note pour le prix (prix facultatif, sans malus) |
| 🍇 Cépage roi · 🗺️ Tour de France · 🏰 Domaine du jour · 🌱 Bio / HVE / sans label | Moyennes par cépage, région, exposant, label |

| Personnes | Comment |
|---|---|
| 😇 Le brave / 😈 L'enculé | Notes au-dessus / en dessous de celles des autres sur les mêmes vins (3 notes min.) |
| 🐑 Le mouton / 🤘 Le rebelle | Toujours / jamais d'accord avec le groupe |
| 🧭 L'explorateur | Le plus de régions et de cépages différents goûtés |
| 🐺 Le loup solitaire | Le plus de vins goûtés par lui seul |
| 📣 L'influenceur | Ses QR codes ont été les plus scannés |
| 🔎 Le dénicheur | A noté un vin en premier, puis les autres l'ont aimé |
| 🔄 L'ouvert d'esprit | Note mieux la couleur qu'il dit ne pas préférer |
| 🎯 L'empégué | Degré deviné à 0,5° près (quand quelqu'un a saisi le vrai degré). Jamais obligatoire |
| 👯 Jumeaux de palais / 🐶🐱 Chien et chat / 🫂 Inséparables | Les paires les plus proches, les plus opposées, avec le plus de vins en commun |
| 🪪 La carte de chacun | Nombre de vins, moyenne, son meilleur vin, sa région, son cépage, sa couleur, ses coups de cœur |

---

## 📚 La base des vins

- **173 exposants** (liste du site du salon, relevée le 21/11/2026, que le salon dit « non exhaustive »). Pas de numéros de stand sur le site :
  le numéro affiché dans l'appli est celui de la liste, pas celui de l'allée.
- **400 cuvées** relevées sur les sites de **74 domaines** : couleur, appellation, cépages, millésime et arômes **quand le site les donne**.
  Rien n'est inventé : un champ vide = information introuvable. Beaucoup de sites étaient injoignables ou n'affichent pas leurs vins :
  pour ces domaines, on ajoute les cuvées sur place (elles circulent ensuite vers les copains via le serveur ou les QR).
- **Fiches pour apprendre** : 57 cépages, 14 régions, une soixantaine d'appellations, 12 notions de base (millésime, AOP/IGP, bio/HVE/Demeter,
  vin orange, vin jaune, bulles, VDN…). Elles s'ouvrent d'un geste depuis un vin, un exposant ou l'onglet 📚 *Apprendre*.
- Pour mettre la base à jour : `tools/donnees/` (liste + relevés) puis `python3 tools/build_db.py tools/donnees/exposants_base.py tools/donnees/raw.txt public/salon/data/exposants.js public/salon/data/fiches.js`.
