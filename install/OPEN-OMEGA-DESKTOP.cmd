@echo off
setlocal EnableExtensions DisableDelayedExpansion
cd /d "%~dp0"
title OMEGA Native Local Compute
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0Start-OMEGA-Integrated.ps1" -ApprovedRoot "%~1" -NativeDesktop
set "OMEGA_EXIT=%ERRORLEVEL%"
if not "%OMEGA_EXIT%"=="0" (
  echo OMEGA native workspace startup held. See the preceding diagnostic.
  pause
)
exit /b %OMEGA_EXIT%
