@echo off
cd /d "%~dp0"
where node.exe >nul 2>&1 || (echo Install Node.js 24 first & pause & exit /b 1)
if not exist node_modules\.bin\vite.cmd (
 call npm.cmd ci || (pause & exit /b 1)
)
call npm.cmd test || (pause & exit /b 1)
call npm.cmd run build || (pause & exit /b 1)
call npm.cmd run dev
pause
