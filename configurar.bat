@echo off
setlocal
title Terminal Puerto Montt - Configuracion inicial
cd /d "%~dp0"

rem ==========================================================
rem  configurar.bat
rem  Para un PC nuevo. Deja listo, en orden:
rem    1. Docker Desktop (lo instala si falta)
rem    2. Oracle en el contenedor oracle-docker, con usuario RAFA,
rem       y los scripts de database\oracle en orden (00 a 06)
rem    3. MongoDB en el contenedor terminal-mongo
rem    4. .env con SESSION_SECRET generado y AUTH_MODE=oracle
rem    5. Dependencias de backend y frontend, y el usuario gestor
rem  Se puede ejecutar varias veces: lo que ya existe se reutiliza.
rem ==========================================================

echo.
echo ==== 1/5  Requisitos ====
where node >nul 2>&1
if errorlevel 1 goto sin_node
echo Node encontrado.

echo.
echo ==== 2/5  Docker y Oracle ====
echo Se pedira la clave del usuario de Oracle RAFA (8 a 30 caracteres: letras, numeros o _).
echo Si la base ya tiene ese usuario, escribe su clave actual.
call :pedir_clave RAFA_PW "Clave del usuario RAFA" confirmar
if not defined RAFA_PW goto cancelado

set "CONFIGURAR_ANIDADO=1"
call "%~dp0setup_oracle.bat"
set "CONFIGURAR_ANIDADO="
if errorlevel 1 goto error_oracle
docker ps --filter "name=^oracle-docker$" --filter "status=running" -q | findstr . >nul
if errorlevel 1 goto error_oracle_arranque

echo.
echo ==== 3/5  MongoDB ====
docker start terminal-mongo >nul 2>&1
if not errorlevel 1 goto mongo_ok
docker run -d --name terminal-mongo -p 127.0.0.1:27017:27017 -v terminal-mongo-datos:/data/db mongo:8
if errorlevel 1 goto error_mongo
:mongo_ok
echo MongoDB listo en 127.0.0.1:27017.

echo.
echo ==== 4/5  Archivo .env ====
if exist ".env" (
  echo Ya existe .env: se conserva tal cual.
  goto dependencias
)
copy ".env.example" ".env" >nul
set "PS_RAFA_PW=%RAFA_PW%"
powershell -NoProfile -Command "$s=[guid]::NewGuid().ToString('N')+[guid]::NewGuid().ToString('N'); $v=[ordered]@{ AUTH_MODE='oracle'; ORACLE_USER='RAFA'; ORACLE_PASSWORD=$env:PS_RAFA_PW; SESSION_SECRET=$s }; $t=[IO.File]::ReadAllText('.env'); foreach($k in $v.Keys){ $l=$k+'='+$v[$k]; if($t -match ('(?m)^'+$k+'=')){ $t=[regex]::Replace($t, ('(?m)^'+$k+'=.*$'), $l) } else { $t=$t+[Environment]::NewLine+$l } }; [IO.File]::WriteAllText('.env',$t)"
set "PS_RAFA_PW="
set "RAFA_PW="
echo .env creado: SESSION_SECRET generado, AUTH_MODE=oracle, ORACLE_USER=RAFA.

:dependencias
echo.
echo ==== 5/5  Dependencias y usuario gestor ====
call :instalar backend
if errorlevel 1 goto error_npm
call :instalar frontend
if errorlevel 1 goto error_npm

echo.
echo Ahora crea el usuario gestor. Escribe la clave dos veces (minimo 10 caracteres).
pushd backend
call npm run usuario -- crear gestor
set "USUARIO_ERR=%ERRORLEVEL%"
popd
if not "%USUARIO_ERR%"=="0" goto error_usuario

echo.
echo ==========================================================
echo  Configuracion lista.
echo  Ejecuta iniciar.bat para abrir la app.
echo  Usuario: gestor (con la clave que acabas de crear)
echo ==========================================================
pause
exit /b 0

rem ================= Errores =================
:sin_node
echo Falta Node.js 22.12 o superior: https://nodejs.org
pause
exit /b 1

:cancelado
echo Cancelado. No se hizo ningun cambio en este paso.
pause
exit /b 1

:error_oracle
echo.
echo No se pudo preparar Oracle. Revisa el mensaje de arriba y vuelve a ejecutar configurar.bat.
pause
exit /b 1

:error_oracle_arranque
echo.
echo Oracle no esta encendido. Si acabas de instalar Docker Desktop, reinicia el PC,
echo abre Docker Desktop y vuelve a ejecutar configurar.bat.
pause
exit /b 1

:error_mongo
echo No se pudo crear el contenedor terminal-mongo. Revisa que Docker Desktop este abierto.
pause
exit /b 1

:error_npm
echo Fallo npm install. Revisa el mensaje de arriba.
pause
exit /b 1

:error_usuario
echo.
echo No se creo el usuario gestor. Revisa el mensaje de arriba y vuelve a ejecutar configurar.bat.
echo Si la clave era muy corta o no coincidia, basta con repetir este paso: npm run usuario -- crear gestor
pause
exit /b 1

rem ================= Subrutinas =================

rem Instala dependencias de la carpeta %1 solo si faltan. Devuelve 0 si todo bien.
:instalar
if exist "%~1\node_modules" exit /b 0
echo Instalando dependencias de %~1...
pushd "%~1"
call npm install
set "NPM_ERR=%ERRORLEVEL%"
popd
exit /b %NPM_ERR%

rem Pide una clave sin mostrarla. %1 variable, %2 mensaje, %3 "confirmar" para pedirla dos veces
:pedir_clave
set "%~1="
set "PS_MSG=%~2"
set "PS_CONF=%~3"
for /f "usebackq delims=" %%A in (`powershell -NoProfile -Command "$ok='\A[A-Za-z][A-Za-z0-9_]{7,29}\z'; while($true){ $p=[Net.NetworkCredential]::new('',(Read-Host $env:PS_MSG -AsSecureString)).Password; if($p -notmatch $ok){ [Console]::Error.WriteLine('  Debe tener 8 a 30 caracteres (letras, numeros o _) y empezar con letra.'); continue }; if($env:PS_CONF -eq 'confirmar'){ $q=[Net.NetworkCredential]::new('',(Read-Host 'Repite la clave' -AsSecureString)).Password; if($p -ne $q){ [Console]::Error.WriteLine('  No coinciden, intenta de nuevo.'); continue } }; break }; $p"`) do set "%~1=%%A"
set "PS_MSG="
set "PS_CONF="
exit /b 0
