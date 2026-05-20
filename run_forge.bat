@echo off
cd /d "%~dp0stable-diffusion-webui-forge"
set PYTHONIOENCODING=utf-8
set PYTHONUTF8=1
powershell -Command "& { venv\Scripts\python.exe -u launch.py --xformers --skip-python-version-check --api } *>&1 | Tee-Object -FilePath '%~dp0forge_log.txt'"
echo Exit code: %errorlevel% >> "%~dp0forge_log.txt"
