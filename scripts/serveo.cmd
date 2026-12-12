@echo off
cd /d "%~dp0..\server"
ssh -o StrictHostKeyChecking=no -o ServerAliveInterval=30 -R 80:127.0.0.1:8787 serveo.net >> serveo.log 2>&1
