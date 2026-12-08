#!/usr/bin/env bash
# Essai (Mac, Linux ou Termux) du mode « soirée sur l'Android de l'hôte », avec des données À PART (server/data-test).
# Remise à zéro de l'essai : supprimer le dossier server/data-test.
cd "$(dirname "$(readlink -f "$0")")/server" || exit 1
command -v termux-open-url >/dev/null && (sleep 2; termux-open-url "http://localhost:${PORT:-3000}/hote") &
LHVC_MODE=android LHVC_DATA=data-test node server.js
