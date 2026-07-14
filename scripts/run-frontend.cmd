@echo off
setlocal
pushd "%~dp0..\apps\frontend"
bun --hot src/index.ts
popd
exit /b %ERRORLEVEL%
