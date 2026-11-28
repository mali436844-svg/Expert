@echo off
setlocal enabledelayedexpansion
cd /d "%~dp0"

echo ========================================================
echo   AJ Saloon DMS - Database Setup ^& Migration (Supabase)
echo ========================================================
echo.

if not exist ".env" (
  echo [ERROR] No .env file found!
  echo.
  echo Please create a file named .env in this folder:
  echo   %cd%\.env
  echo.
  echo Copy .env.example to .env and put your Supabase DATABASE_URL inside it.
  echo Example:
  echo   DATABASE_URL="postgresql://postgres.yourprojectid:yourpassword@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres?sslmode=require"
  echo   AUTH_SECRET="my-super-secret-key-1234567890"
  echo.
  pause
  exit /b 1
)

echo [1/2] Found .env file. Testing database schema push...
echo Running: npx drizzle-kit push
echo.

call npx.cmd drizzle-kit push
if errorlevel 1 (
  echo.
  echo [ERROR] Failed to connect or push schema to database.
  echo Please verify:
  echo   1. Your password inside .env is correct (no brackets []).
  echo   2. You used the Session Pooler (port 5432) from Supabase.
  echo   3. Your internet connection is active.
  echo.
  pause
  exit /b 1
)

echo.
echo ========================================================
echo   SUCCESS! All tables are created in Supabase!
echo   You can now launch the app with test-app.bat
echo ========================================================
pause
