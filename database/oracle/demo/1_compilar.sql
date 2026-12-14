-- =====================================================================
-- DEMO 1 · Compilación de paquetes y triggers
-- No cambia datos. El código fuente está en la carpeta de arriba (01 a 05).
-- =====================================================================
SET SERVEROUTPUT ON

-- 1) Compilar: primero la especificación, después el cuerpo
ALTER PACKAGE pkg_gestion_terminales COMPILE SPECIFICATION;
ALTER PACKAGE pkg_gestion_terminales COMPILE BODY;
ALTER PACKAGE pkg_mantenedores COMPILE SPECIFICATION;
ALTER PACKAGE pkg_mantenedores COMPILE BODY;
ALTER PACKAGE pkg_reportes COMPILE SPECIFICATION;
ALTER PACKAGE pkg_reportes COMPILE BODY;

ALTER TRIGGER trg_fila_secuencia_horas COMPILE;
ALTER TRIGGER trg_ct_traslape_bus COMPILE;
ALTER TRIGGER trg_sentencia_bitacora COMPILE;
ALTER TRIGGER trg_bloqueo_login COMPILE;

-- 2) Estado: todos deben salir VALID
SELECT object_type, object_name, status
  FROM user_objects
 WHERE object_type IN ('PACKAGE', 'PACKAGE BODY', 'TRIGGER')
 ORDER BY object_type, object_name;

-- 3) Qué pasa cuando hay un error: se crea igual, pero queda INVALID
CREATE OR REPLACE PROCEDURE sp_demo_error IS
BEGIN
  variable_que_no_existe := 1;
END;
/

SELECT object_name, status FROM user_objects WHERE object_name = 'SP_DEMO_ERROR';

-- El detalle del error, con línea y columna
SELECT line, position, text FROM user_errors WHERE name = 'SP_DEMO_ERROR' ORDER BY sequence;

-- 4) Corregido y recompilado: ahora sale VALID
CREATE OR REPLACE PROCEDURE sp_demo_error IS
BEGIN
  DBMS_OUTPUT.PUT_LINE('Ahora compila.');
END;
/

SELECT object_name, status FROM user_objects WHERE object_name = 'SP_DEMO_ERROR';

BEGIN
  sp_demo_error;
END;
/

DROP PROCEDURE sp_demo_error;
