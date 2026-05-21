@echo off
title SAGA Server

echo [SAGA] 기존 서버 종료 중...
taskkill /F /IM node.exe    > nul 2>&1
taskkill /F /IM tsx.exe     > nul 2>&1
taskkill /F /IM python.exe  > nul 2>&1
taskkill /F /IM pythonw.exe > nul 2>&1
echo  [Done] node / SD Forge 프로세스 종료 완료
timeout /t 2 > nul

echo [SAGA] Starting server...
echo  - Next.js  : http://localhost:3000
echo  - Socket   : http://localhost:3001
echo  - 스테이블 디퓨전 로컬웹 : http://127.0.0.1:7860
echo.
echo Press Ctrl+C or close this window to stop.
echo.

cd /d "%~dp0"
npm run dev
