@echo off
echo 🚀 Building Loupedeck Controller Desktop Applications
echo ==================================================

REM Check if npm is available
where npm >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo ❌ npm is required but not installed
    pause
    exit /b 1
)

REM Install dependencies
echo 📦 Installing dependencies...
call npm install

REM Generate icon
echo 🎨 Generating application icon...
node electron/generate-icon.js

REM Build applications
echo 🏗️  Building applications...

if "%1"=="all" (
    echo 📱 Building for all platforms...
    call npm run build:win
    call npm run build:linux
    echo ✅ Cross-platform builds completed
) else if "%1"=="linux" (
    echo 🐧 Building for Linux...
    call npm run build:linux
) else if "%1"=="windows" (
    echo 🪟 Building for Windows...
    call npm run build:win
) else (
    echo 📱 Building for current platform...
    call npm run build
)

echo.
echo 🎉 Build completed!
echo 📁 Check the 'dist' folder for your application packages
echo.
echo 🚀 To run the application:
echo    - Install the generated package for your platform
echo    - Or run: npm run electron
echo.
echo 📖 For more information, see DESKTOP_README.md

pause
