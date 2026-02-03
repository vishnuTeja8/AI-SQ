@echo off
start cmd /k "cd backend && uvicorn main:app --reload"
start cmd /k "cd frontend && npm.cmd run dev"
echo Backend and Frontend started!
