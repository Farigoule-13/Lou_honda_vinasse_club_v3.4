#!/usr/bin/env bash
# =========================================================
# SOIRÉE SUR L'ANDROID DE L'HÔTE (v2.7) — pas de PC, pas de télé.
#   bash ~/lhvc/LANCER_SOIREE_ANDROID.sh      (ou simplement :  vinasse)
# Active d'abord ton partage de connexion (ou connecte-toi au Wi-Fi de la maison),
# puis lance ce script. Au 1er démarrage : « sans télé » + « tout à découvert ».
# =========================================================
cd "$(dirname "$(readlink -f "$0")")/server" || exit 1
command -v node >/dev/null || { echo "Node.js manque : relance INSTALLER_SAVIM_TERMUX.sh"; exit 1; }
# Empêche Android d'endormir le serveur quand l'écran s'éteint
command -v termux-wake-lock >/dev/null && termux-wake-lock
# Ouvre l'écran de l'hôte dans le navigateur 2 s après le démarrage
command -v termux-open-url >/dev/null && (sleep 2; termux-open-url "http://localhost:${PORT:-3000}/hote") &
LHVC_MODE=android node server.js
