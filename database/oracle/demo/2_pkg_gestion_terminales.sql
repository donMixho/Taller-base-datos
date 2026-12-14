-- =====================================================================
-- DEMO 2 · PKG_GESTION_TERMINALES y los triggers de recorridos
-- Usa la fecha 01-01-2099 para no chocar con datos reales. El paso 7 borra lo creado.
-- Los pasos 3 a 6 terminan en error a propósito: eso es lo que se demuestra.
-- =====================================================================
SET SERVEROUTPUT ON

-- 1) Función: 1 = mantención al día, 0 = vencida o el bus no existe
SELECT pkg_gestion_terminales.fn_validar_mantencion_bus('HJKL10') AS bus_al_dia,
       pkg_gestion_terminales.fn_validar_mantencion_bus('ZZZZ99') AS bus_inexistente
  FROM dual;

-- 2) Salida correcta: entra a las 08:00 (horario 97) y sale a las 08:10 (horario 99)
BEGIN
  pkg_gestion_terminales.sp_registrar_salida_bus(
    p_id => seq_registro_recorrido_bus.NEXTVAL, p_fecha => DATE '2099-01-01',
    p_rut => '14444444-4', p_patente => 'HJKL10', p_recorrido_id => 1,
    p_carril_ent => 1, p_carril_sal => 2, p_horario_ent => 97, p_horario_sal => 99);
END;
/

SELECT id, bus_patente, datos_conductor_rut,
       TO_CHAR(hora_ejecucion_entrada, 'HH24:MI') AS entrada,
       TO_CHAR(hora_ejecucion_salida, 'HH24:MI') AS salida
  FROM registro_recorrido_bus
 WHERE fecha_recorrido = DATE '2099-01-01';

-- 3) ORA-20003: el mismo bus a la misma hora (trg_valida_traslape_recorrido)
BEGIN
  pkg_gestion_terminales.sp_registrar_salida_bus(
    p_id => seq_registro_recorrido_bus.NEXTVAL, p_fecha => DATE '2099-01-01',
    p_rut => '14444444-4', p_patente => 'HJKL10', p_recorrido_id => 2,
    p_carril_ent => 1, p_carril_sal => 2, p_horario_ent => 98, p_horario_sal => 100);
END;
/

-- 4) ORA-20002: la entrada es posterior a la salida (trg_valida_horario_recorrido)
BEGIN
  pkg_gestion_terminales.sp_registrar_salida_bus(
    p_id => seq_registro_recorrido_bus.NEXTVAL, p_fecha => DATE '2099-01-01',
    p_rut => '14444444-4', p_patente => 'HJKL10', p_recorrido_id => 1,
    p_carril_ent => 1, p_carril_sal => 2, p_horario_ent => 150, p_horario_sal => 140);
END;
/

-- 5) ORA-20001: conductor con la licencia vencida.
--    Se vence la licencia sin COMMIT; el ROLLBACK del procedimiento la deja como estaba.
BEGIN
  UPDATE licencias_conductor SET fecha_vencimiento = TRUNC(SYSDATE) - 1
   WHERE id = (SELECT licencias_conductor_id FROM datos_conductor WHERE rut = '14444444-4');

  pkg_gestion_terminales.sp_registrar_salida_bus(
    p_id => seq_registro_recorrido_bus.NEXTVAL, p_fecha => DATE '2099-01-01',
    p_rut => '14444444-4', p_patente => 'HJKL10', p_recorrido_id => 1,
    p_carril_ent => 1, p_carril_sal => 2, p_horario_ent => 200, p_horario_sal => 202);
END;
/

-- 6) ORA-20004: bus con la mantención vencida (mismo método)
BEGIN
  UPDATE ficha_mantenimiento SET fecha_vencimiento = TRUNC(SYSDATE) - 1
   WHERE id = (SELECT ficha_mantenimiento_id FROM bus WHERE patente = 'HJKL10');

  pkg_gestion_terminales.sp_registrar_salida_bus(
    p_id => seq_registro_recorrido_bus.NEXTVAL, p_fecha => DATE '2099-01-01',
    p_rut => '14444444-4', p_patente => 'HJKL10', p_recorrido_id => 1,
    p_carril_ent => 1, p_carril_sal => 2, p_horario_ent => 200, p_horario_sal => 202);
END;
/

-- 7) Limpieza, y la auditoría que dejó trg_auditoria_recorrido_sent
DELETE FROM registro_recorrido_bus WHERE fecha_recorrido = DATE '2099-01-01';
COMMIT;

SELECT usuario, TO_CHAR(fecha, 'DD-MM-YYYY HH24:MI:SS') AS fecha, tipo_operacion
  FROM bitacora_sentencia
 ORDER BY id DESC
 FETCH FIRST 5 ROWS ONLY;
