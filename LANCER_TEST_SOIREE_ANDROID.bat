@echo off
chcp 65001 >nul
title Lou Honda Vinasse Club - ESSAI soiree telephone (laisser ouvert)
rem Essai sur PC du mode « soirée sur l'Android de l'hôte » : mêmes écrans, données À PART (server\data-test).
rem Le vrai serveur (server\data) n'est pas touché. Pour remettre l'essai à zéro : supprimer le dossier server\data-test.
cd /d "%~dp0server"
where node >nul 2>nul || (echo Node.js n est pas installe : https://nodejs.org (version LTS^) & pause & exit /b)
set LHVC_MODE=android
set LHVC_DATA=data-test
start "" http://localhost:3000/hote
node server.js
pause
