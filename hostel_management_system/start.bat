@echo off
set "PATH=%CD%\node-v20.12.2-win-x64;%PATH%"

echo ==============================================
echo Starting Hostel Management System Validation
echo ==============================================
echo.
echo Trying to run the Node.js server...
echo Go to http://localhost:3000 to use the application.
echo.

node server.js
pause
