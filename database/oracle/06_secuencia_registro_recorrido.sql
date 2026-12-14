-- =====================================================================
-- 06 · Secuencia para el ID de cada salida (registro_recorrido_bus)
-- Ejecutar UNA vez en SQL Developer con el usuario de la app (F5).
-- Arranca después del ID más alto que exista hoy. Si ya existe, no hace nada.
-- =====================================================================
DECLARE
  v_inicio NUMBER;
BEGIN
  SELECT NVL(MAX(id), 0) + 1 INTO v_inicio FROM registro_recorrido_bus;
  EXECUTE IMMEDIATE 'CREATE SEQUENCE seq_registro_recorrido_bus START WITH '
                    || v_inicio || ' INCREMENT BY 1 NOCACHE';
EXCEPTION
  WHEN OTHERS THEN
    IF SQLCODE != -955 THEN RAISE; END IF;  -- -955: la secuencia ya existe
END;
/
