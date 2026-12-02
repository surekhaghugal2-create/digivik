@echo off
setlocal
cd /d "%~dp0"
title DIGIVIK WorkFlow - Local Server
where node >nul 2>&1
if %errorlevel%==0 (
  echo Starting DIGIVIK WorkFlow using Node.js...
  start "" "http://localhost:5175"
  node server.cjs
  if errorlevel 1 pause
  exit /b
)
where py >nul 2>&1
if %errorlevel%==0 (
  echo Starting DIGIVIK WorkFlow using Python...
  start "" "http://localhost:5175"
  py -m http.server 5175 --bind 127.0.0.1
  pause
  exit /b
)
echo No Node.js or Python found. Opening index.html directly.
start "" "%~dp0index.html"
pause
