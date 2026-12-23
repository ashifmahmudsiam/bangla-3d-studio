@echo off
rem Double-click to get the newest version
chcp 65001 >nul
cd /d "%~dp0"
node gateway\update.js
pause
