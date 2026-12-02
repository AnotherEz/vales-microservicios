-- Reemplaza al 03-datos-prueba.sql del servicio (que traía zonales y vales de demo propios).
-- Aquí los catálogos salen de la base compartida y se crea una jefatura demo por zonal.
-- Contraseña de todos: demo
SET search_path = vales, public;

INSERT INTO vales.zonal (id_zona, nom_zona) SELECT id_zona, nom_zona FROM public.zonal ON CONFLICT DO NOTHING;
INSERT INTO vales.localidad (id_localidad, id_zona, nom_localidad)
  SELECT id_localidad, id_zona, nom_localidad FROM public.localidad ON CONFLICT DO NOTHING;

-- Persona "sistema" que figura como autorizador de los vales que ya llegan autorizados desde otros servicios.
INSERT INTO vales.persona (dni, nombre, ap_paterno) VALUES ('00000000', 'Autorización', 'externa') ON CONFLICT DO NOTHING;
INSERT INTO vales.trabajador (dni, cargo) VALUES ('00000000', 'Sistema') ON CONFLICT DO NOTHING;
INSERT INTO vales.usuario (login, id_trabajador, clave_hash, activo)
  SELECT 'sistema.externo', id_trabajador, '{noop}' || md5(random()::text), false FROM vales.trabajador WHERE dni = '00000000'
  ON CONFLICT DO NOTHING;

-- Una jefatura demo por zonal: demo.jefe.<zonal>
WITH z AS (
  SELECT id_zona, nom_zona, '9000' || lpad(row_number() OVER (ORDER BY id_zona)::text, 4, '0') AS dni,
         'demo.jefe.' || lower(translate(nom_zona, ' áéíóúÁÉÍÓÚ', '_aeiouAEIOU')) AS login
  FROM public.zonal
), p AS (
  INSERT INTO vales.persona (dni, nombre, ap_paterno, ap_materno)
  SELECT dni, 'Jefatura', initcap(nom_zona), '(demo)' FROM z ON CONFLICT DO NOTHING RETURNING dni
), t AS (
  INSERT INTO vales.trabajador (dni, cargo) SELECT dni, 'Jefatura' FROM z ON CONFLICT DO NOTHING RETURNING dni
)
SELECT count(*) FROM p, t;

INSERT INTO vales.usuario (login, id_trabajador, clave_hash)
SELECT z.login, t.id_trabajador, '{bcrypt}$2a$10$gXpzPqhp/pe.F41HIXEI/eifcbu8wanEmnjGdgXzdPUhTTPCwOrXe'
FROM (SELECT '9000' || lpad(row_number() OVER (ORDER BY id_zona)::text, 4, '0') AS dni,
             'demo.jefe.' || lower(translate(nom_zona, ' áéíóúÁÉÍÓÚ', '_aeiouAEIOU')) AS login FROM public.zonal) z
JOIN vales.trabajador t ON t.dni = z.dni
ON CONFLICT DO NOTHING;

INSERT INTO vales.usuario_rol (id_usuario, codigo_rol, cod_zonal)
SELECT u.id_usuario, 'JEFE', z.id_zona
FROM (SELECT id_zona, 'demo.jefe.' || lower(translate(nom_zona, ' áéíóúÁÉÍÓÚ', '_aeiouAEIOU')) AS login FROM public.zonal) z
JOIN vales.usuario u ON u.login = z.login
ON CONFLICT DO NOTHING;
