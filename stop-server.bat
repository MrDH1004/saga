@echo off
title SAGA Server Stop

echo [SAGA] 서버 종료 중...
echo.
taskkill /F /IM node.exe    > nul 2>&1
taskkill /F /IM tsx.exe     > nul 2>&1
taskkill /F /IM python.exe  > nul 2>&1
taskkill /F /IM pythonw.exe > nul 2>&1
echo  [Done] node / SD Forge 프로세스 종료 완료
echo.
echo [SAGA] 모든 서버가 중지되었습니다.
timeout /t 2 > nul
