#!/usr/bin/env bash
# =========================================================
# SAVIM — Installation sur le téléphone Android de l'hôte (une seule fois,
# puis à chaque nouvelle version). À lancer dans Termux :
#   bash ~/storage/downloads/INSTALLER_SAVIM_TERMUX.sh
# (si « storage » n'existe pas encore : tape d'abord  termux-setup-storage)
# =========================================================
set -e
echo "🍷 Installation du Lou Honda Vinasse Club (mode SAVIM)…"
[ -d ~/storage/downloads ] || { termux-setup-storage; sleep 4; }
[ -d ~/storage/downloads ] || { echo "❌ Autorise l'accès aux fichiers pour Termux, puis relance ce script."; exit 1; }

pkg update -y
pkg install -y nodejs unzip

# Le zip du jeu : celui du club (Lou_Honda_Vinasse_Club_v….zip) ou celui de GitHub (bouton « Code → Download ZIP »,
# nommé par exemple vinasse-club-main.zip). On prend le plus récent des zips de Téléchargements qui contient le jeu.
ZIP="" ; TOP=""
for Z in $(ls -t ~/storage/downloads/*.zip 2>/dev/null); do
  ENTRY=$(unzip -Z1 "$Z" 2>/dev/null | grep -m1 'LANCER_SOIREE_ANDROID\.sh$' || true)
  if [ -n "$ENTRY" ]; then ZIP="$Z"; TOP=$(dirname "$ENTRY"); break; fi
done
[ -n "$ZIP" ] || { echo "❌ Aucun zip du jeu dans Téléchargements (Lou_Honda_Vinasse_Club_v….zip, ou le zip téléchargé sur GitHub)."; exit 1; }
echo "📦 $(basename "$ZIP")"
NAME=$(basename "$ZIP" .zip)
if [ "$TOP" = "." ]; then                      # zip sans dossier : on en crée un
  mkdir -p ~/"$NAME" && unzip -oq "$ZIP" -d ~/"$NAME"
else
  unzip -oq "$ZIP" -d ~/ && NAME="$TOP"
fi
NEW=~/"$NAME"

# Nouvelle version : on garde la soirée et les réglages de l'ancienne
if [ -d ~/lhvc/server/data ] && [ "$(readlink -f ~/lhvc)" != "$(readlink -f "$NEW")" ]; then
  mkdir -p "$NEW/server"
  cp -r ~/lhvc/server/data "$NEW/server/"
  echo "↪ Données de l'ancienne version reprises."
fi
ln -sfn "$NEW" ~/lhvc
chmod +x ~/lhvc/LANCER_SAVIM.sh ~/lhvc/LANCER_SOIREE_ANDROID.sh ~/lhvc/LANCER_TEST_SOIREE_ANDROID.sh 2>/dev/null
grep -q "alias savim=" ~/.bashrc 2>/dev/null || echo "alias savim='bash ~/lhvc/LANCER_SAVIM.sh'" >> ~/.bashrc
grep -q "alias vinasse=" ~/.bashrc 2>/dev/null || echo "alias vinasse='bash ~/lhvc/LANCER_SOIREE_ANDROID.sh'" >> ~/.bashrc
grep -q "alias vinasse-test=" ~/.bashrc 2>/dev/null || echo "alias vinasse-test='bash ~/lhvc/LANCER_TEST_SOIREE_ANDROID.sh'" >> ~/.bashrc

cd ~/lhvc/server && node run-tests.js | tail -1
echo ""
echo "✅ Installé dans ~/lhvc ($NAME)."
echo "   Ferme et rouvre Termux, puis tape :"
echo "     vinasse       → la soirée de dégustation sur ton téléphone (sans PC ni télé)"
echo "     vinasse-test  → la même chose pour un essai, avec des données à part"
echo "     savim         → l'appli du salon des vignerons"
