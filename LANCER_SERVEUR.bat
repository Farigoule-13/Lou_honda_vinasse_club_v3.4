@echo off
chcp 65001 >nul
title Lou Honda Vinasse Club - SERVEUR (laisser ouvert)
cd /d "%~dp0server"
where node >nul 2>nul || (echo Node.js n est pas installe : https://nodejs.org (version LTS^) & pause & exit /b)
start "" http://localhost:3000/tv
node server.js
pause
