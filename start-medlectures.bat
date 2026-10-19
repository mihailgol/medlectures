@echo off
chcp 65001 >nul
title MedLectures
cd /d "%~dp0"

echo ==============================================================
echo       MedLectures — Образовательный портал
echo ==============================================================
echo.
echo [1/2] Проверка состояния сервера...

:: Проверяем, слушает ли порт 3000
netstat -ano | findstr /R /C:":3000 .*LISTENING" >nul 2>&1
if %ERRORLEVEL% EQU 0 (
    echo [OK] Сервер уже работает!
    echo [2/2] Открываем портал в браузере: http://localhost:3000
    start "" "http://localhost:3000"
    timeout /t 3 >nul
    exit /b 0
)

echo [OK] Сервер не запущен. Инициализация...
echo [2/2] Запуск сервера и открытие браузера: http://localhost:3000
echo.
echo --------------------------------------------------------------
echo   Сайт открывается в вашем браузере.
echo   Для завершения работы сервера просто закройте это окно.
echo --------------------------------------------------------------
echo.

:: Запускаем открытие браузера через 2 секунды, пока поднимается Vite
start "" powershell -NoProfile -WindowStyle Hidden -Command "Start-Sleep -Milliseconds 1800; Start-Process 'http://localhost:3000'"

:: Запуск dev-сервера Vite
npm run dev
