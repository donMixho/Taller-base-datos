-- =====================================================================
-- DEMO 4 · TRG_BLOQUEO_LOGIN: bloqueo al 3.er intento fallido
-- El ROLLBACK final deshace todo.
-- =====================================================================
SET AUTOCOMMIT OFF

-- 1) Usuario de prueba
INSERT INTO usuario_sistema (nombre, clave_hash) VALUES ('demo_login', 'x:y');

-- 2) Tres intentos fallidos. La app solo suma 1; el bloqueo lo decide el trigger.
UPDATE usuario_sistema SET intentos_fallidos = intentos_fallidos + 1 WHERE nombre = 'demo_login';
UPDATE usuario_sistema SET intentos_fallidos = intentos_fallidos + 1 WHERE nombre = 'demo_login';
UPDATE usuario_sistema SET intentos_fallidos = intentos_fallidos + 1 WHERE nombre = 'demo_login';

SELECT nombre, intentos_fallidos, bloqueado FROM usuario_sistema WHERE nombre = 'demo_login';

-- 3) Desbloqueo: basta con volver los intentos a 0
UPDATE usuario_sistema SET intentos_fallidos = 0 WHERE nombre = 'demo_login';

SELECT nombre, intentos_fallidos, bloqueado FROM usuario_sistema WHERE nombre = 'demo_login';

-- 4) Bitácora: FALLO, FALLO, FALLO, BLOQUEO, DESBLOQUEO
SELECT evento, TO_CHAR(fecha_hora, 'HH24:MI:SS') AS hora
  FROM bitacora_login
 WHERE usuario = 'demo_login'
 ORDER BY id;

-- 5) Deshacer todo
ROLLBACK;
