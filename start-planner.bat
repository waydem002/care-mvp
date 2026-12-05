@echo off
REM Starts the tour planner on this computer only (not reachable from other devices).
cd /d "%~dp0"
if not exist "node_modules" (
  echo First start: installing, this takes a few minutes...
  call npm install
)
if not exist ".next" (
  echo Building the planner...
  call npm run build
)
start "" http://localhost:3000
call npx next start -H 127.0.0.1 -p 3000
pause
