#!/usr/bin/env bash
# =========================================================
# SAVIM — Lance le serveur sur le téléphone Android de l'hôte (Termux).
#   bash ~/lhvc/LANCER_SAVIM.sh      (ou simplement :  savim)
# Active d'abord ton partage de connexion, puis lance ce script.
# =========================================================
cd "$(dirname "$(readlink -f "$0")")/server" || exit 1
command -v node >/dev/null || { echo "Node.js manque : relance INSTALLER_SAVIM_TERMUX.sh"; exit 1; }
# Empêche Android d'endormir le serveur quand l'écran s'éteint
command -v termux-wake-lock >/dev/null && termux-wake-lock
# Ouvre l'écran de l'hôte dans le navigateur 2 s après le démarrage
command -v termux-open-url >/dev/null && (sleep 2; termux-open-url "http://localhost:${PORT:-3000}/savim") &
LHVC_MODE=savim node server.js
