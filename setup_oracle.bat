@echo off
setlocal
title Taller BD - Instalar Docker y Oracle
cd /d "%~dp0"

rem ==========================================================
rem  setup_oracle.bat
rem  Deja listo Docker Desktop + Oracle Free (gvenzl/oracle-free)
rem  en el contenedor "oracle-docker" y el usuario RAFA.
rem  - Las claves se piden al ejecutar: nunca se guardan en archivos.
rem  - No borra contenedores ni volumenes existentes.
rem  - Se puede ejecutar varias veces (lo que ya existe se reutiliza).
rem ==========================================================

set "CONTENEDOR=oracle-docker"
set "IMAGEN=gvenzl/oracle-free"
set "VOLUMEN=oracle-data"
set "USUARIO=RAFA"
set "PDB=FREEPDB1"
set "TMPSQL=%TEMP%\setup_oracle_%RANDOM%.sql"

echo.
echo ==== 1/6  Docker Desktop ====
call :buscar_docker
if not errorlevel 1 goto motor

echo Docker no esta instalado en este PC.
where winget >nul 2>&1
if errorlevel 1 goto sin_winget
choice /c SN /m "Instalar Docker Desktop ahora con winget"
if errorlevel 2 goto cancelado
echo Instalando Docker Desktop (puede pedir permisos de administrador)...
winget install -e --id Docker.DockerDesktop --accept-package-agreements --accept-source-agreements
call :buscar_docker
if errorlevel 1 goto error_instalacion

rem WSL 2 es necesario para Docker Desktop
wsl --status >nul 2>&1
if not errorlevel 1 goto recien_instalado
echo.
echo Docker Desktop necesita WSL 2 y no esta activo.
net session >nul 2>&1
if errorlevel 1 goto wsl_sin_admin
echo Activando WSL 2...
wsl --install --no-distribution
goto recien_instalado

:wsl_sin_admin
echo Vuelve a ejecutar este archivo con clic derecho ^> Ejecutar como administrador
echo para activar WSL 2, o ejecuta en una terminal de administrador:  wsl --install
pause
exit /b 1

:recien_instalado
echo.
echo Docker Desktop quedo instalado. Para terminar:
echo   1. Reinicia el PC.
echo   2. Abre Docker Desktop una vez y acepta los terminos.
echo   3. Vuelve a ejecutar setup_oracle.bat (seguira desde aqui).
pause
exit /b 0

:motor
docker --version
echo.
echo ==== 2/6  Esperando el motor de Docker ====
docker info >nul 2>&1
if not errorlevel 1 goto motor_ok
if exist "%ProgramFiles%\Docker\Docker\Docker Desktop.exe" (
  echo Abriendo Docker Desktop...
  start "" "%ProgramFiles%\Docker\Docker\Docker Desktop.exe"
)
set /a INTENTOS=0
:esperar_motor
docker info >nul 2>&1
if not errorlevel 1 goto motor_ok
set /a INTENTOS+=1
if %INTENTOS% geq 60 goto sin_motor
<nul set /p "=."
ping -n 4 127.0.0.1 >nul
goto esperar_motor

:motor_ok
echo Motor de Docker listo.

echo.
echo ==== 3/6  Contenedor %CONTENEDOR% ====
docker container inspect %CONTENEDOR% >nul 2>&1
if not errorlevel 1 goto contenedor_existe

echo El contenedor no existe: se creara con la imagen %IMAGEN%.
echo La primera vez descarga unos 1.5 GB, puede tardar varios minutos.
docker volume inspect %VOLUMEN% >nul 2>&1
if not errorlevel 1 echo AVISO: el volumen %VOLUMEN% ya existe: se reutilizan sus datos y su clave anterior.
call :pedir_clave ORACLE_PASSWORD "Clave nueva para SYS y SYSTEM de Oracle" confirmar
if not defined ORACLE_PASSWORD goto cancelado
rem -e ORACLE_PASSWORD sin valor: Docker toma la clave de la variable de esta ventana
docker run -d --name %CONTENEDOR% -p 127.0.0.1:1521:1521 -e ORACLE_PASSWORD -v %VOLUMEN%:/opt/oracle/oradata %IMAGEN%
set "ERR=%ERRORLEVEL%"
set "ORACLE_PASSWORD="
if not "%ERR%"=="0" goto error_run
goto esperar_bd

:contenedor_existe
for /f "usebackq delims=" %%I in (`docker inspect -f "{{.Config.Image}}" %CONTENEDOR%`) do echo Ya existe ^(imagen %%I^): se reutiliza.
for /f "usebackq delims=" %%R in (`docker inspect -f "{{.State.Running}}" %CONTENEDOR%`) do set "CORRIENDO=%%R"
if /i "%CORRIENDO%"=="true" goto esperar_bd
echo Encendiendo %CONTENEDOR%...
docker start %CONTENEDOR% >nul
if errorlevel 1 goto error_start

:esperar_bd
echo.
echo ==== 4/6  Esperando "DATABASE IS READY TO USE!" ====
for /f "usebackq delims=" %%S in (`docker inspect -f "{{.State.StartedAt}}" %CONTENEDOR%`) do set "INICIO=%%S"
set /a INTENTOS=0
:loop_bd
docker logs --since %INICIO% %CONTENEDOR% 2>&1 | findstr /c:"DATABASE IS READY TO USE!" >nul
if not errorlevel 1 goto bd_lista
for /f "usebackq delims=" %%R in (`docker inspect -f "{{.State.Running}}" %CONTENEDOR%`) do set "CORRIENDO=%%R"
if /i not "%CORRIENDO%"=="true" goto bd_caida
set /a INTENTOS+=1
if %INTENTOS% geq 300 goto bd_timeout
<nul set /p "=."
ping -n 4 127.0.0.1 >nul
goto loop_bd

:bd_lista
echo.
echo Base de datos lista.

rem --- Nombre del PDB (FREEPDB1 en Oracle Free, XEPDB1 en Oracle XE) ---
call :sql_pdb > "%TMPSQL%"
set "PDB_DETECTADO="
for /f "usebackq tokens=1" %%P in (`docker exec -i %CONTENEDOR% sqlplus -s / as sysdba ^< "%TMPSQL%"`) do if not defined PDB_DETECTADO set "PDB_DETECTADO=%%P"
del "%TMPSQL%" >nul 2>&1
if defined PDB_DETECTADO echo %PDB_DETECTADO%| findstr /r /x "[A-Z][A-Z0-9_]*" >nul && set "PDB=%PDB_DETECTADO%"
echo PDB: %PDB%

echo.
echo ==== 5/6  Usuario %USUARIO% en %PDB% ====
call :sql_existe_usuario > "%TMPSQL%"
set "EXISTE="
for /f "usebackq tokens=1" %%N in (`docker exec -i %CONTENEDOR% sqlplus -s / as sysdba ^< "%TMPSQL%"`) do if not defined EXISTE set "EXISTE=%%N"
del "%TMPSQL%" >nul 2>&1
if "%EXISTE%"=="0" goto crear_usuario
if "%EXISTE%"=="1" goto usuario_existe
echo No se pudo consultar la base como SYSDBA (respuesta: %EXISTE%).
goto error_sql

:crear_usuario
if not defined RAFA_PW call :pedir_clave RAFA_PW "Clave nueva para el usuario %USUARIO%" confirmar
if not defined RAFA_PW goto cancelado
call :crear_usuario_bd
goto permisos

:usuario_existe
echo El usuario %USUARIO% ya existe: no se cambia su clave.

:permisos
call :dar_permisos
echo Permisos: CONNECT, RESOURCE, UNLIMITED TABLESPACE, CREATE VIEW.

echo.
echo ==== 6/6  Scripts PL/SQL (opcional) ====
set "CARPETA_SQL="
for %%D in ("plsql" "database\plsql" "database\oracle") do if not defined CARPETA_SQL if exist "%%~D\*.sql" set "CARPETA_SQL=%%~D"
if not defined CARPETA_SQL (
  echo No hay scripts .sql en plsql\ ni en database\oracle\. Se omite.
  goto fin
)
echo Scripts en %CARPETA_SQL% ^(en orden alfabetico, se omiten los respaldo_*^):
for /f "delims=" %%F in ('dir /b /on "%CARPETA_SQL%\*.sql" ^| findstr /v /i /b "respaldo"') do echo   - %%F
rem Desde configurar.bat los scripts se ejecutan sin preguntar
if defined CONFIGURAR_ANIDADO goto ejecutar_scripts
choice /c SN /m "Ejecutarlos ahora como %USUARIO%"
if errorlevel 2 goto fin
:ejecutar_scripts

if not defined RAFA_PW call :pedir_clave RAFA_PW "Clave del usuario %USUARIO%"
if not defined RAFA_PW goto fin
call :probar_conexion
if errorlevel 1 goto error_conexion

rem --- Si las tablas ya existen, no se vuelven a cargar los datos de ejemplo ---
set "OMITIR=respaldo"
call :sql_hay_tablas > "%TMPSQL%"
call :correr_script "%TMPSQL%" > "%TMPSQL%.txt"
findstr /c:"HAY_TABLAS" "%TMPSQL%.txt" >nul
if not errorlevel 1 set "OMITIR=respaldo 00_"
del "%TMPSQL%" "%TMPSQL%.txt" >nul 2>&1
if not "%OMITIR%"=="respaldo" echo Las tablas ya existen: se conservan los datos y se omite el script 00.

for /f "delims=" %%F in ('dir /b /on "%CARPETA_SQL%\*.sql" ^| findstr /v /i /b "%OMITIR%"') do (
  echo.
  echo ---- %%F ----
  call :correr_script "%CARPETA_SQL%\%%F"
)

rem --- Comprobacion final: los tres paquetes deben quedar compilados ---
call :sql_verificar > "%TMPSQL%"
call :correr_script "%TMPSQL%" > "%TMPSQL%.txt"
findstr /c:"ESQUEMA_OK" "%TMPSQL%.txt" >nul
set "ERR=%ERRORLEVEL%"
del "%TMPSQL%" "%TMPSQL%.txt" >nul 2>&1
if not "%ERR%"=="0" goto error_esquema
echo.
echo Esquema comprobado: paquetes compilados.

:fin
set "RAFA_PW="
echo.
echo ==========================================================
echo  Oracle listo en el contenedor %CONTENEDOR%
echo    Host: localhost   Puerto: 1521   Servicio: %PDB%
echo    Usuario: %USUARIO%
echo  En SQL Developer usa "Nombre del servicio" = %PDB%.
echo  En el .env del backend: ORACLE_CONNECT_STRING=localhost:1521/%PDB%
echo ==========================================================
if not defined CONFIGURAR_ANIDADO pause
exit /b 0

rem ================= Errores =================
:sin_winget
echo No se encontro winget. Instala "Instalador de aplicaciones" desde Microsoft Store
echo o descarga Docker Desktop de https://www.docker.com/products/docker-desktop/
echo y vuelve a ejecutar este archivo.
pause
exit /b 1

:error_instalacion
echo No se pudo instalar Docker Desktop con winget. Revisa el mensaje de arriba
echo o instalalo a mano desde https://www.docker.com/products/docker-desktop/
pause
exit /b 1

:sin_motor
echo.
echo Docker no respondio en 3 minutos. Abre Docker Desktop, espera a que diga
echo "Engine running" y vuelve a ejecutar este archivo.
echo Si pide WSL 2: abre una terminal como administrador y ejecuta  wsl --install
pause
exit /b 1

:error_run
echo No se pudo crear el contenedor. Si el puerto 1521 esta ocupado, cierra la
echo otra base de datos que lo use y vuelve a ejecutar.
pause
exit /b 1

:error_start
echo No se pudo encender %CONTENEDOR%. Revisa:  docker logs %CONTENEDOR%
pause
exit /b 1

:bd_caida
echo.
echo El contenedor se detuvo mientras iniciaba. Ultimas lineas del log:
docker logs --tail 20 %CONTENEDOR%
pause
exit /b 1

:bd_timeout
echo.
echo Oracle no termino de iniciar en 20 minutos. Revisa:  docker logs %CONTENEDOR%
pause
exit /b 1

:error_conexion
echo No se pudo conectar como %USUARIO%. Revisa la clave y vuelve a ejecutar.
pause
exit /b 1

:error_esquema
echo.
echo El esquema no quedo completo: falta un paquete o tiene errores. Revisa los mensajes de arriba.
pause
exit /b 1

:error_sql
pause
exit /b 1

:cancelado
echo Cancelado. No se hizo ningun cambio en este paso.
pause
exit /b 1

rem ================= Subrutinas =================

rem Devuelve 0 si docker.exe esta disponible (lo agrega al PATH si hace falta)
:buscar_docker
where docker >nul 2>&1
if not errorlevel 1 exit /b 0
if not exist "%ProgramFiles%\Docker\Docker\resources\bin\docker.exe" exit /b 1
rem (sin parentesis: el PATH puede contener "Program Files (x86)")
set "PATH=%PATH%;%ProgramFiles%\Docker\Docker\resources\bin"
exit /b 0

rem Pide una clave sin mostrarla. %1 variable, %2 mensaje, %3 "confirmar" para pedirla dos veces
:pedir_clave
set "%~1="
set "PS_MSG=%~2"
set "PS_CONF=%~3"
for /f "usebackq delims=" %%A in (`powershell -NoProfile -Command "$ok='\A[A-Za-z][A-Za-z0-9_]{7,29}\z'; while($true){ $p=[Net.NetworkCredential]::new('',(Read-Host $env:PS_MSG -AsSecureString)).Password; if($p -notmatch $ok){ [Console]::Error.WriteLine('  Debe tener 8 a 30 caracteres (letras, numeros o _) y empezar con letra.'); continue }; if($env:PS_CONF -eq 'confirmar'){ $q=[Net.NetworkCredential]::new('',(Read-Host 'Repite la clave' -AsSecureString)).Password; if($p -ne $q){ [Console]::Error.WriteLine('  No coinciden, intenta de nuevo.'); continue } }; break }; $p"`) do set "%~1=%%A"
set "PS_MSG="
set "PS_CONF="
exit /b 0

:sql_pdb
echo set heading off feedback off pagesize 0 verify off
echo select name from v$pdbs where open_mode = 'READ WRITE' order by con_id fetch first 1 rows only;
echo exit
exit /b 0

:sql_existe_usuario
echo set heading off feedback off pagesize 0 verify off
echo alter session set container = %PDB%;
echo select count(*) from dba_users where username = '%USUARIO%';
echo exit
exit /b 0

rem En una tuberia no se puede usar "call :etiqueta |": por eso el SQL va en un grupo ( ).
rem La clave va como %%RAFA_PW%% para que no quede en archivos ni en la linea de comandos.
:crear_usuario_bd
(echo alter session set container = %PDB%;& echo create user %USUARIO% identified by "%%RAFA_PW%%";& echo exit) | docker exec -i %CONTENEDOR% sqlplus -s / as sysdba
exit /b

:dar_permisos
(echo alter session set container = %PDB%;& echo grant connect, resource, unlimited tablespace, create view to %USUARIO%;& echo exit) | docker exec -i %CONTENEDOR% sqlplus -s / as sysdba
exit /b

:probar_conexion
(echo connect %USUARIO%/"%%RAFA_PW%%"@//localhost:1521/%PDB%& echo select 'CONEXION_OK' from dual;& echo exit) | docker exec -i %CONTENEDOR% sqlplus -s /nolog | findstr /c:"CONEXION_OK" >nul
exit /b

:correr_script
(echo connect %USUARIO%/"%%RAFA_PW%%"@//localhost:1521/%PDB%& echo set define off feedback off serveroutput on& type "%~1"& echo.& echo exit) | docker exec -i %CONTENEDOR% sqlplus -s /nolog
exit /b

:sql_hay_tablas
echo set heading off
echo select 'HAY_TABLAS' from user_tables where table_name = 'BUS';
exit /b 0

:sql_verificar
echo set heading off
echo select case count(*) when 3 then 'ESQUEMA_OK' else 'INCOMPLETO' end from user_objects
echo  where object_type = 'PACKAGE BODY' and status = 'VALID'
echo    and object_name in ('PKG_GESTION_TERMINALES', 'PKG_MANTENEDORES', 'PKG_REPORTES');
exit /b 0
