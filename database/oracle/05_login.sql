-- =====================================================================
-- 05 · Login: usuarios, bitácora y trigger de bloqueo
-- Se puede ejecutar varias veces: las tablas que ya existen se conservan.
-- =====================================================================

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

SHOW ERRORS
