@echo off
setlocal enabledelayedexpansion
cd /d "%~dp0"

echo ==================================================
echo   AJ Saloon DMS - Local Test Launcher
echo ==================================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js is not installed or not in PATH.
  echo Please install Node.js 20+ from https://nodejs.org/
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo [1/4] Installing dependencies...
  call npm.cmd install
  if errorlevel 1 (
    echo [ERROR] npm install failed.
    pause
    exit /b 1
  )
) else (
  echo [1/4] Dependencies already installed.
)

echo.
echo [2/4] Running TypeScript and ESLint checks...
call npm.cmd run typecheck
if errorlevel 1 (
  echo [ERROR] TypeScript check failed.
  pause
  exit /b 1
)
call npm.cmd run lint
if errorlevel 1 (
  echo [ERROR] ESLint check failed.
  pause
  exit /b 1
)

echo.
echo [3/4] Checking .env and DATABASE_URL...
if not exist ".env" (
  if "%DATABASE_URL%"=="" (
    echo ========================================================
    echo [ERROR] No .env file found!
    echo The app cannot log in without a PostgreSQL database.
    echo.
    echo 1. Create a file named .env (copy from .env.example)
    echo 2. Put your Supabase DATABASE_URL inside .env
    echo 3. Run setup-database.bat to create the tables in Supabase
    echo ========================================================
    echo.
    pause
    exit /b 1
  )
)

echo.
echo [4/4] Building and starting production PWA server...
call npm.cmd run build
if errorlevel 1 (
  echo [ERROR] Production build failed.
  pause
  exit /b 1
)

echo.
echo ==================================================
echo   App is starting at: http://localhost:3000
echo   Press Ctrl+C to stop the server.
echo ==================================================
start "" "http://localhost:3000"
call npm.cmd run start
pause
