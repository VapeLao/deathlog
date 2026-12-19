@echo off
setlocal EnableExtensions
chcp 65001 >nul
title DEATHLOG - Subir codigo fuente a GitHub

cd /d "%~dp0"

set "REPO_URL=https://github.com/VapeLao/deathlog.git"
if not "%~1"=="" set "REPO_URL=%~1"
set "REPO_WEB=https://github.com/VapeLao/deathlog"
set "BRANCH=main"
set "COMMIT_NAME=VapeLao"
set "COMMIT_EMAIL=threalroier@gmail.com"
set "COMMIT_MSG=Subir codigo fuente DEATHLOG"

echo ==================================================
echo   DEATHLOG - Subir codigo fuente a GitHub
echo ==================================================
echo   Repositorio: %REPO_URL%
echo   Rama:        %BRANCH%
echo.

if not exist "package.json" (
    echo [ERROR] No se encontro package.json en esta carpeta.
    echo         Guarda este .bat en la carpeta raiz del proyecto.
    goto :fail
)

call :find_git
if not defined GIT_EXE (
    echo [ERROR] Git no esta instalado o no se encuentra en el PATH.
    echo         Instalalo desde https://git-scm.com/download/win
    echo         y vuelve a ejecutar este archivo.
    goto :fail
)

echo [OK] Git detectado:
"%GIT_EXE%" --version
echo.

echo [1/6] Preparando repositorio local...
if not exist ".git" (
    git init -b %BRANCH% >nul 2>&1
    if errorlevel 1 (
        git init >nul
        git symbolic-ref HEAD refs/heads/%BRANCH%
    )
    echo       Repositorio git local creado.
) else (
    echo       Repositorio git local ya existente.
)
echo.

echo [2/6] Verificando .gitignore...
if not exist ".gitignore" (
    echo [ERROR] Falta el archivo .gitignore. Se cancela para no subir node_modules, datos locales o secretos.
    goto :fail
)

for %%F in (node_modules/ .next/ data/ storage/ .env.local .env) do (
    git check-ignore -q "%%F"
    if errorlevel 1 (
        echo [ERROR] "%%F" no esta siendo ignorado por .gitignore.
        echo         Corrige .gitignore antes de subir para no filtrar archivos privados.
        goto :fail
    )
)
echo       OK: node_modules, .next, data, storage y .env.local quedan fuera del repositorio.
echo.

echo [3/6] Configurando remoto origin...
git remote get-url origin >nul 2>&1
if errorlevel 1 (
    git remote add origin "%REPO_URL%"
) else (
    git remote set-url origin "%REPO_URL%"
)
echo       origin = %REPO_URL%
echo.

echo [4/6] Revisando historial del remoto...
git config user.name >nul 2>&1
if errorlevel 1 git config user.name "%COMMIT_NAME%"
git config user.email >nul 2>&1
if errorlevel 1 git config user.email "%COMMIT_EMAIL%"

git fetch origin %BRANCH% >nul 2>&1
if errorlevel 1 (
    echo       [AVISO] No se pudo consultar el remoto. Se intentara continuar.
)

git rev-parse --verify HEAD >nul 2>&1
if errorlevel 1 (
    git rev-parse --verify refs/remotes/origin/%BRANCH% >nul 2>&1
    if not errorlevel 1 (
        git reset --soft refs/remotes/origin/%BRANCH% >nul 2>&1
        if errorlevel 1 git update-ref refs/heads/%BRANCH% refs/remotes/origin/%BRANCH%
        echo       Base local enlazada con el historial de origin/%BRANCH%.
    )
)
echo.

echo [5/6] Agregando archivos fuente y creando commit...
git add -A
if errorlevel 1 (
    echo [ERROR] Fallo git add.
    goto :fail
)

for /f "delims=" %%E in ('git ls-files --cached -- ":(glob,icase)**/.env*"') do (
    if /i not "%%E"==".env.example" if /i not "%%E"=="discord-bot/.env.example" (
        echo [ERROR] Archivo privado detectado en el commit: %%E
        echo         Subida cancelada. Revisa .gitignore.
        goto :fail
    )
)

git diff --cached --quiet
if errorlevel 1 (
    git commit -m "%COMMIT_MSG%"
    if errorlevel 1 (
        echo [ERROR] Fallo git commit.
        goto :fail
    )
) else (
    echo       Sin cambios nuevos que commitear.
)
echo.

echo [6/6] Sincronizando y subiendo a GitHub...
git rev-parse --verify HEAD >nul 2>&1
if errorlevel 1 (
    echo [ERROR] No hay ningun commit para subir.
    goto :fail
)

git fetch origin %BRANCH% >nul 2>&1
git rev-parse --verify refs/remotes/origin/%BRANCH% >nul 2>&1
if not errorlevel 1 (
    git merge-base --is-ancestor refs/remotes/origin/%BRANCH% HEAD >nul 2>&1
    if errorlevel 1 (
        echo       Hay cambios nuevos en el remoto. Integrando con rebase...
        git rebase refs/remotes/origin/%BRANCH%
        if errorlevel 1 (
            echo [ERROR] No se pudieron integrar los cambios del remoto automaticamente.
            echo         Ejecuta manualmente: git rebase --abort
            goto :fail
        )
    )
)

echo.
echo   Nota: si es la primera vez, Git abrira una ventana para iniciar sesion con GitHub.
echo.
git push -u origin %BRANCH%
if errorlevel 1 (
    echo.
    echo [ERROR] Fallo el push. Revisa:
    echo         - Inicio de sesion en GitHub cancelado o sin permisos sobre el repositorio.
    echo         - Conexion a internet.
    echo         - Si el remoto tiene commits nuevos, vuelve a ejecutar este .bat.
    goto :fail
)

echo.
echo ==================================================
echo   LISTO: codigo fuente subido a GitHub
echo ==================================================
echo   Repo:   %REPO_WEB%
echo   Rama:   %BRANCH%
echo   Ultimo commit:
git log -1 --oneline
echo.
echo   Archivos omitidos: node_modules, .next, data, storage, .env.local
echo.
echo   Para desplegar:
echo   - Vercel: https://vercel.com/new  e importa el repo VapeLao/deathlog
echo   - Render: https://dashboard.render.com  New + Blueprint  y elige el repo
echo   En ambos casos configura las variables de entorno de .env.example
echo   como minimo: DATABASE_URL, DATABASE_CA_CERT, DEATHLOG_API_URL, SESSION_SECRET, ANALYTICS_SALT y FOUNDER_USERNAMES.
echo.
pause
exit /b 0

:fail
echo.
echo ==================================================
echo   La subida NO se completo. Revisa los errores de arriba.
echo ==================================================
pause
exit /b 1

:find_git
set "GIT_EXE="
for /f "delims=" %%G in ('where git 2^>nul') do (
    if not defined GIT_EXE set "GIT_EXE=%%G"
)
if not defined GIT_EXE if exist "%ProgramFiles%\Git\cmd\git.exe" set "GIT_EXE=%ProgramFiles%\Git\cmd\git.exe"
if not defined GIT_EXE if exist "%ProgramFiles(x86)%\Git\cmd\git.exe" set "GIT_EXE=%ProgramFiles(x86)%\Git\cmd\git.exe"
if not defined GIT_EXE if exist "%LOCALAPPDATA%\Programs\Git\cmd\git.exe" set "GIT_EXE=%LOCALAPPDATA%\Programs\Git\cmd\git.exe"
if not defined GIT_EXE exit /b 1
for %%D in ("%GIT_EXE%") do set "PATH=%%~dpD;%PATH%"
exit /b 0
