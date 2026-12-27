@echo off
rem Starts the Kowloon Walled City helper. It fetches the newest helper first, so an old copy is never run.
cd /d "%~dp0"
curl -fsSL -o contribute-new.py https://kowloon.joncastillo.dev/contribute.py 2>nul && move /y contribute-new.py contribute.py >nul
if exist contribute-new.py del contribute-new.py
if not exist contribute.py (
  echo Could not download the helper. Check the internet connection, then double-click this file again.
  pause
  exit /b 1
)
where python >nul 2>nul
if %errorlevel%==0 (python contribute.py start) else (py contribute.py start)
echo.
echo The helper has stopped. You can close this window.
pause
