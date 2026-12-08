@echo off
chcp 65001 >nul
cd /d "%~dp0server"
where node >nul 2>nul || (echo Node.js n est pas installe : https://nodejs.org (version LTS^) & pause & exit /b)
echo.
echo  Simulations du Lou Honda Vinasse Club : des soirees imaginaires jouees avec les vraies regles.
echo  1000 soirees = quelques secondes, 5000 = environ 30 secondes.
echo.
set /p N="Combien de soirees simuler ? (Entree = 2000) : "
if "%N%"=="" set N=2000
node tools/simulations.js --n %N%
for /f "delims=" %%f in ('dir /b /o-d "..\rapports\simulations_*.html" 2^>nul') do (start "" "..\rapports\%%f" & goto fin)
:fin
pause
