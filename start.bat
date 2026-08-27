@echo off
setlocal enabledelayedexpansion
echo Starting SplitSmart Backend and Frontend...

set "ROOT_DIR=%~dp0"

start "SplitSmart Backend API (Port 5000)" cmd /k "cd /d "%ROOT_DIR%backend" && npm start"
start "SplitSmart Frontend (Port 3000)" cmd /k "cd /d "%ROOT_DIR%frontend" && npm run dev"

echo Both servers are launching!
echo Backend API: http://localhost:5000
echo Frontend:    http://localhost:3000
echo Opening http://localhost:3000 in your default browser...
timeout /t 3 /nobreak >nul
start http://localhost:3000
