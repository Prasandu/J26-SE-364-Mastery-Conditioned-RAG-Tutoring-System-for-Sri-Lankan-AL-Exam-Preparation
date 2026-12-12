@echo off
rem Start the services and the web app, each in its own window.
rem
rem   start-all.cmd          everything
rem   start-all.cmd min      only the assessment service and the web app
rem   start-all.cmd check    start nothing, only say what is ready
rem
rem Close a window to stop that service.
rem Settings for everything come from .env in this folder (copy .env.example).

setlocal
set "ROOT=%~dp0"
set "MODE=%~1"
if "%MODE%"=="" set "MODE=all"
if /i "%MODE%"=="all" goto run
if /i "%MODE%"=="min" goto run
if /i "%MODE%"=="check" goto run
echo Use: start-all.cmd [min ^| check]
exit /b 1

:run
if exist "%ROOT%.env" goto env_ok
echo [stop]  No .env file in %ROOT%
echo         Copy .env.example to .env there and fill it in. Every service reads that one file.
if /i not "%MODE%"=="check" exit /b 1

:env_ok
rem A .env left inside a service is not read any more.
for %%F in (frontend services\assessment services\planning services\tutor services\lab) do (
  if exist "%ROOT%%%F\.env" echo [note]  %%F\.env is no longer read - move its settings into the main .env, then delete it
)

call :python_service "Assessment 8001" "services\assessment" 8001
if /i "%MODE%"=="min" goto frontend
call :python_service "Planner 8083" "services\planning" 8083
call :python_service "Tutor 8002" "services\tutor" 8002
call :python_service "Lab API 8000" "services\lab\apps\api" 8000
call :node_service "Lab web 5174" "services\lab" 5174 "pnpm dev:web --base /lab-app/"

:frontend
call :node_service "Frontend 5180" "frontend" 5180 "npm run dev"

if /i "%MODE%"=="check" exit /b 0
echo.
echo The web app opens at http://localhost:5180 in a few seconds.
timeout /t 6 /nobreak >nul
start "" "http://localhost:5180"
exit /b 0


rem A Python service: %1 window title, %2 folder, %3 port.
:python_service
if not exist "%ROOT%%~2\.venv\Scripts\python.exe" goto no_venv
call :port_in_use %3
if not errorlevel 1 goto in_use
if /i "%MODE%"=="check" goto ready
start "%~1" /D "%ROOT%%~2" cmd /k ".venv\Scripts\python.exe -m uvicorn app.main:app --reload --port %3"
echo [start] %~1
exit /b 0


rem A Node program: %1 window title, %2 folder, %3 port, %4 command.
:node_service
if not exist "%ROOT%%~2\node_modules" goto no_modules
call :port_in_use %3
if not errorlevel 1 goto in_use
if /i "%MODE%"=="check" goto ready
start "%~1" /D "%ROOT%%~2" cmd /k "%~4"
echo [start] %~1
exit /b 0


:ready
echo [ready] %~1
exit /b 0

:no_venv
echo [skip]  %~1 - no .venv in %~2
exit /b 0

:no_modules
echo [skip]  %~1 - packages are not installed in %~2
exit /b 0

:in_use
echo [skip]  %~1 - port %3 is already in use, so it is probably running
exit /b 0


rem Errorlevel 0 when something already listens on port %1.
:port_in_use
netstat -ano | findstr /R /C:":%1 .*LISTENING" >nul
exit /b %errorlevel%
