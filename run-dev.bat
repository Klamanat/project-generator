@echo off
echo Starting Project Generator (dev mode)...
echo.

echo [1/2] Installing backend dependencies...
cd backend
call npm install
cd ..

echo [2/2] Installing frontend dependencies...
cd frontend
call npm install
cd ..

echo.
echo Starting servers...
start "Backend"  cmd /k "cd /d D:\project-generator\backend  && npm run dev"
timeout /t 2 /nobreak >nul
start "Frontend" cmd /k "cd /d D:\project-generator\frontend && npm run dev"

echo.
echo Backend:  http://localhost:8000
echo Frontend: http://localhost:5173
echo.
echo Both servers are running in separate windows.
echo Close those windows to stop.
echo.
