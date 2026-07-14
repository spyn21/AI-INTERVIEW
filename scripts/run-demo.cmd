@echo off
setlocal
set "repoRoot=%~dp0.."
pushd "%repoRoot%"
start "Interview Backend" cmd /k "cd /d "%repoRoot%\apps\backend" && bun index.ts"
start "Interview Frontend" cmd /k "cd /d "%repoRoot%\apps\frontend" && bun --hot src/index.ts"
popd
exit /b 0
