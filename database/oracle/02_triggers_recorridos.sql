-- =====================================================================
-- 02 · Bitácora y triggers de REGISTRO_RECORRIDO_BUS (versión de la Parcial 2)
-- =====================================================================

-- Tabla que llena el trigger de sentencia. Si ya existe, se conserva.
BEGIN
  EXECUTE IMMEDIATE q'[
    CREATE TABLE Bitacora_Registro (
      ID         NUMBER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      Usuario    VARCHAR2(50) NOT NULL,
      Fecha_Hora DATE         NOT NULL,
      Operacion  VARCHAR2(10) NOT NULL
    )]';
EXCEPTION WHEN OTHERS THEN IF SQLCODE != -955 THEN RAISE; END IF;  -- -955: ya existe
END;
/

-- Quita los triggers de la versión anterior, que hacían lo mismo con otro nombre.
BEGIN
  FOR t IN (SELECT trigger_name FROM user_triggers
             WHERE trigger_name IN ('TRG_VALIDA_HORARIO_RECORRIDO', 'TRG_VALIDA_TRASLAPE_RECORRIDO',
                                    'TRG_AUDITORIA_RECORRIDO_SENT')) LOOP
    EXECUTE IMMEDIATE 'DROP TRIGGER ' || t.trigger_name;
  END LOOP;
END;
/

-- Nivel de FILA: horario del terminal (-20004) y entrada antes que salida (-20002).
-- No consulta su propia tabla, por eso no cae en ORA-04091.
CREATE OR REPLACE TRIGGER trg_fila_secuencia_horas
BEFORE INSERT OR UPDATE ON Registro_Recorrido_Bus
FOR EACH ROW
DECLARE
    v_hora_ent Horarios.Hora_Slot%TYPE;
    v_hora_sal Horarios.Hora_Slot%TYPE;
BEGIN
    -- RN-006 / RN-007: el terminal opera entre 05:00 y 23:55
    -- (consulta otra tabla, Horarios, por lo que no hay tabla mutante)
    SELECT Hora_Slot INTO v_hora_ent FROM Horarios WHERE ID = :NEW.Horario_Entrada_ID;
    SELECT Hora_Slot INTO v_hora_sal FROM Horarios WHERE ID = :NEW.Horario_Salida_ID;
    IF v_hora_ent < '05:00' THEN
        RAISE_APPLICATION_ERROR(-20004, 'RN-006: la entrada (' || v_hora_ent || ') es antes de la apertura del terminal.');
    END IF;
    IF v_hora_sal > '23:55' THEN
        RAISE_APPLICATION_ERROR(-20004, 'RN-007: la salida (' || v_hora_sal || ') supera el cierre del terminal.');
    END IF;

    IF :NEW.Hora_Ejecucion_Entrada IS NOT NULL
       AND :NEW.Hora_Ejecucion_Salida IS NOT NULL
       AND :NEW.Hora_Ejecucion_Entrada >= :NEW.Hora_Ejecucion_Salida THEN
        RAISE_APPLICATION_ERROR(-20002, 'La hora de entrada debe ser anterior a la de salida.');
    END IF;
END;
/

SHOW ERRORS

-- Nivel de SENTENCIA: se dispara una vez por sentencia, afecte a 1 o a 1000 filas.
CREATE OR REPLACE TRIGGER trg_sentencia_bitacora
AFTER INSERT OR UPDATE OR DELETE ON Registro_Recorrido_Bus
DECLARE
    v_op VARCHAR2(10);
BEGIN
    IF INSERTING THEN v_op := 'INSERT';
    ELSIF UPDATING THEN v_op := 'UPDATE';
    ELSE v_op := 'DELETE';
    END IF;

    INSERT INTO Bitacora_Registro (Usuario, Fecha_Hora, Operacion)
    VALUES (USER, SYSDATE, v_op);
END;
/

SHOW ERRORS

-- COMPUESTO: un bus no puede tener dos recorridos que se traslapen (-20003).
-- Guarda las filas en memoria (AFTER EACH ROW) y las valida cuando la tabla
-- ya no está mutando (AFTER STATEMENT). Así se evita ORA-04091.
CREATE OR REPLACE TRIGGER trg_ct_traslape_bus
FOR INSERT OR UPDATE ON Registro_Recorrido_Bus
COMPOUND TRIGGER

    TYPE t_reg  IS RECORD (id NUMBER, patente VARCHAR2(10), fecha DATE, ent DATE, sal DATE);
    TYPE t_regs IS TABLE OF t_reg INDEX BY PLS_INTEGER;
    g_regs t_regs;

    AFTER EACH ROW IS
        v_r t_reg;
    BEGIN
        v_r.id      := :NEW.ID;
        v_r.patente := :NEW.Bus_Patente;
        v_r.fecha   := :NEW.Fecha_Recorrido;
        v_r.ent     := :NEW.Hora_Ejecucion_Entrada;
        v_r.sal     := :NEW.Hora_Ejecucion_Salida;
        g_regs(g_regs.COUNT + 1) := v_r;
    END AFTER EACH ROW;

    AFTER STATEMENT IS
        v_choques NUMBER;
    BEGIN
        FOR i IN 1 .. g_regs.COUNT LOOP
            IF g_regs(i).ent IS NOT NULL AND g_regs(i).sal IS NOT NULL THEN
                SELECT COUNT(*)
                  INTO v_choques
                  FROM Registro_Recorrido_Bus r
                 WHERE r.Bus_Patente     = g_regs(i).patente
                   AND r.Fecha_Recorrido = g_regs(i).fecha
                   AND r.ID             <> g_regs(i).id
                   AND r.Hora_Ejecucion_Entrada IS NOT NULL
                   AND r.Hora_Ejecucion_Salida  IS NOT NULL
                   AND g_regs(i).ent < r.Hora_Ejecucion_Salida
                   AND g_regs(i).sal > r.Hora_Ejecucion_Entrada;

                IF v_choques > 0 THEN
                    RAISE_APPLICATION_ERROR(-20003,
                        'RN-005: el bus ' || g_regs(i).patente || ' ya tiene un recorrido que se traslapa.');
                END IF;
            END IF;
        END LOOP;
    END AFTER STATEMENT;

END trg_ct_traslape_bus;
/

SHOW ERRORS
