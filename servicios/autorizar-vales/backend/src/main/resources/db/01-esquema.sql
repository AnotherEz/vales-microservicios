CREATE SCHEMA vales;
SET LOCAL search_path = vales, pg_catalog;

CREATE TABLE zonal (
    id_zona varchar(2) PRIMARY KEY,
    nom_zona varchar(100) NOT NULL
);

CREATE TABLE localidad (
    id_localidad varchar(2) PRIMARY KEY,
    id_zona varchar(2) NOT NULL REFERENCES zonal,
    nom_localidad varchar(100) NOT NULL,
    UNIQUE (id_zona, id_localidad)
);

CREATE TABLE unidad_organizativa (
    cod_uni_organizativa varchar(10) PRIMARY KEY,
    descripcion varchar(150) NOT NULL,
    activa boolean NOT NULL DEFAULT true
);

CREATE TABLE centro_costo (
    cod_centro_costo varchar(15) PRIMARY KEY,
    descripcion varchar(200) NOT NULL,
    cod_localidad varchar(2) REFERENCES localidad,
    ubicacion_referencia text
);

CREATE TABLE asignacion_costo (
    cod_uni_organizativa varchar(10) REFERENCES unidad_organizativa,
    cod_centro_costo varchar(15) REFERENCES centro_costo,
    PRIMARY KEY (cod_uni_organizativa, cod_centro_costo)
);

CREATE TABLE persona (
    dni varchar(8) PRIMARY KEY CHECK (dni ~ '^[0-9]{8}$'),
    nombre varchar(100) NOT NULL,
    ap_paterno varchar(100),
    ap_materno varchar(100)
);

CREATE TABLE unidad_maquinaria (
    codigo integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    descripcion varchar(150) NOT NULL,
    tipo_vehiculo varchar(100) NOT NULL,
    placa varchar(15) NOT NULL UNIQUE,
    cod_zonal varchar(2) NOT NULL REFERENCES zonal
);

CREATE TABLE trabajador (
    id_trabajador integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    dni varchar(8) NOT NULL UNIQUE REFERENCES persona (dni) ON UPDATE CASCADE,
    cargo varchar(80) NOT NULL,
    activo boolean NOT NULL DEFAULT true,
    cod_zonal varchar(2),
    cod_localidad varchar(2),
    cod_uni_organizativa varchar(10) REFERENCES unidad_organizativa,
    cod_centro_costo varchar(15) REFERENCES centro_costo,
    FOREIGN KEY (cod_zonal, cod_localidad) REFERENCES localidad (id_zona, id_localidad) MATCH FULL,
    FOREIGN KEY (cod_uni_organizativa, cod_centro_costo) REFERENCES asignacion_costo
);

CREATE TABLE tercero (
    codigo_tercero integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    documento varchar(20) NOT NULL UNIQUE,
    nombre varchar(150) NOT NULL
);

CREATE TABLE proveedor (
    cod_proveedor varchar(11) PRIMARY KEY CHECK (cod_proveedor ~ '^[0-9]{11}$'),
    razon_social varchar(250) NOT NULL
);

CREATE TABLE suministro (
    id_suministro varchar(15) PRIMARY KEY,
    descripcion varchar(80) NOT NULL UNIQUE,
    unidad_medida varchar(12) NOT NULL DEFAULT 'gal'
);

CREATE TABLE usuario (
    id_usuario integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    login varchar(80) NOT NULL UNIQUE,
    id_trabajador integer NOT NULL UNIQUE REFERENCES trabajador (id_trabajador),
    clave_hash text,
    activo boolean NOT NULL DEFAULT true,
    UNIQUE (id_usuario, id_trabajador)
);

CREATE TABLE rol (
    codigo varchar(20) PRIMARY KEY,
    descripcion varchar(80) NOT NULL
);

CREATE TABLE usuario_rol (
    id_usuario integer REFERENCES usuario,
    codigo_rol varchar(20) REFERENCES rol,
    cod_zonal varchar(2) REFERENCES zonal,
    PRIMARY KEY (id_usuario, codigo_rol),
    CHECK (cod_zonal IS NOT NULL)
);

CREATE TABLE contrato_vale (
    cod_contrato varchar(10) PRIMARY KEY,
    ruc varchar(11) NOT NULL REFERENCES proveedor,
    UNIQUE (cod_contrato, ruc)
);

CREATE TABLE estado_vale (
    codigo smallint PRIMARY KEY,
    descripcion varchar(20) NOT NULL UNIQUE
);

CREATE TABLE vales (
    id_vale bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    codigo_vale varchar(10) NOT NULL CHECK (codigo_vale ~ '^[0-9]{10}$'),
    cod_zonal varchar(2) NOT NULL,
    cod_localidad varchar(2) NOT NULL,
    cod_proveedor varchar(11) NOT NULL REFERENCES proveedor,
    nrocontrato varchar(10),
    id_trabajador integer NOT NULL REFERENCES trabajador (id_trabajador),
    codigo_tercero integer REFERENCES tercero,
    destino_tercero text,
    fecha_emision date NOT NULL,
    id_suministro varchar(15) NOT NULL REFERENCES suministro,
    cantidad_emitida numeric(14,2) NOT NULL CHECK (cantidad_emitida > 0),
    precio_referencial numeric(14,2) NOT NULL CHECK (precio_referencial > 0),
    importe_estimado numeric(14,2) GENERATED ALWAYS AS
        (round(cantidad_emitida * precio_referencial, 2)) STORED CHECK (importe_estimado > 0),
    cod_uni_organizativa varchar(10) REFERENCES unidad_organizativa,
    cod_centrocosto varchar(15) REFERENCES centro_costo,
    codigo_unidad_movil integer REFERENCES unidad_maquinaria,
    estado_vale smallint NOT NULL DEFAULT 0 REFERENCES estado_vale,
    observacion text,
    registrado_por integer NOT NULL,
    registrado_en timestamptz NOT NULL DEFAULT clock_timestamp(),
    autorizado_por integer REFERENCES usuario,
    fecha_autorizacion timestamptz,
    UNIQUE (cod_zonal, codigo_vale),
    FOREIGN KEY (registrado_por, id_trabajador) REFERENCES usuario (id_usuario, id_trabajador),
    FOREIGN KEY (cod_zonal, cod_localidad) REFERENCES localidad (id_zona, id_localidad),
    FOREIGN KEY (cod_uni_organizativa, cod_centrocosto) REFERENCES asignacion_costo,
    FOREIGN KEY (nrocontrato, cod_proveedor) REFERENCES contrato_vale (cod_contrato, ruc),
    CHECK (codigo_tercero IS NULL OR (nrocontrato IS NULL AND nullif(btrim(destino_tercero), '') IS NOT NULL)),
    CHECK (estado_vale IN (0, 1)),
    CHECK ((estado_vale = 1) = (autorizado_por IS NOT NULL)),
    CHECK ((autorizado_por IS NULL) = (fecha_autorizacion IS NULL)),
    CHECK (autorizado_por <> registrado_por)
);

CREATE TABLE historial_vale (
    id_evento bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_vale bigint NOT NULL REFERENCES vales,
    id_usuario integer NOT NULL REFERENCES usuario,
    accion varchar(25) NOT NULL CHECK (accion IN ('EMISION', 'AUTORIZACION')),
    fecha timestamptz NOT NULL,
    detalle jsonb NOT NULL DEFAULT '{}',
    UNIQUE (id_vale, accion)
);

CREATE INDEX vales_zonal_emision_idx ON vales (cod_zonal, fecha_emision DESC, id_vale DESC);

INSERT INTO estado_vale VALUES (0, 'EMITIDO'), (1, 'AUTORIZADO');
INSERT INTO rol VALUES ('OPERATIVO', 'Operativo'), ('JEFE', 'Jefatura');
