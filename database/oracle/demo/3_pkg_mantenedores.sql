-- =====================================================================
-- DEMO 3 · PKG_MANTENEDORES: conductores y recorridos
-- El paquete no hace COMMIT, así que el ROLLBACK final deshace todo.
-- Los pasos 2, 3 y 5 terminan en error a propósito.
-- =====================================================================
SET SERVEROUTPUT ON
SET AUTOCOMMIT OFF

-- 1) Conductor nuevo con licencia vigente
BEGIN
  pkg_mantenedores.sp_registrar_conductor(
    p_rut => '99999999-9', p_nombres => 'Demo', p_apellido_paterno => 'Prueba',
    p_apellido_materno => 'Taller', p_telefono => '+56912345678',
    p_tipo_licencia => 'Clase A2', p_vence_licencia => ADD_MONTHS(TRUNC(SYSDATE), 12));
END;
/

SELECT c.rut, c.nombres, c.apellido_paterno, l.tipo_licencia, l.fecha_vencimiento
  FROM datos_conductor c
  JOIN licencias_conductor l ON l.id = c.licencias_conductor_id
 WHERE c.rut = '99999999-9';

-- 2) ORA-20008: el mismo RUT otra vez
BEGIN
  pkg_mantenedores.sp_registrar_conductor(
    '99999999-9', 'Demo', 'Prueba', 'Taller', '+56912345678',
    'Clase A2', ADD_MONTHS(TRUNC(SYSDATE), 12));
END;
/

-- 3) ORA-20007: licencia vencida
BEGIN
  pkg_mantenedores.sp_registrar_conductor(
    '88888888-8', 'Demo', 'Vencido', 'Taller', '+56912345678',
    'Clase A2', TRUNC(SYSDATE) - 1);
END;
/

-- 4) Recorrido nuevo: sale del terminal y crea la dirección de destino
DECLARE
  v_id recorridos.id%TYPE;
BEGIN
  pkg_mantenedores.sp_crear_recorrido('Destino Demo', v_id);
  DBMS_OUTPUT.PUT_LINE('Recorrido creado con ID ' || v_id);
END;
/

SELECT r.id, r.nombre_recorrido, o.direccion AS origen, d.direccion AS destino
  FROM recorridos r
  JOIN direcciones o ON o.id = r.direccion_origen_id
  JOIN direcciones d ON d.id = r.direccion_destino_id
 WHERE r.nombre_recorrido = 'Terminal-Destino Demo';

-- 5) ORA-20009: el destino ya existe
DECLARE
  v_id recorridos.id%TYPE;
BEGIN
  pkg_mantenedores.sp_crear_recorrido('Destino Demo', v_id);
END;
/

-- 6) Deshacer todo
ROLLBACK;
