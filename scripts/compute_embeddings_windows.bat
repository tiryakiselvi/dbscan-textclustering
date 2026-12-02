@echo off
rem Berechnet die Sentence-Embeddings auf einem Windows-PC (CPU oder NVIDIA-GPU).
rem Legt eine eigene Umgebung in .venv-emb an, installiert die Pakete einmal
rem und schreibt dann die .npy-Dateien nach cache\. Die Ausgabe steht auch in cache\embedding_run.log.

cd /d "%~dp0\.."

set PY=
where py >nul 2>nul && set PY=py -3
if "%PY%"=="" if exist "%USERPROFILE%\anaconda3\python.exe" set PY=%USERPROFILE%\anaconda3\python.exe
if "%PY%"=="" if exist "%USERPROFILE%\anaconda2025\python.exe" set PY=%USERPROFILE%\anaconda2025\python.exe
if "%PY%"=="" set PY=python

if not exist .venv-emb\Scripts\python.exe (
    echo Lege die Umgebung .venv-emb an ...
    %PY% -m venv .venv-emb
)
.venv-emb\Scripts\python.exe -m pip install --upgrade pip > cache\embedding_install.log 2>&1
.venv-emb\Scripts\python.exe -m pip install -r requirements-embeddings.txt >> cache\embedding_install.log 2>&1
echo Pakete installiert. Berechne die Embeddings ...
.venv-emb\Scripts\python.exe scripts\compute_embeddings.py > cache\embedding_run.log 2>&1
type cache\embedding_run.log
echo.
echo Fertig. Dieses Fenster kann geschlossen werden.
pause
