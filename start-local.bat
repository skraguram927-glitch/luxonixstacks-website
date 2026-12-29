@echo off
setlocal
title Luxonixstacks Website Launcher
cd /d "%~dp0"
if not exist .env copy .env.example .env >nul

where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo Node.js is not installed on this computer.
  echo Please install Node.js 24 LTS from https://nodejs.org
  echo After installing Node.js, run start-local.bat again.
  echo.
  start "" "https://nodejs.org/en/download"
  pause
  exit /b 1
)

for /f "tokens=1 delims=." %%v in ('node -p "process.versions.node"') do set NODE_MAJOR=%%v
if %NODE_MAJOR% LSS 22 (
  echo.
  echo Node.js 22.5 or newer is required. You have:
  node -v
  echo Please install Node.js 24 LTS from https://nodejs.org
  echo.
  start "" "https://nodejs.org/en/download"
  pause
  exit /b 1
)

echo.
echo Starting Luxonixstacks website...
echo A new window titled "Luxonixstacks Server" will open.
echo Keep that window open while using the website.
echo.
start "Luxonixstacks Server" cmd /k node server.js
timeout /t 3 /nobreak >nul
start "" "http://localhost:3000"
echo Your browser should now open http://localhost:3000
timeout /t 3 /nobreak >nul
exit /b 0
