-- =====================================================================
-- 03 · PKG_MANTENEDORES: alta de conductores y de recorridos
-- Licencia vencida (-20007), RUT repetido (-20008), destino repetido (-20009).
-- Sin COMMIT: lo hace la app, así un recorrido no queda a medias si MongoDB falla.
-- =====================================================================

CREATE OR REPLACE PACKAGE pkg_mantenedores IS
  PROCEDURE sp_registrar_conductor(
    p_rut               IN VARCHAR2,
    p_nombres           IN VARCHAR2,
    p_apellido_paterno  IN VARCHAR2,
    p_apellido_materno  IN VARCHAR2,
    p_telefono          IN VARCHAR2,
    p_tipo_licencia     IN VARCHAR2,
    p_vence_licencia    IN DATE
  );
  PROCEDURE sp_crear_recorrido(p_destino IN VARCHAR2, p_id OUT NUMBER);
END pkg_mantenedores;
/

SHOW ERRORS

CREATE OR REPLACE PACKAGE BODY pkg_mantenedores IS

  -- Función privada: devuelve el ID de la dirección y la crea si no existe.
  FUNCTION fn_id_direccion(p_direccion IN VARCHAR2) RETURN NUMBER IS
    v_id direcciones.id%TYPE;
  BEGIN
    SELECT MIN(id) INTO v_id FROM direcciones WHERE UPPER(direccion) = UPPER(p_direccion);
    IF v_id IS NULL THEN
      SELECT NVL(MAX(id), 0) + 1 INTO v_id FROM direcciones;
      INSERT INTO direcciones (id, direccion) VALUES (v_id, p_direccion);
    END IF;
    RETURN v_id;
  END fn_id_direccion;

  PROCEDURE sp_registrar_conductor(
    p_rut               IN VARCHAR2,
    p_nombres           IN VARCHAR2,
    p_apellido_paterno  IN VARCHAR2,
    p_apellido_materno  IN VARCHAR2,
    p_telefono          IN VARCHAR2,
    p_tipo_licencia     IN VARCHAR2,
    p_vence_licencia    IN DATE
  ) IS
    e_licencia_vencida EXCEPTION;
    v_existe   NUMBER;
    v_licencia licencias_conductor.id%TYPE;
  BEGIN
    IF p_vence_licencia < TRUNC(SYSDATE) THEN
      RAISE e_licencia_vencida;
    END IF;

    SELECT COUNT(*) INTO v_existe FROM datos_conductor WHERE rut = p_rut;
    IF v_existe > 0 THEN
      RAISE_APPLICATION_ERROR(-20008, 'Ya existe un conductor con ese RUT.');
    END IF;

    SELECT NVL(MAX(id), 0) + 1 INTO v_licencia FROM licencias_conductor;
    INSERT INTO licencias_conductor (id, tipo_licencia, fecha_vencimiento, estaactiva)
    VALUES (v_licencia, p_tipo_licencia, p_vence_licencia, 1);

    INSERT INTO datos_conductor (
      rut, nombres, apellido_paterno, apellido_materno, telefono, licencias_conductor_id
    ) VALUES (
      p_rut, p_nombres, p_apellido_paterno, p_apellido_materno, p_telefono, v_licencia
    );
  EXCEPTION
    WHEN e_licencia_vencida THEN
      RAISE_APPLICATION_ERROR(-20007, 'No se puede registrar un conductor con la licencia vencida.');
  END sp_registrar_conductor;

  PROCEDURE sp_crear_recorrido(p_destino IN VARCHAR2, p_id OUT NUMBER) IS
    v_nombre  recorridos.nombre_recorrido%TYPE := 'Terminal-' || p_destino;
    v_origen  direcciones.id%TYPE;
    v_destino direcciones.id%TYPE;
    v_existe  NUMBER;
  BEGIN
    SELECT COUNT(*) INTO v_existe FROM recorridos WHERE UPPER(nombre_recorrido) = UPPER(v_nombre);
    IF v_existe > 0 THEN
      RAISE_APPLICATION_ERROR(-20009, 'Ya existe un recorrido hacia ese destino.');
    END IF;

    -- Todo recorrido sale desde la dirección del terminal.
    SELECT direcciones_id INTO v_origen FROM terminal ORDER BY id FETCH FIRST 1 ROW ONLY;
    v_destino := fn_id_direccion(p_destino);

    SELECT NVL(MAX(id), 0) + 1 INTO p_id FROM recorridos;
    INSERT INTO recorridos (id, nombre_recorrido, direccion_origen_id, direccion_destino_id)
    VALUES (p_id, v_nombre, v_origen, v_destino);
  END sp_crear_recorrido;

END pkg_mantenedores;
/

SHOW ERRORS
