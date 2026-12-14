-- =====================================================================
-- 05 · Login con trigger de bloqueo + alta de conductores y recorridos
-- Ejecutar UNA vez en SQL Developer con el usuario de la app (F5).
-- No modifica pkg_gestion_terminales ni los triggers existentes.
-- =====================================================================

-- 0) Revisión previa: si alguna de estas columnas es NOT NULL (N) y no
--    aparece en pkg_mantenedores, agrégala al INSERT correspondiente.
SELECT table_name, column_name, data_type, nullable
  FROM user_tab_columns
 WHERE table_name IN ('DATOS_CONDUCTOR', 'LICENCIAS_CONDUCTOR', 'RECORRIDOS')
 ORDER BY table_name, column_id;

-- ---------------------------------------------------------------------
-- 1) Usuarios de la aplicación y bitácora de accesos
-- ---------------------------------------------------------------------
BEGIN
  EXECUTE IMMEDIATE q'[
    CREATE TABLE usuario_sistema (
      nombre             VARCHAR2(50)  PRIMARY KEY,
      clave_hash         VARCHAR2(200) NOT NULL,      -- scrypt "sal:hash", nunca la clave
      intentos_fallidos  NUMBER(2)     DEFAULT 0 NOT NULL,
      bloqueado          NUMBER(1)     DEFAULT 0 NOT NULL CHECK (bloqueado IN (0, 1)),
      fecha_bloqueo      TIMESTAMP,
      ultimo_acceso      TIMESTAMP
    )]';
EXCEPTION WHEN OTHERS THEN IF SQLCODE != -955 THEN RAISE; END IF;  -- -955: ya existe
END;
/

BEGIN
  EXECUTE IMMEDIATE q'[
    CREATE TABLE bitacora_login (
      id         NUMBER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      usuario    VARCHAR2(50) NOT NULL,
      evento     VARCHAR2(12) NOT NULL CHECK (evento IN ('INGRESO','FALLO','BLOQUEO','DESBLOQUEO')),
      fecha_hora TIMESTAMP DEFAULT SYSTIMESTAMP NOT NULL
    )]';
EXCEPTION WHEN OTHERS THEN IF SQLCODE != -955 THEN RAISE; END IF;
END;
/

-- ---------------------------------------------------------------------
-- 2) Trigger de login (fila): la app solo suma intentos; el bloqueo lo
--    decide Oracle. Al 3.er fallo la cuenta queda bloqueada aunque
--    después se escriba la clave correcta. También deja la bitácora.
-- ---------------------------------------------------------------------
CREATE OR REPLACE TRIGGER trg_bloqueo_login
BEFORE UPDATE OF intentos_fallidos, ultimo_acceso ON usuario_sistema
FOR EACH ROW
DECLARE
  c_max_intentos CONSTANT NUMBER := 3;
BEGIN
  -- Bitácora del intento (primero el evento, después el efecto)
  IF :NEW.intentos_fallidos > :OLD.intentos_fallidos THEN
    INSERT INTO bitacora_login (usuario, evento) VALUES (:NEW.nombre, 'FALLO');
  ELSIF UPDATING('ULTIMO_ACCESO') AND :OLD.bloqueado = 0 AND :NEW.ultimo_acceso IS NOT NULL THEN
    INSERT INTO bitacora_login (usuario, evento) VALUES (:NEW.nombre, 'INGRESO');
  END IF;

  IF :NEW.intentos_fallidos >= c_max_intentos THEN
    :NEW.bloqueado := 1;
    IF :OLD.bloqueado = 0 THEN
      :NEW.fecha_bloqueo := SYSTIMESTAMP;
      INSERT INTO bitacora_login (usuario, evento) VALUES (:NEW.nombre, 'BLOQUEO');
    END IF;
  ELSIF :OLD.bloqueado = 1 THEN    -- un administrador dejó intentos_fallidos bajo 3
    :NEW.bloqueado := 0;
    :NEW.fecha_bloqueo := NULL;
    INSERT INTO bitacora_login (usuario, evento) VALUES (:NEW.nombre, 'DESBLOQUEO');
  END IF;
END;
/

-- ---------------------------------------------------------------------
-- 3) Alta de conductores y recorridos (sin COMMIT: lo hace la app,
--    así un recorrido no queda a medias si MongoDB falla).
-- ---------------------------------------------------------------------
CREATE OR REPLACE PACKAGE pkg_mantenedores IS
  PROCEDURE sp_registrar_conductor(
    p_rut             IN VARCHAR2,
    p_nombres         IN VARCHAR2,
    p_apellido        IN VARCHAR2,
    p_vence_licencia  IN DATE
  );
  PROCEDURE sp_crear_recorrido(p_destino IN VARCHAR2, p_id OUT NUMBER);
END pkg_mantenedores;
/

CREATE OR REPLACE PACKAGE BODY pkg_mantenedores IS

  PROCEDURE sp_registrar_conductor(
    p_rut             IN VARCHAR2,
    p_nombres         IN VARCHAR2,
    p_apellido        IN VARCHAR2,
    p_vence_licencia  IN DATE
  ) IS
    e_licencia_vencida EXCEPTION;
    v_existe   NUMBER;
    v_licencia NUMBER;
  BEGIN
    IF p_vence_licencia < TRUNC(SYSDATE) THEN
      RAISE e_licencia_vencida;
    END IF;

    SELECT COUNT(*) INTO v_existe FROM datos_conductor WHERE rut = p_rut;
    IF v_existe > 0 THEN
      RAISE_APPLICATION_ERROR(-20008, 'Ya existe un conductor con ese RUT.');
    END IF;

    SELECT NVL(MAX(id), 0) + 1 INTO v_licencia FROM licencias_conductor;
    INSERT INTO licencias_conductor (id, estaactiva, fecha_vencimiento)
    VALUES (v_licencia, 1, p_vence_licencia);

    INSERT INTO datos_conductor (rut, nombres, apellido_paterno, licencias_conductor_id)
    VALUES (p_rut, p_nombres, p_apellido, v_licencia);
  EXCEPTION
    WHEN e_licencia_vencida THEN
      RAISE_APPLICATION_ERROR(-20007, 'No se puede registrar un conductor con la licencia vencida.');
  END sp_registrar_conductor;

  PROCEDURE sp_crear_recorrido(p_destino IN VARCHAR2, p_id OUT NUMBER) IS
    v_nombre recorridos.nombre_recorrido%TYPE := 'Terminal-' || p_destino;
    v_existe NUMBER;
  BEGIN
    SELECT COUNT(*) INTO v_existe FROM recorridos WHERE UPPER(nombre_recorrido) = UPPER(v_nombre);
    IF v_existe > 0 THEN
      RAISE_APPLICATION_ERROR(-20009, 'Ya existe un recorrido hacia ese destino.');
    END IF;
    SELECT NVL(MAX(id), 0) + 1 INTO p_id FROM recorridos;
    INSERT INTO recorridos (id, nombre_recorrido) VALUES (p_id, v_nombre);
  END sp_crear_recorrido;

END pkg_mantenedores;
/

-- ---------------------------------------------------------------------
-- 4) Pruebas del trigger (correr a mano, luego ROLLBACK)
-- ---------------------------------------------------------------------
-- INSERT INTO usuario_sistema (nombre, clave_hash) VALUES ('prueba', 'x:y');
-- UPDATE usuario_sistema SET intentos_fallidos = intentos_fallidos + 1 WHERE nombre = 'prueba'; -- x3
-- SELECT nombre, intentos_fallidos, bloqueado, fecha_bloqueo FROM usuario_sistema WHERE nombre = 'prueba';  -- bloqueado = 1
-- SELECT * FROM bitacora_login WHERE usuario = 'prueba' ORDER BY id;  -- FALLO, FALLO, FALLO, BLOQUEO
-- UPDATE usuario_sistema SET intentos_fallidos = 0 WHERE nombre = 'prueba';  -- DESBLOQUEO
-- ROLLBACK;
