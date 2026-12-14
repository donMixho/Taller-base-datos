-- =====================================================================
-- 02 · Triggers de REGISTRO_RECORRIDO_BUS
-- =====================================================================

-- Fila: la entrada debe ser anterior a la salida (-20002)
CREATE OR REPLACE TRIGGER trg_valida_horario_recorrido
BEFORE INSERT OR UPDATE ON Registro_Recorrido_Bus
FOR EACH ROW
BEGIN
    IF :NEW.Hora_Ejecucion_Entrada >= :NEW.Hora_Ejecucion_Salida THEN
        RAISE_APPLICATION_ERROR(-20002, 'La hora de entrada debe ser anterior a la hora de salida.');
    END IF;
END;
/

SHOW ERRORS

-- Compuesto: un bus no puede tener dos recorridos a la misma hora (-20003)
CREATE OR REPLACE TRIGGER trg_valida_traslape_recorrido
FOR INSERT OR UPDATE ON Registro_Recorrido_Bus
COMPOUND TRIGGER

    TYPE t_fila IS RECORD (
        id      Registro_Recorrido_Bus.ID%TYPE,
        patente Registro_Recorrido_Bus.Bus_Patente%TYPE,
        fecha   Registro_Recorrido_Bus.Fecha_Recorrido%TYPE,
        entrada Registro_Recorrido_Bus.Hora_Ejecucion_Entrada%TYPE,
        salida  Registro_Recorrido_Bus.Hora_Ejecucion_Salida%TYPE
    );
    TYPE t_tabla_filas IS TABLE OF t_fila INDEX BY PLS_INTEGER;
    g_filas t_tabla_filas;

    AFTER EACH ROW IS
        v_pos PLS_INTEGER;
    BEGIN
        v_pos := g_filas.COUNT + 1;
        g_filas(v_pos).id      := :NEW.ID;
        g_filas(v_pos).patente := :NEW.Bus_Patente;
        g_filas(v_pos).fecha   := :NEW.Fecha_Recorrido;
        g_filas(v_pos).entrada := :NEW.Hora_Ejecucion_Entrada;
        g_filas(v_pos).salida  := :NEW.Hora_Ejecucion_Salida;
    END AFTER EACH ROW;

    AFTER STATEMENT IS
        v_count NUMBER;
    BEGIN
        FOR i IN 1 .. g_filas.COUNT LOOP
            SELECT COUNT(*)
            INTO v_count
            FROM Registro_Recorrido_Bus
            WHERE Bus_Patente = g_filas(i).patente
              AND Fecha_Recorrido = g_filas(i).fecha
              AND ID != NVL(g_filas(i).id, -1) -- Excluir la propia fila
              AND (
                  (g_filas(i).entrada BETWEEN Hora_Ejecucion_Entrada AND Hora_Ejecucion_Salida)
                  OR
                  (g_filas(i).salida BETWEEN Hora_Ejecucion_Entrada AND Hora_Ejecucion_Salida)
                  OR
                  (Hora_Ejecucion_Entrada BETWEEN g_filas(i).entrada AND g_filas(i).salida)
              );

            IF v_count > 0 THEN
                RAISE_APPLICATION_ERROR(-20003, 'El bus ya se encuentra asignado a un recorrido en ese horario (traslape).');
            END IF;
        END LOOP;
    END AFTER STATEMENT;

END trg_valida_traslape_recorrido;
/

SHOW ERRORS

-- Sentencia: anota cada INSERT, UPDATE o DELETE en BITACORA_SENTENCIA
CREATE OR REPLACE TRIGGER trg_auditoria_recorrido_sent
AFTER INSERT OR UPDATE OR DELETE ON Registro_Recorrido_Bus
DECLARE
    v_operacion Bitacora_Sentencia.Tipo_Operacion%TYPE;
BEGIN
    IF INSERTING THEN
        v_operacion := 'INSERT';
    ELSIF UPDATING THEN
        v_operacion := 'UPDATE';
    ELSE
        v_operacion := 'DELETE';
    END IF;

    INSERT INTO Bitacora_Sentencia (Usuario, Fecha, Tipo_Operacion)
    VALUES (USER, SYSDATE, v_operacion);
END;
/

SHOW ERRORS
