@echo off
setlocal
cd /d "%~dp0"

set "SKIP_RUN=0"
if /I "%~1"=="--skip-run" set "SKIP_RUN=1"
if /I "%~1"=="--install-only" set "SKIP_RUN=1"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js was not found. Install it from https://nodejs.org/ and try again.
  exit /b 1
)

where npm >nul 2>nul
if errorlevel 1 (
  echo npm was not found. Install Node.js from https://nodejs.org/ and try again.
  exit /b 1
)

echo Installing dependencies...
call npm install --no-audit --no-fund
if errorlevel 1 (
  exit /b %errorlevel%
)

if "%SKIP_RUN%"=="1" (
  echo Installation complete. Run npm run dev to start the app.
  exit /b 0
)

echo Starting the app...
call npm run dev
