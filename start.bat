@echo off
title Number System Conversion & Visualization Simulator
cd /d "%~dp0"
node server.js --open
if errorlevel 1 (
  echo.
  echo Node.js not found — opening index.html directly in your browser...
  start "" "index.html"
)
