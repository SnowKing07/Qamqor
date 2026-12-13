@echo off
setlocal
cd /d "%~dp0"
title Qamqor
set "QAMQOR_NODE=%~dp0runtime\node.exe"
if exist "%QAMQOR_NODE%" goto launch
set "QAMQOR_NODE=node.exe"
where node.exe >nul 2>nul
if not errorlevel 1 goto launch
echo Install Node.js 24 or newer, then reopen start.cmd.
pause
exit /b 1
:launch
"%QAMQOR_NODE%" server\launch.mjs %*
if not errorlevel 1 exit /b 0
echo Qamqor could not start. See the message above.
if /I not "%~1"=="--check" pause
exit /b 1
