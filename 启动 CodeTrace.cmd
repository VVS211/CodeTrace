@echo off
setlocal
chcp 65001 >nul
title CodeTrace
cd /d "%~dp0"
where node.exe >nul 2>&1
if errorlevel 1 goto neednode
node -e "const [a,b]=process.versions.node.split('.').map(Number);process.exit(a>22||(a===22&&b>=13)?0:1)"
if errorlevel 1 goto neednode
if not exist node_modules\typescript\package.json (
  echo [CodeTrace] Installing dependencies for first run...
  call npm.cmd install --no-fund --no-audit
  if errorlevel 1 goto failed
)
if not exist dist\index.html (
  echo [CodeTrace] Building frontend bundle...
  call npm.cmd run build
  if errorlevel 1 goto failed
)
node server\launch.mjs
if errorlevel 1 goto failed
exit /b 0
:neednode
echo CodeTrace requires Node.js 22.13 or newer.
:failed
pause
exit /b 1
