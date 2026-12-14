@echo off
setlocal
title Terminal Puerto Montt - Inicio
cd /d "%~dp0"

rem --- Requisitos ---
where node >nul 2>&1
if errorlevel 1 goto sin_node

if not exist ".env" (
  copy ".env.example" ".env" >nul
  echo Se creo .env a partir de .env.example
)

rem --- SESSION_SECRET: si falta, se genera uno aleatorio (firma las sesiones) ---
findstr /r /c:"^SESSION_SECRET=.." ".env" >nul
if not errorlevel 1 goto ver_auth
echo Generando SESSION_SECRET en .env...
powershell -NoProfile -Command "$s=[guid]::NewGuid().ToString('N')+[guid]::NewGuid().ToString('N'); $t=[IO.File]::ReadAllText('.env'); if($t -match '(?m)^SESSION_SECRET='){ $t=$t -replace '(?m)^SESSION_SECRET=.*$', ('SESSION_SECRET='+$s) } else { $t=$t+[Environment]::NewLine+'SESSION_SECRET='+$s+[Environment]::NewLine }; [IO.File]::WriteAllText('.env',$t)"
:ver_auth

rem --- En modo dev el backend no arranca sin usuario y clave de desarrollo ---
findstr /r /c:"^AUTH_MODE=oracle" ".env" >nul
if not errorlevel 1 goto dependencias
findstr /r /c:"^DEV_USER=." ".env" >nul
if errorlevel 1 goto sin_clave
findstr /r /c:"^DEV_PASSWORD=." ".env" >nul
if errorlevel 1 goto sin_clave

:dependencias
rem --- Dependencias (solo la primera vez) ---
for %%D in (backend frontend) do (
  if not exist "%%D\node_modules" (
    echo Instalando dependencias de %%D...
    pushd %%D
    call npm install
    if errorlevel 1 goto error_npm
    popd
  )
)

rem --- MongoDB: si no hay uno en el puerto 27017, se levanta con Docker ---
findstr /b /c:"MONGO_URI=mongodb://localhost" /c:"MONGO_URI=mongodb://127.0.0.1" ".env" >nul
if errorlevel 1 goto servidores
call :puerto 27017
if not errorlevel 1 goto servidores

docker info >nul 2>&1
if errorlevel 1 goto sin_mongo
echo Encendiendo MongoDB en Docker...
docker start terminal-mongo >nul 2>&1
if not errorlevel 1 goto servidores
docker run -d --name terminal-mongo -p 127.0.0.1:27017:27017 -v terminal-mongo-datos:/data/db mongo:8
if errorlevel 1 goto sin_mongo
goto servidores

:sin_mongo
echo.
echo AVISO: no se pudo encender MongoDB. Abre Docker Desktop y vuelve a ejecutar.
echo El resto de la app funciona, pero las incidencias no.
echo.

rem --- Backend y frontend, cada uno en su ventana ---
:servidores
rem Oracle: se enciende el contenedor existente si no responde
call :puerto 1521
if not errorlevel 1 goto apps
docker start oracle-docker >nul 2>&1
if errorlevel 1 echo AVISO: no se pudo encender oracle-docker. Recorridos y reportes no cargaran.
:apps
call :puerto 3000
if errorlevel 1 start "Backend - puerto 3000" /d "%~dp0backend" cmd /k npm run dev

call :puerto 5173
if errorlevel 1 start "Frontend - puerto 5173" /d "%~dp0frontend" cmd /k npm run dev

echo Esperando a que arranque la app...
for /l %%I in (1,1,30) do (
  call :puerto 5173
  if not errorlevel 1 goto abrir
  ping -n 2 127.0.0.1 >nul
)
echo La app no respondio. Revisa las ventanas de Backend y Frontend.
pause
exit /b 1

:abrir
start "" http://localhost:5173
echo.
echo App abierta en http://localhost:5173
echo Usuario: el creado con "npm run usuario -- crear NOMBRE" (AUTH_MODE=oracle)
echo          o DEV_USER y DEV_PASSWORD del .env (AUTH_MODE=dev)
echo Para apagar: cierra las ventanas de Backend y Frontend.
echo.
pause
exit /b 0

:sin_node
echo Falta Node.js 22.12 o superior: https://nodejs.org
pause
exit /b 1

:sin_clave
echo Falta DEV_USER o DEV_PASSWORD en el archivo .env
echo Completalo en el Bloc de notas, guarda y vuelve a ejecutar iniciar.bat
start "" notepad ".env"
pause
exit /b 1

:error_npm
popd
echo Fallo npm install. Revisa el mensaje de arriba.
pause
exit /b 1

rem --- Devuelve 0 si algo responde en el puerto indicado ---
:puerto
powershell -NoProfile -Command "try { (New-Object Net.Sockets.TcpClient('localhost', %1)).Close() } catch { exit 1 }"
exit /b
