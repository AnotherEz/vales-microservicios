-- Cuenta de servicio del administrador para autorizar-vales: rol de jefe en TODAS las zonales.
-- Es la cuenta con la que el sistema unificado abre la sesión de «Autorizar» cuando entra un admin
-- (los jefes de zonal siguen usando demo.jefe.<zonal>). Contraseña: demo. Se puede volver a ejecutar:
-- cada vez da el rol en las zonales que falten.
SET search_path = vales, public;

-- Un mismo usuario puede ser jefe de varias zonales: la clave pasa de (usuario, rol) a (usuario, rol, zonal).
DO $$ BEGIN
  IF (SELECT count(*) FROM pg_index i WHERE i.indrelid = 'vales.usuario_rol'::regclass AND i.indisprimary AND i.indnatts = 2) = 1 THEN
    ALTER TABLE vales.usuario_rol DROP CONSTRAINT usuario_rol_pkey;
    ALTER TABLE vales.usuario_rol ADD PRIMARY KEY (id_usuario, codigo_rol, cod_zonal);
  END IF;
END $$;

INSERT INTO vales.persona (dni, nombre, ap_paterno, ap_materno)
VALUES ('90009999', 'Administrador', 'General', '(demo)') ON CONFLICT DO NOTHING;
INSERT INTO vales.trabajador (dni, cargo) VALUES ('90009999', 'Jefatura') ON CONFLICT DO NOTHING;
INSERT INTO vales.usuario (login, id_trabajador, clave_hash)
SELECT 'demo.admin', id_trabajador, '{bcrypt}$2a$10$gXpzPqhp/pe.F41HIXEI/eifcbu8wanEmnjGdgXzdPUhTTPCwOrXe'
FROM vales.trabajador WHERE dni = '90009999' ON CONFLICT DO NOTHING;
INSERT INTO vales.usuario_rol (id_usuario, codigo_rol, cod_zonal)
SELECT u.id_usuario, 'JEFE', z.id_zona FROM vales.usuario u CROSS JOIN vales.zonal z WHERE u.login = 'demo.admin'
ON CONFLICT DO NOTHING;
