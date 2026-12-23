@echo off
rem Double-click to start Bangla 3D Studio with the AI Gateway
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js 22.13 or newer is needed. Get it from https://nodejs.org and run this again.
  pause
  exit /b 1
)
node gateway\start.js %*
if errorlevel 1 pause
