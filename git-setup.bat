@echo off
REM ============================================================
REM  VoltTwin AI — GitHub Setup Script
REM  Run this from the volttwin/ directory in Git Bash or
REM  any terminal where git is on PATH.
REM ============================================================

cd /d "%~dp0"

echo.
echo [1/6] Verifying .gitignore entries...
findstr /c:"node_modules" .gitignore > nul && echo   OK: node_modules/ && goto check_next1
echo   MISSING: node_modules in .gitignore
:check_next1
findstr /c:".next" .gitignore > nul && echo   OK: .next/
findstr /c:"venv/" .gitignore > nul && echo   OK: venv/
findstr /c:".env" .gitignore > nul && echo   OK: .env
findstr /c:"__pycache__" .gitignore > nul && echo   OK: __pycache__/
echo.

echo [2/6] Initializing Git repository...
if exist ".git" (
    echo   Git already initialized.
) else (
    git init
    echo   Git initialized.
)
echo.

echo [3/6] Setting local git identity...
git config user.email "volttwin@hackathon.dev"
git config user.name "VoltTwin AI"
echo   Identity set.
echo.

echo [4/6] Renaming branch to main...
git checkout -b main 2>nul || git branch -m main
echo.

echo [5/6] Staging all project files...
git add .
echo   Staged files:
git diff --cached --name-only | find /c /v "" > temp_count.txt
set /p FILE_COUNT=<temp_count.txt
del temp_count.txt
echo   Total files staged: %FILE_COUNT%
echo.

echo [6/6] Creating initial commit...
git commit -m "Initial VoltTwin AI MVP"
echo.

echo ============================================================
echo   DONE! Git repository is ready.
echo.
echo   Next steps to publish to GitHub:
echo.
echo   1. Create a new repo at https://github.com/new
echo      - Name: volttwin-ai
echo      - Description: Real-Time EV Battery Digital Twin Platform
echo      - Visibility: Public or Private
echo      - Do NOT initialize with README (we already have one)
echo.
echo   2. Add the remote:
echo      git remote add origin https://github.com/YOUR_USERNAME/volttwin-ai.git
echo.
echo   3. Push:
echo      git push -u origin main
echo ============================================================
