@echo off
chcp 65001 >nul
setlocal EnableExtensions
cd /d "%~dp0"

:menu
cls
echo ==========================================
echo   BlogSpace Updater
echo ==========================================
echo   1. Compile and open a blog
echo   2. Delete a blog
echo   3. Change a blog title
echo   4. Rebuild all and run tests
echo   5. Exit
echo ==========================================
set "CHOICE="
set /p "CHOICE=Select [1-5]: "
if not defined CHOICE goto end
if "%CHOICE%"=="1" goto compile
if "%CHOICE%"=="2" goto delete
if "%CHOICE%"=="3" goto title
if "%CHOICE%"=="4" goto rebuild
if "%CHOICE%"=="5" goto end
echo Invalid choice.
pause
goto menu

:compile
call :ask_id
if errorlevel 1 goto menu
if not exist "docs\samples\%ID%.v2.md" (
    echo [error] docs\samples\%ID%.v2.md not found.
    pause
    goto menu
)
echo.
echo [1/3] Building...
node tools\v2\build.js
if errorlevel 1 goto fail
echo [2/3] Checking generated files...
node tools\v2\build.js --check
if errorlevel 1 goto fail
echo [3/3] Running tests...
node tools\v2\test.js
if errorlevel 1 goto fail
echo.
echo Opening BlogSpace.html ...
start "" "BlogSpace.html"
echo Preview: docs\samples\v2-preview.html
pause
goto menu

:delete
call :ask_id
if errorlevel 1 goto menu
echo.
echo This will delete blog "%ID%" from the site.
echo If it has a legacy entry, that entry will also be removed.
set "CONFIRM="
set /p "CONFIRM=Type DELETE to continue: "
if not defined CONFIRM goto menu
if /i not "%CONFIRM%"=="DELETE" goto menu
echo.
node tools\v2\admin.js delete "%ID%"
set "DEL_RC=%ERRORLEVEL%"
if "%DEL_RC%"=="1" (
    echo [error] Delete failed.
    pause
    goto menu
)
echo Rebuilding...
node tools\v2\build.js
if errorlevel 1 goto fail
if "%DEL_RC%"=="2" (
    echo.
    echo [warning] tools\v2\test.js still references this blog.
    echo Remove its test block manually, then run:
    echo     node tools\v2\test.js
    echo Tests were skipped for this deletion.
) else (
    echo Running tests...
    node tools\v2\test.js
    if errorlevel 1 goto fail
)
pause
goto menu

:title
call :ask_id
if errorlevel 1 goto menu
echo.
node tools\v2\admin.js title "%ID%"
if errorlevel 1 (
    echo [error] Title update failed.
    pause
    goto menu
)
echo Rebuilding...
node tools\v2\build.js
if errorlevel 1 goto fail
node tools\v2\build.js --check
if errorlevel 1 goto fail
node tools\v2\test.js
if errorlevel 1 goto fail
pause
goto menu

:rebuild
echo.
echo Rebuilding and running tests...
node tools\v2\build.js
if errorlevel 1 goto fail
node tools\v2\build.js --check
if errorlevel 1 goto fail
node tools\v2\test.js
if errorlevel 1 goto fail
pause
goto menu

:ask_id
set "ID="
set /p "ID=Blog id (empty to cancel): "
if not defined ID exit /b 1
echo %ID%| findstr /r /c:"^[A-Za-z0-9_-][A-Za-z0-9_-]*$" >nul
if errorlevel 1 (
    echo [error] Invalid id. Use letters, digits, underscore or hyphen.
    pause
    exit /b 1
)
exit /b 0

:fail
echo.
echo [error] Operation failed. See the output above.
pause
goto menu

:end
endlocal
exit /b 0
