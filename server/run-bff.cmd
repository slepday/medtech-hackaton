@echo off
cd /d "%~dp0"
node src\index.mjs >> bff.log 2>&1
