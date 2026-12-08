@echo off
setlocal EnableExtensions DisableDelayedExpansion
title OMEGA7 Connected Workstation
cd /d "%~dp0"
echo OMEGA7 - Full local Studio and canonical cloud runtime
echo Local Hub authentication stays on this computer.
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0Start-OMEGA-Integrated.ps1" -ApprovedRoot "%~1" -Connected
set "OMEGA_EXIT=%ERRORLEVEL%"
if not "%OMEGA_EXIT%"=="0" pause
exit /b %OMEGA_EXIT%
