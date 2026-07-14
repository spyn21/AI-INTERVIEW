@echo off
setlocal
pushd "%~dp0..\apps\backend"
bun index.ts
popd
exit /b %ERRORLEVEL%
