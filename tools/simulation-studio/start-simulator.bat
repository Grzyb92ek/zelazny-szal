@echo off
setlocal
where node >nul 2>nul
if errorlevel 1 (
  echo Zainstaluj Node.js 20 lub nowszy i dodaj go do PATH.
  pause
  exit /b 1
)
node "%~dp0server.cjs" --open
if errorlevel 1 pause
