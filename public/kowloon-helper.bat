@echo off
rem Starts the Kowloon Walled City helper. Keep this file in the same folder as contribute.py.
cd /d "%~dp0"
if not exist contribute.py (
  echo contribute.py is not in this folder. Download it from https://kowloon.joncastillo.dev/contribute.py and put it beside this file.
  pause
  exit /b 1
)
where python >nul 2>nul
if %errorlevel%==0 (python contribute.py start) else (py contribute.py start)
echo.
echo The helper has stopped. You can close this window.
pause
