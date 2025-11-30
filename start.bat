@echo off
echo ========================================
echo    AI Reading Companion - Startup
echo ========================================
echo.

REM Check if Python is available
where python >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo Error: Python is not installed or not in PATH
    pause
    exit /b 1
)

REM Check if Node.js is available
where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo Error: Node.js is not installed or not in PATH
    pause
    exit /b 1
)

echo Starting Backend Server...
cd backend

REM Create virtual environment if it doesn't exist
if not exist venv (
    echo Creating Python virtual environment...
    python -m venv venv
)

REM Activate virtual environment
call venv\Scripts\activate

REM Install dependencies
echo Installing backend dependencies...
pip install -r requirements.txt -q

REM Check for .env file
if not exist .env (
    echo.
    echo WARNING: No .env file found!
    echo Please create backend\.env with your Gemini API key:
    echo GEMINI_API_KEY=your_key_here
    echo.
)

REM Start backend in a new window
start "AI Reading Companion - Backend" cmd /k "cd /d %cd% && venv\Scripts\activate && uvicorn app.main:app --reload --host 0.0.0.0 --port 8000"

cd ..

echo Starting Frontend Server...
cd frontend

REM Install dependencies if node_modules doesn't exist
if not exist node_modules (
    echo Installing frontend dependencies...
    npm install
)

REM Start frontend
start "AI Reading Companion - Frontend" cmd /k "npm run dev"

cd ..

echo.
echo ========================================
echo    Servers are starting...
echo ========================================
echo.
echo Backend:  http://localhost:8000
echo Frontend: http://localhost:5173
echo.
echo Press any key to exit this window...
pause >nul

