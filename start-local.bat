@echo off
setlocal
chcp 65001 >nul
title DEATHLOG - Servidor Local (PC + Mobile)

cd /d "%~dp0"
set "PORT=3000"

where node >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Node.js no esta instalado o no se encuentra en el PATH.
    pause
    exit /b 1
)

where npm >nul 2>&1
if errorlevel 1 (
    echo [ERROR] npm no esta instalado o no se encuentra en el PATH.
    pause
    exit /b 1
)

if not exist "node_modules" (
    echo Instalando dependencias ^(npm install^)...
    call npm install
    if errorlevel 1 (
        echo [ERROR] Fallo la instalacion de dependencias.
        pause
        exit /b 1
    )
)

set "LOCAL_IP="
for /f "usebackq delims=" %%i in (`powershell -NoProfile -Command "$r = Get-NetRoute -DestinationPrefix '0.0.0.0/0' -ErrorAction SilentlyContinue | Sort-Object RouteMetric, InterfaceMetric | Select-Object -First 1; if ($r) { (Get-NetIPAddress -InterfaceIndex $r.InterfaceIndex -AddressFamily IPv4 -ErrorAction SilentlyContinue | Select-Object -First 1).IPAddress }"`) do set "LOCAL_IP=%%i"

echo ==================================================
echo   DEATHLOG - Servidor local activo
echo ==================================================
echo   PC:     http://localhost:%PORT%
if defined LOCAL_IP (
    echo   Mobile: http://%LOCAL_IP%:%PORT%
) else (
    echo   Mobile: No se detecto IP automaticamente ^(ejecuta ipconfig^)
)
echo.
echo   Nota: Si el Firewall de Windows solicita permiso,
echo         permite el acceso en redes privadas.
echo ==================================================
echo.

call npx next dev -H 0.0.0.0 -p %PORT%

pause
endlocal
