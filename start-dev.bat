@echo off
echo Starting Sensei Services...

echo.
echo Starting Backend...
start cmd /k "cd Backend && npm run dev"

echo.
echo Starting Frontend...
start cmd /k "cd Frontend && npm run dev"

echo.
echo Starting AI Service...
rem Reading questions aloud needs Python 3.10+, so venv311 is used when it exists.
set AI_VENV=venv
if exist AI-Service\venv311 set AI_VENV=venv311
start cmd /k "cd AI-Service && %AI_VENV%\Scripts\activate && uvicorn app.main:app --reload"

echo.
echo All services started!
pause