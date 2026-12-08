@echo off
chcp 65001 >nul
cd /d "%~dp0server"
where node >nul 2>nul || (echo Node.js n est pas installe : https://nodejs.org (version LTS^) & pause & exit /b)
node run-tests.js
pause
