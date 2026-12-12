@echo off
cd /d "%~dp0"
npx.cmd expo start --tunnel --port 8083 >> tunnel.log 2>&1
