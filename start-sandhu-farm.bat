@echo off
rem Builds the app and starts Sandhu Farm on one address (app + API), then opens the browser.
rem The built app installs on a phone and keeps working offline.
cd /d "%~dp0"
if not exist server\node_modules (cd server && call npm install && cd ..)
if not exist client\node_modules (cd client && call npm install && cd ..)
cd client && call npm run build && cd ..
start "Sandhu Farm" cmd /k "cd /d %~dp0server && npm start"
timeout /t 8 /nobreak >nul
start http://localhost:5050
